import { useEffect, useId, useRef } from 'react';
import { router } from 'expo-router';

/**
 * Full-screen form routes across MaidanLive mobile app.
 * Navigating from one form route to another replaces the previous route
 * so only one form stays open at any time.
 */
export const FORM_ROUTE_PREFIXES = [
  '/tournament/create',
  '/teams/create',
  '/academies/register',
  '/players/register',
] as const;

export function stripPathQuery(path: string): string {
  const clean = (path || '/').split('?')[0].split('#')[0];
  if (clean.length > 1 && clean.endsWith('/')) {
    return clean.slice(0, -1);
  }
  return clean;
}

export function isFormRoute(pathname: string): boolean {
  const clean = stripPathQuery(pathname);
  return FORM_ROUTE_PREFIXES.some(
    (prefix) => clean === prefix || clean.startsWith(`${prefix}/`)
  );
}

interface ActiveFormEntry {
  id: string;
  close: () => void;
}

let activeModalForm: ActiveFormEntry | null = null;

/**
 * Registers a modal form as the single currently active form.
 * If another modal form is already open, it is closed immediately first.
 */
export function claimActiveModalForm(id: string, close: () => void): void {
  if (activeModalForm && activeModalForm.id !== id) {
    const prev = activeModalForm;
    activeModalForm = { id, close };
    try {
      prev.close();
    } catch {
      // Ignore errors thrown while closing the previous form
    }
    return;
  }
  activeModalForm = { id, close };
}

/**
 * Releases ownership of the active modal form slot when the form closes or unmounts.
 */
export function releaseActiveModalForm(id: string): void {
  if (activeModalForm?.id === id) {
    activeModalForm = null;
  }
}

/**
 * Force-closes whichever modal form is currently open, if any.
 */
export function closeActiveModalForm(): void {
  if (!activeModalForm) return;
  const prev = activeModalForm;
  activeModalForm = null;
  try {
    prev.close();
  } catch {
    // Ignore errors thrown while closing the previous form
  }
}

/**
 * Closes the currently open full-screen form route without pushing another route.
 */
export function closeCurrentFormRoute(): void {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace('/(tabs)' as never);
  }
}

/**
 * Hook for modal forms: guarantees that opening this modal automatically closes
 * any previously open modal form anywhere in the app.
 */
export function useSingleActiveForm(
  label: string,
  isOpen: boolean,
  onClose: () => void
): void {
  const uid = useId();
  const formId = `${label}:${uid}`;
  const closeRef = useRef(onClose);

  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (isOpen) {
      claimActiveModalForm(formId, () => closeRef.current());
    } else {
      releaseActiveModalForm(formId);
    }
  }, [formId, isOpen]);

  useEffect(() => {
    return () => {
      releaseActiveModalForm(formId);
    };
  }, [formId]);
}

/**
 * Hook for full-screen form routes: closes any open modal form whenever this
 * form screen opens so modal + page forms never remain open together.
 */
export function useFormRouteGuard(): void {
  useEffect(() => {
    closeActiveModalForm();
  }, []);
}

/**
 * Opens a full-screen form route while enforcing the single-open-form rule:
 * - Closes any open modal form first.
 * - Replaces the current screen if the user is already on a form route.
 * - Avoids pushing a duplicate copy of the exact same form route.
 */
export function navigateToForm(
  targetPath: string,
  currentPathname?: string
): void {
  closeActiveModalForm();

  const cleanTarget = stripPathQuery(targetPath);
  const hasQuery = targetPath.includes('?');
  const cleanCurrent = currentPathname ? stripPathQuery(currentPathname) : '';

  if (cleanCurrent && isFormRoute(cleanCurrent)) {
    if (cleanCurrent === cleanTarget && !hasQuery) {
      return;
    }
    router.replace(targetPath as never);
    return;
  }

  router.push(targetPath as never);
}
