import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react } from "./icons-vendor-BrH_wgPl.js";
import { n as computeObsLayoutBorderSegments } from "./obsLayoutGeometry-CAoKVmTw.js";
import { t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
// src/components/obsStudio/MultiCamSplitBorders.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var NEON_SEPARATOR_GLOW = "0 0 6px rgba(236, 72, 153, 0.52), 0 0 12px rgba(139, 92, 246, 0.42), 0 0 18px rgba(59, 130, 246, 0.25)";
/**
* Renders crisp 2px #FFFFFF broadcast separators with restrained MaidanLive neon accent glow
* across every multi-camera layout (2, 3, 4, 5, 6, 8, PiP, Dynamic Grid), and renders nothing
* in fullscreen single-camera mode.
*/
function MultiCamSplitBorders({ layoutType, boxes, canvasWidth = 1920, canvasHeight = 1080, lineThicknessPx = 2, zIndex = 12 }) {
	const segments = (0, import_react.useMemo)(() => computeObsLayoutBorderSegments(layoutType, boxes, canvasWidth, canvasHeight), [
		layoutType,
		boxes,
		canvasWidth,
		canvasHeight
	]);
	if (segments.length === 0) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		"aria-hidden": "true",
		"data-testid": "multicam-split-borders",
		style: { zIndex },
		className: "pointer-events-none absolute inset-0 overflow-hidden",
		children: segments.map((seg) => {
			if (seg.orientation === "box") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				style: {
					left: `${seg.x / canvasWidth * 100}%`,
					top: `${seg.y / canvasHeight * 100}%`,
					width: `${seg.width / canvasWidth * 100}%`,
					height: `${seg.height / canvasHeight * 100}%`,
					borderWidth: lineThicknessPx,
					borderStyle: "solid",
					borderColor: "#FFFFFF",
					boxShadow: `${NEON_SEPARATOR_GLOW}, inset 0 0 6px rgba(236, 72, 153, 0.28)`
				},
				className: "absolute box-border rounded-[2px]"
			}, seg.id);
			if (seg.orientation === "vertical") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				style: {
					left: `${seg.x / canvasWidth * 100}%`,
					top: `${seg.y / canvasHeight * 100}%`,
					width: lineThicknessPx,
					height: `${seg.height / canvasHeight * 100}%`,
					transform: "translateX(-50%)",
					backgroundColor: "#FFFFFF",
					boxShadow: NEON_SEPARATOR_GLOW
				},
				className: "absolute"
			}, seg.id);
			return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				style: {
					left: `${seg.x / canvasWidth * 100}%`,
					top: `${seg.y / canvasHeight * 100}%`,
					width: `${seg.width / canvasWidth * 100}%`,
					height: lineThicknessPx,
					transform: "translateY(-50%)",
					backgroundColor: "#FFFFFF",
					boxShadow: NEON_SEPARATOR_GLOW
				},
				className: "absolute"
			}, seg.id);
		})
	});
}
export { MultiCamSplitBorders as t };
