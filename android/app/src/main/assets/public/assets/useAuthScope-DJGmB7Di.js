import { n as getAuthScopeKey } from "./queryKeys-soaF7rxF.js";
import { t as useAuth } from "./useAuth-GOldhoGN.js";
// src/hooks/queries/useAuthScope.ts
function useViewerScope() {
	const { customerUser, adminUser } = useAuth();
	return {
		scope: customerUser?.id ? getAuthScopeKey("customer", customerUser.id) : adminUser?.id ? getAuthScopeKey("admin", adminUser.id) : "pub",
		customerScope: customerUser?.id ? getAuthScopeKey("customer", customerUser.id) : "pub",
		adminScope: adminUser?.id ? getAuthScopeKey("admin", adminUser.id) : "pub",
		customerId: customerUser?.id || "",
		adminId: adminUser?.id || "",
		isAuthenticated: Boolean(customerUser || adminUser),
		isCustomer: Boolean(customerUser?.id),
		isAdmin: Boolean(adminUser?.id)
	};
}
export { useViewerScope as t };
