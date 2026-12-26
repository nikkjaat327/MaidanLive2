// src/utils/adminPendingEvents.ts
var ADMIN_PENDING_CHANGED_EVENT = "maidanlive:admin-pending-changed";
function notifyAdminPendingChanged() {
	if (typeof window === "undefined") return;
	window.dispatchEvent(new CustomEvent(ADMIN_PENDING_CHANGED_EVENT));
}
export { notifyAdminPendingChanged as n, ADMIN_PENDING_CHANGED_EVENT as t };
