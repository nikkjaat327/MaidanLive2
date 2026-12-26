import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react } from "./icons-vendor-BrH_wgPl.js";
import { t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
// src/components/common/ClearableNumberInput.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
/**
* Controlled number input that allows the user to clear "0" or any digits
* while typing without snapping back until blur, while keeping parent state numeric.
*/
var ClearableNumberInput = ({ value, onNumberChange, fallbackValue, min, max, integer = false, onFocus, onBlur, ...rest }) => {
	const safeFallback = fallbackValue !== void 0 ? fallbackValue : min !== void 0 ? min : 0;
	const [draft, setDraft] = (0, import_react.useState)(() => Number.isFinite(value) ? String(value) : "");
	const focusedRef = (0, import_react.useRef)(false);
	const lastEmittedRef = (0, import_react.useRef)(value);
	(0, import_react.useEffect)(() => {
		if (!focusedRef.current) {
			setDraft(Number.isFinite(value) ? String(value) : "");
			lastEmittedRef.current = value;
			return;
		}
		if (value !== lastEmittedRef.current && draft !== "") {
			setDraft(Number.isFinite(value) ? String(value) : "");
			lastEmittedRef.current = value;
		}
	}, [value, draft]);
	const clampValue = (num) => {
		let next = integer ? Math.round(num) : num;
		if (min !== void 0 && next < min) next = min;
		if (max !== void 0 && next > max) next = max;
		return next;
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
		...rest,
		type: "number",
		min,
		max,
		value: draft,
		onFocus: (e) => {
			focusedRef.current = true;
			onFocus?.(e);
		},
		onChange: (e) => {
			const raw = e.target.value;
			setDraft(raw);
			if (raw.trim() === "" || raw === "-" || raw === ".") return;
			const parsed = Number(raw);
			if (!Number.isFinite(parsed)) return;
			let next = integer ? Math.round(parsed) : parsed;
			if (max !== void 0 && next > max) next = max;
			if (min !== void 0 && min >= 0 && next < 0) next = 0;
			lastEmittedRef.current = next;
			onNumberChange(next);
		},
		onBlur: (e) => {
			focusedRef.current = false;
			const trimmed = draft.trim();
			if (trimmed === "" || !Number.isFinite(Number(trimmed))) {
				const restored = clampValue(safeFallback);
				setDraft(String(restored));
				lastEmittedRef.current = restored;
				if (restored !== value) onNumberChange(restored);
			} else {
				const clamped = clampValue(Number(trimmed));
				setDraft(String(clamped));
				lastEmittedRef.current = clamped;
				if (clamped !== value) onNumberChange(clamped);
			}
			onBlur?.(e);
		}
	});
};
export { ClearableNumberInput as t };
