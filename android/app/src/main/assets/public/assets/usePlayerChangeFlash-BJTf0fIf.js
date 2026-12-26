import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react } from "./icons-vendor-BrH_wgPl.js";
// src/hooks/usePlayerChangeFlash.ts
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
function usePlayerChangeFlash(striker, nonStriker, bowler, durationMs = 700) {
	const sClean = (striker || "").trim();
	const nsClean = (nonStriker || "").trim();
	const bwClean = (bowler || "").trim();
	const prevRef = (0, import_react.useRef)({
		s: sClean,
		ns: nsClean,
		bw: bwClean
	});
	const [state, setState] = (0, import_react.useState)({
		strikerFlash: false,
		nonStrikerFlash: false,
		bowlerFlash: false,
		strikerAnimKey: 0,
		nonStrikerAnimKey: 0,
		bowlerAnimKey: 0
	});
	(0, import_react.useEffect)(() => {
		const prev = prevRef.current;
		const sChanged = Boolean(sClean && prev.s !== sClean);
		const nsChanged = Boolean(nsClean && prev.ns !== nsClean);
		const bwChanged = Boolean(bwClean && prev.bw !== bwClean);
		prevRef.current = {
			s: sClean,
			ns: nsClean,
			bw: bwClean
		};
		if (!sChanged && !nsChanged && !bwChanged) return;
		setState((curr) => ({
			strikerFlash: sChanged ? true : curr.strikerFlash,
			nonStrikerFlash: nsChanged ? true : curr.nonStrikerFlash,
			bowlerFlash: bwChanged ? true : curr.bowlerFlash,
			strikerAnimKey: sChanged ? curr.strikerAnimKey + 1 : curr.strikerAnimKey,
			nonStrikerAnimKey: nsChanged ? curr.nonStrikerAnimKey + 1 : curr.nonStrikerAnimKey,
			bowlerAnimKey: bwChanged ? curr.bowlerAnimKey + 1 : curr.bowlerAnimKey
		}));
		const timer = window.setTimeout(() => {
			setState((curr) => ({
				...curr,
				strikerFlash: false,
				nonStrikerFlash: false,
				bowlerFlash: false
			}));
		}, durationMs);
		return () => window.clearTimeout(timer);
	}, [
		sClean,
		nsClean,
		bwClean,
		durationMs
	]);
	return state;
}
export { usePlayerChangeFlash as t };
