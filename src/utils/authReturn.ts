import { resolveConfiguredDefaultRoute } from './defaultTab.ts';

export const AUTH_RETURN_STORAGE_KEY = 'maidanlive_auth_return_to';

const AUTH_ROUTE_PREFIXES = ['/login', '/register', '/admin/login'];

export function isSafeInternalReturnPath(raw: unknown): raw is string {
  if (typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.startsWith('/\\')) {
    return false;
  }
  const pathname = trimmed.split(/[?#]/)[0] || '/';
  return !AUTH_ROUTE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export function saveLastCustomerRoute(fullPath: string): void {
  if (typeof window === 'undefined') return;
  if (!isSafeInternalReturnPath(fullPath)) return;
  try {
    window.sessionStorage.setItem(AUTH_RETURN_STORAGE_KEY, fullPath);
  } catch {
    // Ignore storage errors (private mode / quota)
  }
}

export function readLastCustomerRoute(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(AUTH_RETURN_STORAGE_KEY);
    return isSafeInternalReturnPath(raw) ? raw : null;
  } catch {
    return null;
  }
}

export function clearLastCustomerRoute(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(AUTH_RETURN_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

function extractPathFromState(stateFrom: unknown): string | null {
  if (typeof stateFrom === 'string') {
    return isSafeInternalReturnPath(stateFrom) ? stateFrom : null;
  }
  if (stateFrom && typeof stateFrom === 'object') {
    const loc = stateFrom as { pathname?: unknown; search?: unknown; hash?: unknown };
    if (typeof loc.pathname === 'string') {
      const combined = `${loc.pathname}${typeof loc.search === 'string' ? loc.search : ''}${
        typeof loc.hash === 'string' ? loc.hash : ''
      }`;
      return isSafeInternalReturnPath(combined) ? combined : null;
    }
  }
  return null;
}

export function resolvePostAuthPath(
  searchNext: string | null | undefined,
  stateFrom?: unknown
): string {
  if (isSafeInternalReturnPath(searchNext)) {
    return searchNext;
  }
  const fromState = extractPathFromState(stateFrom);
  if (fromState) {
    return fromState;
  }
  const remembered = readLastCustomerRoute();
  if (remembered) {
    return remembered;
  }
  return resolveConfiguredDefaultRoute();
}

export function buildLoginUrlWithReturn(
  pathname: string,
  search = '',
  hash = ''
): string {
  const isAuthPage = AUTH_ROUTE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
  if (isAuthPage) {
    const params = new URLSearchParams(search);
    const existingNext = params.get('next');
    if (isSafeInternalReturnPath(existingNext)) {
      return `/login?next=${encodeURIComponent(existingNext)}`;
    }
    const remembered = readLastCustomerRoute();
    return remembered ? `/login?next=${encodeURIComponent(remembered)}` : '/login';
  }
  const returnTarget = `${pathname}${search}${hash}`;
  if (isSafeInternalReturnPath(returnTarget)) {
    return `/login?next=${encodeURIComponent(returnTarget)}`;
  }
  return '/login';
}
