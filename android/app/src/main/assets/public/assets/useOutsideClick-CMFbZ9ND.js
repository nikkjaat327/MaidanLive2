import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react } from "./icons-vendor-BrH_wgPl.js";
// src/hooks/useOutsideClick.ts
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
function useOutsideClick(ref, isOpen, onClose) {
	(0, import_react.useEffect)(() => {
		if (!isOpen) return;
		const handlePointerDown = (event) => {
			const target = event.target;
			if (ref.current && target && !ref.current.contains(target)) onClose();
		};
		const handleKeyDown = (event) => {
			if (event.key === "Escape") onClose();
		};
		document.addEventListener("pointerdown", handlePointerDown, true);
		document.addEventListener("keydown", handleKeyDown);
		return () => {
			document.removeEventListener("pointerdown", handlePointerDown, true);
			document.removeEventListener("keydown", handleKeyDown);
		};
	}, [
		ref,
		isOpen,
		onClose
	]);
}
export { useOutsideClick as t };
