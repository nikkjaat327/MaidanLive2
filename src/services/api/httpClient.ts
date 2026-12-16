import axios, { AxiosHeaders } from 'axios';
import { Capacitor } from '@capacitor/core';
import {
  getBackendOrigin,
  getConfiguredApiBaseUrl,
  getPublicWebOrigin,
  isCapacitorNative,
} from '../../utils/appOrigin.ts';

export const ADMIN_TOKEN_KEY = 'maidanlive_admin_token';
export const CUSTOMER_TOKEN_KEY = 'maidanlive_customer_token';
export const CUSTOMER_REFRESH_KEY = 'maidanlive_customer_refresh_token';
export const ADMIN_REFRESH_KEY = 'maidanlive_admin_refresh_token';
export const CUSTOMER_USER_CACHE_KEY = 'maidanlive_customer_user_cache';
export const ADMIN_USER_CACHE_KEY = 'maidanlive_admin_user_cache';

export const API_BASE_URL = getConfiguredApiBaseUrl();
export const API_ORIGIN = (() => {
  if (API_BASE_URL.startsWith('http://') || API_BASE_URL.startsWith('https://')) {
    try {
      return new URL(API_BASE_URL).origin;
    } catch {
      return undefined;
    }
  }
  if (isCapacitorNative()) {
    return getBackendOrigin() || getPublicWebOrigin();
  }
  return undefined;
})();

export const publicApi = axios.create({
  baseURL: API_BASE_URL,
  timeout: 35000,
  headers: { 'Content-Type': 'application/json' },
});

export const customerApi = axios.create({
  baseURL: API_BASE_URL,
  timeout: 35000,
  headers: { 'Content-Type': 'application/json' },
});

export const adminApi = axios.create({
  baseURL: API_BASE_URL,
  timeout: 35000,
  headers: { 'Content-Type': 'application/json' },
});

export function getJwtRemainingMs(token: string | null | undefined): number {
  if (!token || typeof token !== 'string') return 0;
  try {
    const parts = token.split('.');
    if (parts.length < 2) return 0;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padLen = (4 - (base64.length % 4)) % 4;
    const padded = base64 + '='.repeat(padLen);
    const json = atob(padded);
    const payload = JSON.parse(json) as { exp?: number };
    if (typeof payload.exp !== 'number') return 0;
    return payload.exp * 1000 - Date.now();
  } catch {
    return 0;
  }
}

export interface RefreshSessionResult {
  token?: string;
  refreshToken?: string;
  sessionId?: string;
  user?: any;
}

const inFlightRefreshes = new Map<string, Promise<RefreshSessionResult | null>>();

function clearPortalStorage(tokenKey: string, refreshKey: string, portal: 'admin' | 'customer') {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(tokenKey);
  window.localStorage.removeItem(refreshKey);
  window.localStorage.removeItem(
    portal === 'admin' ? ADMIN_USER_CACHE_KEY : CUSTOMER_USER_CACHE_KEY
  );
}

async function runWithCrossTabLock<T>(lockName: string, fn: () => Promise<T>): Promise<T> {
  if (!Capacitor.isNativePlatform() && typeof navigator !== 'undefined' && navigator.locks?.request) {
    try {
      return await navigator.locks.request(lockName, fn);
    } catch {
      return fn();
    }
  }
  return fn();
}

export async function performSingleFlightRefresh(
  tokenKey: string,
  refreshKey: string,
  portal: 'admin' | 'customer',
  options?: { force?: boolean }
): Promise<RefreshSessionResult | null> {
  if (typeof window === 'undefined') return null;

  const existing = inFlightRefreshes.get(tokenKey);
  if (existing) return existing;

  const promise = runWithCrossTabLock(`maidanlive_refresh_${portal}`, async () => {
    const currentToken = window.localStorage.getItem(tokenKey);
    const refreshToken = window.localStorage.getItem(refreshKey);
    if (!refreshToken) return null;

    // Another tab may have rotated and stored a fresh token while we waited for the Web Lock
    if (!options?.force && currentToken && getJwtRemainingMs(currentToken) > 120_000) {
      return { token: currentToken, refreshToken };
    }

    try {
      const { data } = await publicApi.post<RefreshSessionResult>('/auth/refresh', {
        refreshToken,
      });
      if (data?.token) {
        window.localStorage.setItem(tokenKey, data.token);
        if (data.refreshToken) {
          window.localStorage.setItem(refreshKey, data.refreshToken);
        }
        if (data.user) {
          try {
            window.localStorage.setItem(
              portal === 'admin' ? ADMIN_USER_CACHE_KEY : CUSTOMER_USER_CACHE_KEY,
              JSON.stringify(data.user)
            );
          } catch {
            // Ignore quota errors
          }
        }
        return data;
      }
      return null;
    } catch (refreshErr) {
      if (
        axios.isAxiosError(refreshErr) &&
        (refreshErr.response?.status === 401 || refreshErr.response?.status === 403)
      ) {
        clearPortalStorage(tokenKey, refreshKey, portal);
        window.dispatchEvent(
          new CustomEvent('maidanlive:auth-expired', { detail: { portal } })
        );
      }
      return null;
    }
  }).finally(() => {
    inFlightRefreshes.delete(tokenKey);
  });

  inFlightRefreshes.set(tokenKey, promise);
  return promise;
}

