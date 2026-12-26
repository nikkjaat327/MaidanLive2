import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react } from "./icons-vendor-BrH_wgPl.js";
import { t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
// src/context/CustomerThemeContext.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var STORAGE_KEY = "maidanlive_viewer_theme";
var CustomerThemeContext = (0, import_react.createContext)({
	theme: "light",
	isDarkArena: false,
	setTheme: () => {},
	toggleTheme: () => {}
});
function readStoredCustomerTheme() {
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		if (raw === "light" || raw === "dark") return raw;
	} catch {}
	return "light";
}
function CustomerThemeProvider({ children }) {
	const [theme, setThemeState] = (0, import_react.useState)(readStoredCustomerTheme);
	const setTheme = (0, import_react.useCallback)((next) => {
		setThemeState(next);
		try {
			localStorage.setItem(STORAGE_KEY, next);
		} catch {}
	}, []);
	const toggleTheme = (0, import_react.useCallback)(() => {
		setThemeState((prev) => {
			const next = prev === "dark" ? "light" : "dark";
			try {
				localStorage.setItem(STORAGE_KEY, next);
			} catch {}
			return next;
		});
	}, []);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CustomerThemeContext.Provider, {
		value: {
			theme,
			isDarkArena: theme === "dark",
			setTheme,
			toggleTheme
		},
		children
	});
}
function useCustomerTheme() {
	return (0, import_react.useContext)(CustomerThemeContext);
}
export { useCustomerTheme as n, CustomerThemeProvider as t };
