import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react } from "./icons-vendor-BrH_wgPl.js";
// src/hooks/useFormDraft.ts
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
function useFormDraft({ storageKey, value, enabled = true, onRestore, debounceMs = 600 }) {
	const [hasRestoredDraft, setHasRestoredDraft] = (0, import_react.useState)(false);
	const [restoredAt, setRestoredAt] = (0, import_react.useState)(null);
	const initializedKeyRef = (0, import_react.useRef)(null);
	const onRestoreRef = (0, import_react.useRef)(onRestore);
	onRestoreRef.current = onRestore;
	(0, import_react.useEffect)(() => {
		if (!enabled || !storageKey || typeof window === "undefined") return;
		if (initializedKeyRef.current === storageKey) return;
		initializedKeyRef.current = storageKey;
		try {
			const raw = window.localStorage.getItem(storageKey);
			if (!raw) return;
			const parsed = JSON.parse(raw);
			if (parsed && typeof parsed === "object" && parsed.data) {
				onRestoreRef.current(parsed.data);
				setHasRestoredDraft(true);
				setRestoredAt(parsed.savedAt || null);
			}
		} catch {}
	}, [enabled, storageKey]);
	(0, import_react.useEffect)(() => {
		if (!enabled || !storageKey || typeof window === "undefined") return;
		const timer = window.setTimeout(() => {
			try {
				const envelope = {
					savedAt: (/* @__PURE__ */ new Date()).toISOString(),
					data: value
				};
				window.localStorage.setItem(storageKey, JSON.stringify(envelope));
			} catch {}
		}, debounceMs);
		return () => window.clearTimeout(timer);
	}, [
		enabled,
		storageKey,
		value,
		debounceMs
	]);
	return {
		hasRestoredDraft,
		restoredAt,
		clearDraft: (0, import_react.useCallback)(() => {
			if (!storageKey || typeof window === "undefined") return;
			try {
				window.localStorage.removeItem(storageKey);
			} catch {}
			setHasRestoredDraft(false);
			setRestoredAt(null);
		}, [storageKey]),
		dismissRestoredNotice: () => setHasRestoredDraft(false)
	};
}
export { useFormDraft as t };
