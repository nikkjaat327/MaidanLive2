import axios, { AxiosHeaders } from 'axios';
import * as SecureStore from 'expo-secure-store';

export const CUSTOMER_TOKEN_KEY = 'maidanlive_customer_token';
export const CUSTOMER_REFRESH_KEY = 'maidanlive_customer_refresh_token';

const RAW_BASE_URL = (process.env.EXPO_PUBLIC_API_BASE_URL || '').trim().replace(/\/+$/, '');

export const API_BASE_URL = RAW_BASE_URL || 'http://10.0.2.2:3000/api';

export const API_ORIGIN = (() => {
  try {
    return new URL(API_BASE_URL).origin;
  } catch {
    return '';
  }
})();

export const publicApi = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

export const customerApi = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

export async function getStoredToken(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(CUSTOMER_TOKEN_KEY);
  } catch {
    return null;
  }
}

export async function getStoredRefreshToken(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(CUSTOMER_REFRESH_KEY);
  } catch {
    return null;
  }
}

export async function saveSessionTokens(token: string, refreshToken?: string): Promise<void> {
  try {
    await SecureStore.setItemAsync(CUSTOMER_TOKEN_KEY, token);
    if (refreshToken) {
      await SecureStore.setItemAsync(CUSTOMER_REFRESH_KEY, refreshToken);
    }
  } catch {
    // SecureStore may be unavailable on unsupported environments
  }
}

export async function clearSessionTokens(): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(CUSTOMER_TOKEN_KEY);
    await SecureStore.deleteItemAsync(CUSTOMER_REFRESH_KEY);
  } catch {
    // Ignore storage cleanup errors
  }
}

let inFlightRefresh: Promise<string | null> | null = null;

async function refreshCustomerToken(): Promise<string | null> {
  if (inFlightRefresh) return inFlightRefresh;

  inFlightRefresh = (async () => {
    const refreshToken = await getStoredRefreshToken();
    if (!refreshToken) return null;

    try {
      const { data } = await publicApi.post<{ token?: string; refreshToken?: string }>(
        '/auth/refresh',
        { refreshToken }
      );
      if (data?.token) {
        await saveSessionTokens(data.token, data.refreshToken);
        return data.token;
      }
      return null;
    } catch (err) {
      if (
        axios.isAxiosError(err) &&
        (err.response?.status === 401 || err.response?.status === 403)
      ) {
        await clearSessionTokens();
      }
      return null;
    }
  })().finally(() => {
    inFlightRefresh = null;
  });

  return inFlightRefresh;
}

customerApi.interceptors.request.use(async (config) => {
  const token = await getStoredToken();
  if (token) {
    config.headers = AxiosHeaders.from(config.headers);
    config.headers.set('Authorization', `Bearer ${token}`);
  }
  return config;
});

customerApi.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error?.config;
    const isLogout =
      typeof original?.url === 'string' && original.url.includes('/auth/logout');
    if (
      error?.response?.status === 401 &&
      original &&
      !original._retried &&
      !isLogout
    ) {
      original._retried = true;
      const freshToken = await refreshCustomerToken();
      if (freshToken) {
        original.headers = AxiosHeaders.from(original.headers);
        original.headers.set('Authorization', `Bearer ${freshToken}`);
        return customerApi(original);
      }
    }
    return Promise.reject(error);
  }
);

export async function getViewerApi() {
  const token = await getStoredToken();
  return token ? customerApi : publicApi;
}

export function extractApiError(err: unknown, fallback = 'Something went wrong.'): string {
  if (axios.isAxiosError(err)) {
    const msg = err.response?.data?.message;
    if (typeof msg === 'string' && msg.trim()) return msg;
    if (err.code === 'ECONNABORTED' || err.code === 'ETIMEDOUT') {
      return 'Server is taking longer than expected. Please try again.';
    }
    if (err.message) return err.message;
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

export function resolveApiMediaUrl(pathOrUrl?: string | null): string {
  const raw = (pathOrUrl || '').trim();
  if (!raw) return '';
  const lower = raw.toLowerCase();
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('vbscript:') ||
    lower.startsWith('data:text/html')
  ) {
    return '';
  }
  if (/^http:\/\/res\.cloudinary\.com\//i.test(raw)) {
    return raw.replace(/^http:\/\//i, 'https://');
  }
  if (raw.startsWith('http://') || raw.startsWith('https://')) {
    return raw;
  }
  if (raw.startsWith('/') && API_ORIGIN) {
    return `${API_ORIGIN}${raw}`;
  }
  return raw;
}
