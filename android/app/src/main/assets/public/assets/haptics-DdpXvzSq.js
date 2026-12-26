// src/utils/haptics.ts
function triggerVibration(pattern) {
	if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") return;
	try {
		navigator.vibrate(pattern);
	} catch {}
}
function hapticLight() {
	triggerVibration(8);
}
function triggerScorerHaptic(kind = "tap") {
	switch (kind) {
		case "boundary":
			triggerVibration([
				14,
				24,
				20
			]);
			break;
		case "wicket":
			triggerVibration([
				24,
				28,
				32
			]);
			break;
		case "undo":
			triggerVibration([
				12,
				20,
				12
			]);
			break;
		default: triggerVibration(10);
	}
}
export { triggerScorerHaptic as n, hapticLight as t };
