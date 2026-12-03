export type DefaultTabKey = 'home' | 'updates' | 'live-tournaments';

const INITIAL_TAB_SESSION_KEY = 'maidanlive_initial_tab_applied';

export function resolveConfiguredDefaultRoute(): string {
  const raw = String(import.meta.env.VITE_DEFAULT_TAB || '')
    .trim()
    .toLowerCase();

  switch (raw) {
    case 'updates':
    case 'community':
      return '/updates';
    case 'live-tournaments':
    case 'tournaments':
      return '/tournaments';
    case 'home':
    default:
      return '/';
  }
}

export function shouldApplyInitialDefaultRedirect(pathname: string, search: string): string | null {
  if (typeof window === 'undefined') return null;
  if (pathname !== '/' || Boolean(search)) return null;

  try {
    if (window.sessionStorage.getItem(INITIAL_TAB_SESSION_KEY) === '1') {
      return null;
    }
    window.sessionStorage.setItem(INITIAL_TAB_SESSION_KEY, '1');
  } catch {
    return null;
  }

  const target = resolveConfiguredDefaultRoute();
  return target !== '/' ? target : null;
}

export function markInitialDefaultTabHandled(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(INITIAL_TAB_SESSION_KEY, '1');
  } catch {
    // Ignore storage errors
  }
}
