import { li as Check } from "./icons-vendor-BrH_wgPl.js";
import { kn as SCOREBOARD_STYLES } from "./index-DPk2Ckn0.js";
import { t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
// src/components/obs/ScoreboardStyleSelector.tsx
var import_jsx_runtime = require_jsx_runtime();
function StyleMiniSchematic({ styleId, active }) {
	const frame = active ? "#C084FC" : "#64748B";
	const fill = active ? "#7C3AED" : "#334155";
	const accent = active ? "#F59E0B" : "#94A3B8";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
		viewBox: "0 0 80 28",
		className: "w-full h-7",
		"aria-hidden": "true",
		children: [
			styleId === "broadcast_classic" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "2",
					y: "4",
					width: "76",
					height: "14",
					rx: "2",
					fill,
					stroke: frame,
					strokeWidth: "1"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "2",
					y: "4",
					width: "12",
					height: "14",
					rx: "1.5",
					fill: accent
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "26",
					y: "7",
					width: "14",
					height: "8",
					rx: "1",
					fill: "#0F172A"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "6",
					y: "20",
					width: "68",
					height: "5",
					rx: "1",
					fill: "#1E293B",
					stroke: frame,
					strokeWidth: "0.7"
				})
			] }),
			styleId === "floating_pill" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "4",
					y: "4",
					width: "72",
					height: "14",
					rx: "7",
					fill,
					stroke: frame,
					strokeWidth: "1"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
					cx: "40",
					cy: "11",
					r: "6",
					fill: accent
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "14",
					y: "20",
					width: "52",
					height: "4.5",
					rx: "2.2",
					fill: "#1E293B"
				})
			] }),
			styleId === "esports_angular" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("polygon", {
					points: "8,4 72,4 78,10 72,18 8,18 2,10",
					fill,
					stroke: accent,
					strokeWidth: "1"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("polygon", {
					points: "33,3 47,3 50,11 47,19 33,19 30,11",
					fill: accent
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "10",
					y: "20",
					width: "60",
					height: "4.5",
					fill: "#1E293B"
				})
			] }),
			styleId === "stacked_glass" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "4",
					y: "3",
					width: "72",
					height: "11",
					rx: "3",
					fill,
					fillOpacity: "0.65",
					stroke: frame,
					strokeWidth: "1"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "33",
					y: "5",
					width: "14",
					height: "7",
					rx: "1.5",
					fill: accent
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "8",
					y: "17",
					width: "64",
					height: "7",
					rx: "2.5",
					fill: "#1E293B",
					fillOpacity: "0.8",
					stroke: frame,
					strokeWidth: "0.8"
				})
			] }),
			styleId === "espn_ticker" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "2",
					y: "5",
					width: "28",
					height: "13",
					fill: "#EA580C"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "30",
					y: "5",
					width: "20",
					height: "13",
					fill: "#0F172A"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "50",
					y: "5",
					width: "28",
					height: "13",
					fill: "#2563EB"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "2",
					y: "19",
					width: "76",
					height: "5",
					fill: "#1E293B"
				})
			] }),
			styleId === "split_versus_card" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "2",
					y: "8",
					width: "28",
					height: "12",
					rx: "2",
					fill,
					stroke: frame,
					strokeWidth: "0.9"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "50",
					y: "8",
					width: "28",
					height: "12",
					rx: "2",
					fill,
					stroke: frame,
					strokeWidth: "0.9"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "29",
					y: "2",
					width: "22",
					height: "18",
					rx: "3",
					fill: accent
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "10",
					y: "21",
					width: "60",
					height: "4",
					rx: "1",
					fill: "#1E293B"
				})
			] }),
			styleId === "minimal_corner_bug" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "20",
					y: "2",
					width: "40",
					height: "24",
					rx: "3",
					fill,
					stroke: frame,
					strokeWidth: "1"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "20",
					y: "2",
					width: "40",
					height: "5",
					rx: "1.5",
					fill: accent
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
					x1: "23",
					y1: "13",
					x2: "57",
					y2: "13",
					stroke: frame,
					strokeWidth: "0.8"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
					x1: "23",
					y1: "19",
					x2: "57",
					y2: "19",
					stroke: frame,
					strokeWidth: "0.8"
				})
			] }),
			styleId === "championship_marquee" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "6",
					y: "2",
					width: "68",
					height: "5",
					rx: "1.5",
					fill: accent
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "2",
					y: "7",
					width: "76",
					height: "14",
					rx: "2",
					fill,
					stroke: accent,
					strokeWidth: "1"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "29",
					y: "9",
					width: "22",
					height: "10",
					rx: "1.5",
					fill: "#0F172A",
					stroke: accent,
					strokeWidth: "0.7"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "6",
					y: "22",
					width: "68",
					height: "4",
					rx: "1",
					fill: "#1E293B"
				})
			] }),
			styleId === "vertical_hud_dock" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "2",
					y: "3",
					width: "48",
					height: "10",
					rx: "1.5",
					fill,
					stroke: frame,
					strokeWidth: "0.8"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "2",
					y: "15",
					width: "48",
					height: "10",
					rx: "1.5",
					fill,
					stroke: frame,
					strokeWidth: "0.8"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "52",
					y: "3",
					width: "26",
					height: "22",
					rx: "2",
					fill: "#0F172A",
					stroke: accent,
					strokeWidth: "0.9"
				})
			] }),
			styleId === "dynamic_capsule" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "2",
					y: "4",
					width: "12",
					height: "12",
					rx: "3",
					fill,
					stroke: frame,
					strokeWidth: "0.8"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "16",
					y: "4",
					width: "20",
					height: "12",
					rx: "3",
					fill,
					stroke: frame,
					strokeWidth: "0.8"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "38",
					y: "4",
					width: "12",
					height: "12",
					rx: "3",
					fill: accent
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "52",
					y: "4",
					width: "26",
					height: "12",
					rx: "3",
					fill,
					stroke: frame,
					strokeWidth: "0.8"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "12",
					y: "19",
					width: "56",
					height: "5",
					rx: "2.5",
					fill: "#1E293B",
					stroke: frame,
					strokeWidth: "0.7"
				})
			] }),
			styleId === "ipl_neon_ribbon" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "2",
					y: "4",
					width: "76",
					height: "14",
					rx: "4",
					fill: "#311042",
					stroke: "#EC4899",
					strokeWidth: "1"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "24",
					y: "6",
					width: "12",
					height: "10",
					rx: "2",
					fill: "#EC4899"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "44",
					y: "6",
					width: "12",
					height: "10",
					rx: "2",
					fill: "#06B6D4"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "8",
					y: "20",
					width: "64",
					height: "4.5",
					rx: "1",
					fill: "#0F172A",
					stroke: "#D946EF",
					strokeWidth: "0.7"
				})
			] }),
			styleId === "world_cup_crest" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "2",
					y: "6",
					width: "32",
					height: "12",
					rx: "3",
					fill: "#16377A",
					stroke: "#38BDF8",
					strokeWidth: "0.9"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "46",
					y: "6",
					width: "32",
					height: "12",
					rx: "3",
					fill: "#16377A",
					stroke: "#38BDF8",
					strokeWidth: "0.9"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
					cx: "40",
					cy: "12",
					r: "8",
					fill: "#F59E0B",
					stroke: "#FFFFFF",
					strokeWidth: "1"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "10",
					y: "20",
					width: "60",
					height: "4.5",
					rx: "1",
					fill: "#07122B"
				})
			] }),
			styleId === "premier_league_bar" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "2",
					y: "5",
					width: "10",
					height: "13",
					fill: "#38003C"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "12",
					y: "5",
					width: "56",
					height: "13",
					fill: "#F8FAFC",
					stroke: "#CBD5E1",
					strokeWidth: "0.7"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "68",
					y: "5",
					width: "10",
					height: "13",
					fill: "#00FF85"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "2",
					y: "19",
					width: "76",
					height: "5",
					fill: "#38003C"
				})
			] }),
			styleId === "pro_kabaddi_raid" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "2",
					y: "4",
					width: "76",
					height: "14",
					rx: "2.5",
					fill: "#7C2D12",
					stroke: "#F59E0B",
					strokeWidth: "1"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("polygon", {
					points: "24,6 34,6 32,16 22,16",
					fill: "#F59E0B"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("polygon", {
					points: "48,6 58,6 56,16 46,16",
					fill: "#22D3EE"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "4",
					y: "20",
					width: "72",
					height: "4.5",
					rx: "1",
					fill: "#0F172A"
				})
			] }),
			styleId === "olympic_gold_clean" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "2",
					y: "4",
					width: "76",
					height: "14",
					rx: "3",
					fill: "#F8FAFC",
					stroke: "#F59E0B",
					strokeWidth: "1.1"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "33",
					y: "5.5",
					width: "14",
					height: "11",
					rx: "2",
					fill: "#F59E0B"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "4",
					y: "20",
					width: "72",
					height: "4.5",
					rx: "1",
					fill: "#E2E8F0"
				})
			] }),
			styleId === "cyber_grid_matrix" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "2",
					y: "4",
					width: "76",
					height: "14",
					rx: "1.5",
					fill: "#020617",
					stroke: "#22D3EE",
					strokeWidth: "1"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
					x1: "2",
					y1: "8",
					x2: "78",
					y2: "8",
					stroke: "#22D3EE",
					strokeOpacity: "0.25",
					strokeWidth: "0.6"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
					x1: "2",
					y1: "13",
					x2: "78",
					y2: "13",
					stroke: "#22D3EE",
					strokeOpacity: "0.25",
					strokeWidth: "0.6"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "34",
					y: "5.5",
					width: "12",
					height: "11",
					fill: "#083344",
					stroke: "#34D399",
					strokeWidth: "0.8"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "4",
					y: "20",
					width: "72",
					height: "4.5",
					fill: "#020617",
					stroke: "#22D3EE",
					strokeWidth: "0.6"
				})
			] }),
			styleId === "retro_arcade_pixel" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "2",
					y: "4",
					width: "76",
					height: "15",
					fill: "#090D16",
					stroke: "#FACC15",
					strokeWidth: "1.2"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "5",
					y: "6.5",
					width: "28",
					height: "10",
					fill: "#E11D48"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "35",
					y: "6",
					width: "10",
					height: "11",
					fill: "#FACC15",
					stroke: "#FFFFFF",
					strokeWidth: "0.8"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "47",
					y: "6.5",
					width: "28",
					height: "10",
					fill: "#0284C7"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "2",
					y: "20",
					width: "76",
					height: "4.5",
					fill: "#090D16",
					stroke: "#FACC15",
					strokeWidth: "0.6"
				})
			] }),
			styleId === "champions_shield" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "2",
					y: "4",
					width: "76",
					height: "14",
					rx: "4",
					fill: "#334155",
					stroke: "#94A3B8",
					strokeWidth: "1.1"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "32",
					y: "5",
					width: "16",
					height: "12",
					rx: "3",
					fill: "#CBD5E1",
					stroke: "#FFFFFF",
					strokeWidth: "0.8"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "6",
					y: "20",
					width: "68",
					height: "4.5",
					rx: "1",
					fill: "#0F172A"
				})
			] }),
			styleId === "stealth_carbon_pro" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "2",
					y: "4",
					width: "76",
					height: "14",
					rx: "3",
					fill: "#111827",
					stroke: "#475569",
					strokeWidth: "0.9"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
					cx: "7",
					cy: "11",
					r: "2",
					fill: "#F43F5E"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
					cx: "73",
					cy: "11",
					r: "2",
					fill: "#34D399"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "34",
					y: "6",
					width: "12",
					height: "10",
					rx: "1.5",
					fill: "#020617",
					stroke: "#475569",
					strokeWidth: "0.7"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "4",
					y: "20",
					width: "72",
					height: "4.5",
					rx: "1",
					fill: "#090D16"
				})
			] }),
			styleId === "sunset_gradient_arc" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "2",
					y: "4",
					width: "76",
					height: "14",
					rx: "5",
					fill: "#EA580C",
					stroke: "#FDA4AF",
					strokeWidth: "0.9"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "22",
					y: "7",
					width: "12",
					height: "8",
					rx: "4",
					fill: "#FFFFFF"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "46",
					y: "7",
					width: "12",
					height: "8",
					rx: "4",
					fill: "#FFFFFF"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "36",
					y: "6.5",
					width: "8",
					height: "9",
					rx: "4",
					fill: "#0F172A"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "6",
					y: "20",
					width: "68",
					height: "4.5",
					rx: "1.5",
					fill: "#0F172A"
				})
			] }),
			styleId === "minimal_mono_line" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "2",
					y: "5",
					width: "76",
					height: "12",
					rx: "2",
					fill: "#090C14",
					stroke: "#94A3B8",
					strokeWidth: "0.8"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
					x1: "34",
					y1: "6.5",
					x2: "34",
					y2: "15.5",
					stroke: "#64748B",
					strokeWidth: "0.8"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
					x1: "46",
					y1: "6.5",
					x2: "46",
					y2: "15.5",
					stroke: "#64748B",
					strokeWidth: "0.8"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "4",
					y: "19",
					width: "72",
					height: "4",
					rx: "1",
					fill: "#020617",
					stroke: "#475569",
					strokeWidth: "0.5"
				})
			] }),
			styleId === "stadium_jumboscreen" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "2",
					y: "4",
					width: "76",
					height: "14",
					rx: "3",
					fill: "#020617",
					stroke: "#38BDF8",
					strokeWidth: "1"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "23",
					y: "6.5",
					width: "11",
					height: "9",
					rx: "1.5",
					fill: "#0369A1",
					stroke: "#38BDF8",
					strokeWidth: "0.7"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "46",
					y: "6.5",
					width: "11",
					height: "9",
					rx: "1.5",
					fill: "#0369A1",
					stroke: "#38BDF8",
					strokeWidth: "0.7"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "35.5",
					y: "6",
					width: "9",
					height: "10",
					rx: "1.5",
					fill: "#0F172A",
					stroke: "#FBBF24",
					strokeWidth: "0.7"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "4",
					y: "20",
					width: "72",
					height: "4.5",
					rx: "1",
					fill: "#020617",
					stroke: "#0284C7",
					strokeWidth: "0.6"
				})
			] }),
			styleId === "tactical_hex_pod" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "2",
					y: "5",
					width: "33",
					height: "12",
					rx: "2",
					fill: "#111827",
					stroke: accent,
					strokeWidth: "0.8"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "45",
					y: "5",
					width: "33",
					height: "12",
					rx: "2",
					fill: "#111827",
					stroke: accent,
					strokeWidth: "0.8"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("polygon", {
					points: "35,4 45,4 49,11 45,18 35,18 31,11",
					fill: "#10B981"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "8",
					y: "19",
					width: "64",
					height: "4.5",
					rx: "1.5",
					fill: "#0F172A",
					stroke: "#10B981",
					strokeWidth: "0.6"
				})
			] }),
			styleId === "arena_spotlight_bar" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "2",
					y: "4",
					width: "76",
					height: "14",
					rx: "4",
					fill: "#1E293B",
					stroke: "#CBD5E1",
					strokeWidth: "0.9"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "24",
					y: "6",
					width: "10",
					height: "10",
					rx: "2.5",
					fill: "#EA580C"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "46",
					y: "6",
					width: "10",
					height: "10",
					rx: "2.5",
					fill: "#2563EB"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "36",
					y: "6.5",
					width: "8",
					height: "9",
					rx: "2",
					fill: "#DC2626"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "4",
					y: "20",
					width: "72",
					height: "4.5",
					rx: "1",
					fill: "#020617"
				})
			] }),
			(styleId === "cricket_broadcaster_wing" || styleId === "cricket_emerald_wing") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "2",
					y: "2",
					width: "18",
					height: "4.5",
					rx: "0.8",
					fill: "#FFFFFF"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "2",
					y: "6.5",
					width: "13",
					height: "11",
					fill: styleId === "cricket_emerald_wing" ? "#047857" : "#0B3EA8"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "2",
					y: "17.5",
					width: "13",
					height: "6",
					fill: styleId === "cricket_emerald_wing" ? "#064E3B" : "#05194D"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "15.5",
					y: "6.5",
					width: "11",
					height: "11",
					fill: styleId === "cricket_emerald_wing" ? "#ECFDF5" : "#DCEBFA"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "15.5",
					y: "17.5",
					width: "11",
					height: "6",
					fill: styleId === "cricket_emerald_wing" ? "#065F46" : "#062D86"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "27",
					y: "6.5",
					width: "11",
					height: "11",
					fill: styleId === "cricket_emerald_wing" ? "#ECFDF5" : "#DCEBFA"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "27",
					y: "17.5",
					width: "11",
					height: "6",
					fill: styleId === "cricket_emerald_wing" ? "#065F46" : "#062D86"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "38.5",
					y: "6.5",
					width: "10",
					height: "17",
					fill: "#071A4E"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
					cx: "41.5",
					cy: "15",
					r: "2.2",
					fill: "#38BDF8"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
					cx: "45.5",
					cy: "15",
					r: "2.2",
					fill: "#F87171"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "49",
					y: "6.5",
					width: "29",
					height: "11",
					fill: styleId === "cricket_emerald_wing" ? "#D97706" : "#B91C1C"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "49",
					y: "17.5",
					width: "13",
					height: "6",
					fill: styleId === "cricket_emerald_wing" ? "#78350F" : "#7F1D1D"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "62.5",
					y: "17.5",
					width: "15.5",
					height: "6",
					fill: "#0F172A"
				}),
				[
					0,
					1,
					2,
					3
				].map((b) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: 63.5 + b * 3.4,
					y: "10",
					width: "2.6",
					height: "3.5",
					fill: "none",
					stroke: "#FFFFFF",
					strokeWidth: "0.6"
				}, b))
			] }),
			(styleId === "cricket_sony_ticker" || styleId === "cricket_gold_ticker") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "2",
					y: "8",
					width: "76",
					height: "12",
					fill: styleId === "cricket_gold_ticker" ? "#111827" : "#0D1B4C",
					stroke: styleId === "cricket_gold_ticker" ? "#F59E0B" : "#38BDF8",
					strokeWidth: "0.7"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
					cx: "6.5",
					cy: "14",
					r: "2.8",
					fill: styleId === "cricket_gold_ticker" ? "#F59E0B" : "#38BDF8"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "11",
					y: "11.5",
					width: "11",
					height: "5",
					rx: "0.8",
					fill: "#FFFFFF",
					fillOpacity: "0.2"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "24",
					y: "8",
					width: "12",
					height: "12",
					fill: "#FFFFFF"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "26.5",
					y: "11",
					width: "7",
					height: "1.8",
					fill: "#0D1B4C"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "25.5",
					y: "14.5",
					width: "9",
					height: "2.2",
					fill: "#0D1B4C"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "39",
					y: "12",
					width: "11",
					height: "4",
					rx: "0.8",
					fill: "#FFFFFF",
					fillOpacity: "0.3"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "52",
					y: "12",
					width: "10",
					height: "4",
					rx: "0.8",
					fill: "#FFFFFF",
					fillOpacity: "0.22"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "64",
					y: "12",
					width: "9",
					height: "4",
					rx: "0.8",
					fill: "#FFFFFF",
					fillOpacity: "0.3"
				})
			] }),
			styleId === "custom_designer" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "2",
					y: "4",
					width: "76",
					height: "14",
					rx: "4",
					fill: "#3B0764",
					stroke: "#EC4899",
					strokeWidth: "1.2"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "6",
					y: "7",
					width: "20",
					height: "8",
					rx: "2",
					fill: "#EC4899",
					fillOpacity: "0.45",
					stroke: "#F472B6",
					strokeWidth: "0.7"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "34",
					y: "6.5",
					width: "12",
					height: "9",
					rx: "2",
					fill: "#F59E0B"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "54",
					y: "7",
					width: "20",
					height: "8",
					rx: "2",
					fill: "#3B82F6",
					fillOpacity: "0.45",
					stroke: "#60A5FA",
					strokeWidth: "0.7"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: "6",
					y: "20",
					width: "68",
					height: "4.5",
					rx: "1.5",
					fill: "#090D1A",
					stroke: "#A855F7",
					strokeWidth: "0.7"
				})
			] })
		]
	});
}
function ScoreboardStyleSelector({ value, onChange, disabled = false, darkSurface = true, compact = false }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: `max-h-[420px] overflow-y-auto pr-1 grid gap-2 ${compact ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-2 lg:grid-cols-2"}`,
		children: SCOREBOARD_STYLES.map((item, idx) => {
			const active = value === item.id;
			return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				disabled,
				onClick: () => onChange(item.id),
				className: `group relative text-left rounded-xl border p-2.5 transition-all disabled:opacity-50 ${active ? darkSurface ? "border-purple-500 bg-purple-600/20 ring-1 ring-purple-400/50 text-white" : "border-purple-600 bg-purple-50 ring-1 ring-purple-500/40 text-slate-900" : darkSurface ? "border-slate-800 bg-slate-950/90 hover:border-slate-700 hover:bg-slate-900 text-slate-200" : "border-slate-200 bg-slate-50 hover:border-slate-300 hover:bg-white text-slate-800"}`,
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mb-1.5 rounded-lg bg-[#070A10] p-1.5 border border-slate-800/80",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StyleMiniSchematic, {
							styleId: item.id,
							active
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-1.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "text-[11px] font-bold truncate",
							children: [
								idx + 1,
								". ",
								compact ? item.shortName : item.name
							]
						}), active && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "w-4 h-4 rounded-full bg-purple-600 text-white flex items-center justify-center shrink-0",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-2.5 h-2.5" })
						})]
					}),
					!compact && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: `text-[10px] leading-snug mt-0.5 line-clamp-2 ${darkSurface ? "text-slate-400" : "text-slate-500"}`,
						children: item.tagline
					})
				]
			}, item.id);
		})
	});
}
export { ScoreboardStyleSelector as t };