export async function ensureFreshPortalToken(
  portal: 'admin' | 'customer',
  minRemainingMs = 120_000
): Promise<string | null> {
  if (typeof window === 'undefined') return null;
  const tokenKey = portal === 'admin' ? ADMIN_TOKEN_KEY : CUSTOMER_TOKEN_KEY;
  const refreshKey = portal === 'admin' ? ADMIN_REFRESH_KEY : CUSTOMER_REFRESH_KEY;

  const currentToken = window.localStorage.getItem(tokenKey);
  if (currentToken && getJwtRemainingMs(currentToken) > minRemainingMs) {
    return currentToken;
  }
  const refreshToken = window.localStorage.getItem(refreshKey);
  if (!refreshToken) {
    return currentToken;
  }
  const refreshed = await performSingleFlightRefresh(tokenKey, refreshKey, portal);
  return refreshed?.token || window.localStorage.getItem(tokenKey);
}

function attachAuthInterceptors(
  instance: typeof customerApi,
  tokenKey: string,
  refreshKey: string,
  portal: 'admin' | 'customer'
) {
  instance.interceptors.request.use(async (config) => {
    if (typeof window === 'undefined') return config;
    let token = window.localStorage.getItem(tokenKey);
    const refreshToken = window.localStorage.getItem(refreshKey);
    const isLogoutReq = typeof config.url === 'string' && config.url.includes('/auth/logout');

    if (!isLogoutReq && refreshToken && (!token || getJwtRemainingMs(token) < 60_000)) {
      const refreshed = await performSingleFlightRefresh(tokenKey, refreshKey, portal);
      if (refreshed?.token) {
        token = refreshed.token;
      }
    }

    if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
      config.headers = AxiosHeaders.from(config.headers);
      config.headers.delete('Content-Type');
    }

    if (token) {
      config.headers = AxiosHeaders.from(config.headers);
      config.headers.set('Authorization', `Bearer ${token}`);
    }
    return config;
  });

  instance.interceptors.response.use(
    (response) => response,
    async (error) => {
      const original = error?.config;
      const isLogoutReq = typeof original?.url === 'string' && original.url.includes('/auth/logout');
      if (
        error?.response?.status === 401 &&
        original &&
        !original._retried &&
        !isLogoutReq &&
        typeof window !== 'undefined'
      ) {
        const refreshToken = window.localStorage.getItem(refreshKey);
        if (refreshToken) {
          original._retried = true;
          const refreshed = await performSingleFlightRefresh(tokenKey, refreshKey, portal, {
            force: true,
          });
          if (refreshed?.token) {
            original.headers = AxiosHeaders.from(original.headers);
            original.headers.set('Authorization', `Bearer ${refreshed.token}`);
            return instance(original);
          }
        }
      }
      return Promise.reject(error);
    }
  );
}

function attachColdStartGetRetry(instance: typeof publicApi) {
  instance.interceptors.response.use(
    (response) => response,
    async (error) => {
      const cfg = error?.config as (Record<string, any> & { method?: string }) | undefined;
      const isGet = typeof cfg?.method === 'string' && cfg.method.toLowerCase() === 'get';
      const status = error?.response?.status as number | undefined;
      const isColdStartTransient =
        error?.code === 'ECONNABORTED' ||
        error?.code === 'ETIMEDOUT' ||
        status === 502 ||
        status === 503 ||
        status === 504;

      if (isGet && isColdStartTransient && cfg && !cfg._coldStartRetried) {
        cfg._coldStartRetried = true;
        if (!hasServerResponded && !wakeupDismissed) {
          dispatchWakeupEvent(true);
        }
        await new Promise((r) => setTimeout(r, 800));
        return instance(cfg);
      }
      return Promise.reject(error);
    }
  );
}

let activeSlowGets = 0;
let wakeupVisible = false;
let hasServerResponded = false;
let wakeupDismissed = false;
const activeWakeupTimers = new Set<number>();

const INITIAL_COLD_START_DELAY_MS = 6000;

function dispatchWakeupEvent(active: boolean) {
  if (typeof window === 'undefined') return;
  const nextActive = Boolean(active && !wakeupDismissed && !hasServerResponded);
  if (wakeupVisible === nextActive) return;
  wakeupVisible = nextActive;
  window.dispatchEvent(new CustomEvent('maidanlive:server-wakeup', { detail: { active: nextActive } }));
}

export function markServerAwake() {
  if (hasServerResponded) return;
  hasServerResponded = true;
  activeSlowGets = 0;
  if (typeof window !== 'undefined') {
    activeWakeupTimers.forEach((id) => window.clearTimeout(id));
    activeWakeupTimers.clear();
  }
  if (wakeupVisible) {
    wakeupVisible = false;
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('maidanlive:server-wakeup', { detail: { active: false } }));
    }
  }
}

