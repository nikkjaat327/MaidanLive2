import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react } from "./icons-vendor-BrH_wgPl.js";
import { t as platformOpsService } from "./platformOpsService-YNQKld8F.js";
import { t as ADMIN_PENDING_CHANGED_EVENT } from "./adminPendingEvents-Cv0pL-kx.js";
// src/hooks/useAdminPendingCounts.ts
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
function useAdminPendingCounts() {
	const [counts, setCounts] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		let active = true;
		const load = () => {
			platformOpsService.getAdminPendingCounts().then((res) => {
				if (active) setCounts(res);
			}).catch(() => {});
		};
		load();
		window.addEventListener(ADMIN_PENDING_CHANGED_EVENT, load);
		return () => {
			active = false;
			window.removeEventListener(ADMIN_PENDING_CHANGED_EVENT, load);
		};
	}, []);
	return counts;
}
export { useAdminPendingCounts as t };
