export const ADMIN_PENDING_CHANGED_EVENT = 'maidanlive:admin-pending-changed';

export function notifyAdminPendingChanged(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(ADMIN_PENDING_CHANGED_EVENT));
}