export function dismissServerWakeupBanner() {
  wakeupDismissed = true;
  if (typeof window !== 'undefined') {
    activeWakeupTimers.forEach((id) => window.clearTimeout(id));
    activeWakeupTimers.clear();
  }
  activeSlowGets = 0;
  if (wakeupVisible) {
    wakeupVisible = false;
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('maidanlive:server-wakeup', { detail: { active: false } }));
    }
  }
}

function attachSlowWakeupTracker(instance: typeof publicApi) {
  instance.interceptors.request.use((config) => {
    if (
      typeof window !== 'undefined' &&
      !hasServerResponded &&
      !wakeupDismissed &&
      (typeof document === 'undefined' || document.visibilityState === 'visible') &&
      String(config.method || 'get').toLowerCase() === 'get'
    ) {
      const meta = config as Record<string, any>;
      const timerId = window.setTimeout(() => {
        activeWakeupTimers.delete(timerId);
        if (hasServerResponded || wakeupDismissed || meta.signal?.aborted) return;
        meta._wakeupCounted = true;
        activeSlowGets += 1;
        dispatchWakeupEvent(true);
      }, INITIAL_COLD_START_DELAY_MS);
      meta._wakeupTimer = timerId;
      activeWakeupTimers.add(timerId);
    }
    return config;
  });

  const finalize = (cfg: any, serverAlive: boolean) => {
    if (typeof window === 'undefined') return;
    if (serverAlive) {
      markServerAwake();
    }
    if (!cfg) return;
    if (cfg._wakeupTimer) {
      window.clearTimeout(cfg._wakeupTimer);
      activeWakeupTimers.delete(cfg._wakeupTimer);
      cfg._wakeupTimer = undefined;
    }
    if (cfg._wakeupCounted) {
      cfg._wakeupCounted = false;
      activeSlowGets = Math.max(0, activeSlowGets - 1);
      if (activeSlowGets === 0) {
        dispatchWakeupEvent(false);
      }
    }
  };

  instance.interceptors.response.use(
    (response) => {
      finalize(response?.config, true);
      return response;
    },
    (error) => {
      const status = error?.response?.status as number | undefined;
      // Any non-gateway response (< 502) proves the Node backend process is awake
      const serverAlive = Boolean(error?.response && (typeof status !== 'number' || (status !== 502 && status !== 503 && status !== 504)));
      finalize(error?.config, serverAlive);
      return Promise.reject(error);
    }
  );
}

attachColdStartGetRetry(publicApi);
attachColdStartGetRetry(customerApi);
attachSlowWakeupTracker(publicApi);
attachSlowWakeupTracker(customerApi);
attachSlowWakeupTracker(adminApi);
attachAuthInterceptors(customerApi, CUSTOMER_TOKEN_KEY, CUSTOMER_REFRESH_KEY, 'customer');
attachAuthInterceptors(adminApi, ADMIN_TOKEN_KEY, ADMIN_REFRESH_KEY, 'admin');

export function getViewerApi() {
  if (typeof window === 'undefined') return publicApi;
  const path = window.location.pathname || '';
  const hasAdmin =
    Boolean(window.localStorage.getItem(ADMIN_TOKEN_KEY)) ||
    Boolean(window.localStorage.getItem(ADMIN_REFRESH_KEY));
  const hasPlayer =
    Boolean(window.localStorage.getItem(CUSTOMER_TOKEN_KEY)) ||
    Boolean(window.localStorage.getItem(CUSTOMER_REFRESH_KEY));

  if ((path.startsWith('/admin') || path.startsWith('/broadcast')) && hasAdmin) {
    return adminApi;
  }
  if (hasPlayer) return customerApi;
  if (hasAdmin) return adminApi;
  return publicApi;
}

export function extractApiError(err: unknown, fallback = 'Something went wrong.'): string {
  if (axios.isAxiosError(err)) {
    const msg = err.response?.data?.message;
    if (typeof msg === 'string' && msg.trim()) return msg;
    if (err.code === 'ECONNABORTED' || err.code === 'ETIMEDOUT') {
      return 'Server is waking up or taking longer than expected — please wait a moment and try again.';
    }
    if (err.message) return err.message;
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

export function resolveApiMediaUrl(
  pathOrUrl?: string | null,
  options?: { allowTransientBlob?: boolean }
): string {
  const raw = (pathOrUrl || '').trim();
  if (!raw) return '';
  const lower = raw.toLowerCase();
  if (lower.startsWith('javascript:') || lower.startsWith('vbscript:') || lower.startsWith('data:text/html')) {
    return '';
  }
  if (lower.startsWith('blob:')) {
    return options?.allowTransientBlob ? raw : '';
  }
  if (lower.startsWith('data:')) {
    return raw;
  }
  if (/^http:\/\/res\.cloudinary\.com\//i.test(raw)) {
    return raw.replace(/^http:\/\//i, 'https://');
  }
  if (raw.startsWith('http://') || raw.startsWith('https://')) {
    return raw;
  }
  if (raw.startsWith('/api')) {
    const origin = API_ORIGIN || (isCapacitorNative() ? getBackendOrigin() || getPublicWebOrigin() : '');
    if (origin) {
      return `${origin}${raw}`;
    }
  }
  return raw;
}
