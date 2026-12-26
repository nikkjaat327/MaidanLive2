import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { Dr as AUTH_HERO_PORTRAIT_URL, Or as AUTH_HERO_WIDE_URL, kr as preloadAuthHeroImage } from "./index-DPk2Ckn0.js";
import { l as useLocation, t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
import { $i as require_react, Cn as LoaderCircle, Wr as Clock } from "./icons-vendor-BrH_wgPl.js";
import { a as signInWithPopup, c as initializeApp, n as OAuthProvider, o as getApp, r as getAuth, s as getApps, t as GoogleAuthProvider } from "./auth-vendor-siUwqGfk.js";
import { t as firebase_applet_config_default } from "./firebase-applet-config-CF0vI6vT.js";
// src/services/auth/socialAuthService.ts
function getFirebaseAuthInstance() {
	const app = getApps().length > 0 ? getApp() : initializeApp(firebase_applet_config_default);
	return getAuth(app);
}
function mapFirebaseSocialError(err, provider) {
	const label = provider === "google" ? "Google" : "Apple";
	const code = err && typeof err === "object" && "code" in err ? String(err.code || "") : "";
	if (code === "auth/popup-blocked") return `Popups are blocked by your browser. Please allow popups to continue with ${label}.`;
	if (code === "auth/unauthorized-domain") return `${label} sign-in requires "${typeof window !== "undefined" ? window.location.hostname : "this domain"}" to be listed under Firebase Console → Authentication → Settings → Authorized domains.`;
	if (code === "auth/operation-not-allowed") return `${label} sign-in is not enabled yet in Firebase Console → Authentication → Sign-in method. Please use email/password or enable ${label}.`;
	if (code === "auth/account-exists-with-different-credential") return "An account already exists with this email using a different sign-in method.";
	if (code === "auth/network-request-failed") return "Network error while connecting. Please check your internet connection and try again.";
	if (err instanceof Error && err.message) return err.message;
	return `Unable to continue with ${label}. Please try again.`;
}
async function signInWithSocialPopup(provider) {
	const auth = getFirebaseAuthInstance();
	const authProvider = provider === "google" ? (() => {
		const google = new GoogleAuthProvider();
		google.addScope("email");
		google.addScope("profile");
		google.setCustomParameters({ prompt: "select_account" });
		return google;
	})() : (() => {
		const apple = new OAuthProvider("apple.com");
		apple.addScope("email");
		apple.addScope("name");
		return apple;
	})();
	try {
		const result = await signInWithPopup(auth, authProvider);
		return {
			idToken: await result.user.getIdToken(true),
			email: result.user.email,
			displayName: result.user.displayName,
			photoURL: result.user.photoURL
		};
	} catch (err) {
		const code = err && typeof err === "object" && "code" in err ? String(err.code || "") : "";
		if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") return { cancelled: true };
		throw new Error(mapFirebaseSocialError(err, provider));
	}
}
// src/components/auth/AuthHeroShell.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var INTRO_DELAY_MS = 450;
var TRANSITION_DURATION_MS = 1450;
var EASE_CURVE = "cubic-bezier(0.32, 0.72, 0.18, 1)";
var PORTRAIT_ASPECT = 768 / 1376;
var WIDE_ASPECT = 1200 / 896;
function readPrefersReducedMotion() {
	if (typeof window === "undefined" || !window.matchMedia) return false;
	return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
function computeHeroMotion() {
	if (typeof window === "undefined") return {
		introScale: 1.03,
		settledOffsetY: -64
	};
	const vpW = Math.max(320, window.innerWidth);
	const headerH = vpW >= 768 ? 56 : 48;
	const vpH = Math.max(400, window.innerHeight - headerH);
	const isWideLandscape = vpW >= 640 && vpW >= vpH;
	const renderedH = Math.max(vpH, vpW / (isWideLandscape ? WIDE_ASPECT : PORTRAIT_ASPECT));
	const helmetY = renderedH * (isWideLandscape ? .13 : .175);
	const desiredHelmetTop = vpW >= 768 ? 16 : 12;
	const maxShift = Math.round(renderedH * .22);
	return {
		introScale: 1.03,
		settledOffsetY: -Math.min(maxShift, Math.max(0, Math.round(helmetY - desiredHelmetTop)))
	};
}
function AuthHeroShell({ isDarkArena, children, maxWidthClass = "max-w-[460px]" }) {
	const location = useLocation();
	const [prefersReducedMotion, setPrefersReducedMotion] = (0, import_react.useState)(readPrefersReducedMotion);
	const [introActive, setIntroActive] = (0, import_react.useState)(() => !readPrefersReducedMotion());
	const [cardSettled, setCardSettled] = (0, import_react.useState)(() => readPrefersReducedMotion());
	const [heroMotion, setHeroMotion] = (0, import_react.useState)(computeHeroMotion);
	const cardBgHex = isDarkArena ? "#111726" : "#FFFFFF";
	const pageBgClass = isDarkArena ? "bg-[#080C16]" : "bg-[#F4F6FA]";
	(0, import_react.useLayoutEffect)(() => {
		if (typeof window === "undefined") return;
		window.scrollTo({
			top: 0,
			left: 0,
			behavior: "auto"
		});
		if (document.documentElement) document.documentElement.scrollTop = 0;
		if (document.body) document.body.scrollTop = 0;
	}, [location.pathname]);
	(0, import_react.useEffect)(() => {
		preloadAuthHeroImage();
	}, []);
	(0, import_react.useEffect)(() => {
		if (typeof window === "undefined") return;
		const onResize = () => setHeroMotion(computeHeroMotion());
		window.addEventListener("resize", onResize, { passive: true });
		return () => window.removeEventListener("resize", onResize);
	}, []);
	(0, import_react.useEffect)(() => {
		if (typeof window === "undefined" || !window.matchMedia) return;
		const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
		const onChange = (e) => setPrefersReducedMotion(e.matches);
		mq.addEventListener?.("change", onChange);
		return () => mq.removeEventListener?.("change", onChange);
	}, []);
	(0, import_react.useEffect)(() => {
		if (prefersReducedMotion) {
			setIntroActive(false);
			setCardSettled(true);
			return;
		}
		setHeroMotion(computeHeroMotion());
		setIntroActive(true);
		setCardSettled(false);
		let timerId = null;
		let innerRafId = null;
		const outerRafId = window.requestAnimationFrame(() => {
			innerRafId = window.requestAnimationFrame(() => {
				timerId = window.setTimeout(() => {
					setIntroActive(false);
				}, INTRO_DELAY_MS);
			});
		});
		const settleId = window.setTimeout(() => {
			setCardSettled(true);
		}, 1980);
		return () => {
			window.cancelAnimationFrame(outerRafId);
			if (innerRafId !== null) window.cancelAnimationFrame(innerRafId);
			if (timerId !== null) window.clearTimeout(timerId);
			window.clearTimeout(settleId);
		};
	}, [location.pathname, prefersReducedMotion]);
	const sheetTransitionStyle = prefersReducedMotion ? { transform: "translate3d(0, 0, 0)" } : {
		transform: introActive ? "translate3d(0, 100vh, 0)" : "translate3d(0, 0, 0)",
		transition: `transform ${TRANSITION_DURATION_MS}ms ${EASE_CURVE}`,
		willChange: cardSettled ? "auto" : "transform",
		backfaceVisibility: "hidden",
		WebkitBackfaceVisibility: "hidden"
	};
	const singleHeroImageStyle = prefersReducedMotion ? {
		transformOrigin: "center top",
		transform: `translate3d(0, ${heroMotion.settledOffsetY}px, 0) scale3d(1, 1, 1)`
	} : {
		transformOrigin: "center top",
		transform: introActive ? `translate3d(0, 0, 0) scale3d(${heroMotion.introScale}, ${heroMotion.introScale}, 1)` : `translate3d(0, ${heroMotion.settledOffsetY}px, 0) scale3d(1, 1, 1)`,
		transition: `transform ${TRANSITION_DURATION_MS}ms ${EASE_CURVE}`,
		willChange: cardSettled ? "auto" : "transform",
		backfaceVisibility: "hidden",
		WebkitBackfaceVisibility: "hidden"
	};
	const fadeCurtainStyle = prefersReducedMotion ? {
		transform: "translate3d(0, 0, 0)",
		opacity: 1
	} : {
		transform: introActive ? "translate3d(0, 100vh, 0)" : "translate3d(0, 0, 0)",
		opacity: introActive ? 0 : 1,
		transition: `transform ${TRANSITION_DURATION_MS}ms ${EASE_CURVE}, opacity ${Math.round(TRANSITION_DURATION_MS * .65)}ms ${EASE_CURVE}`,
		willChange: cardSettled ? "auto" : "transform, opacity",
		backfaceVisibility: "hidden",
		WebkitBackfaceVisibility: "hidden"
	};
	const imageBottomMask = introActive ? void 0 : {
		WebkitMaskImage: "linear-gradient(to bottom, #000 0%, #000 72%, rgba(0,0,0,0.78) 84%, rgba(0,0,0,0.32) 94%, rgba(0,0,0,0) 100%)",
		maskImage: "linear-gradient(to bottom, #000 0%, #000 72%, rgba(0,0,0,0.78) 84%, rgba(0,0,0,0.32) 94%, rgba(0,0,0,0) 100%)"
	};
	const bottomFadeGradient = isDarkArena ? "linear-gradient(180deg, rgba(8,12,22,0) 0%, rgba(8,12,22,0.3) 38%, rgba(8,12,22,0.72) 72%, rgba(8,12,22,0.95) 90%, rgba(8,12,22,1) 100%)" : "linear-gradient(180deg, rgba(244,246,250,0) 0%, rgba(244,246,250,0.28) 38%, rgba(244,246,250,0.72) 72%, rgba(244,246,250,0.95) 90%, rgba(244,246,250,1) 100%)";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: `relative min-h-[calc(100vh-3rem)] md:min-h-[calc(100vh-3.5rem)] w-full overflow-x-clip ${cardSettled ? "" : "overflow-y-clip max-h-[calc(100dvh-3rem)] md:max-h-[calc(100dvh-3.5rem)]"} ${pageBgClass}`,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			"aria-hidden": "true",
			className: `fixed inset-x-0 top-12 md:top-14 bottom-0 z-0 pointer-events-none overflow-hidden ${introActive ? "bg-[#040B1B]" : pageBgClass}`,
			style: { transition: prefersReducedMotion ? "none" : `background-color ${Math.round(TRANSITION_DURATION_MS * .7)}ms ${EASE_CURVE}` },
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "relative w-full h-full overflow-visible",
					style: singleHeroImageStyle,
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("picture", {
						className: "block w-full h-full overflow-hidden",
						style: imageBottomMask,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("source", {
							media: "(min-width: 640px) and (orientation: landscape)",
							srcSet: AUTH_HERO_WIDE_URL
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
							src: AUTH_HERO_PORTRAIT_URL,
							alt: "",
							width: 768,
							height: 1376,
							className: "block w-full h-full object-cover object-top",
							loading: "eager",
							decoding: "async",
							fetchPriority: "high"
						})]
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-[#040B1B]/45 to-transparent" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					style: fadeCurtainStyle,
					className: "absolute inset-x-0 top-[68%] sm:top-[72%] md:top-[76%] bottom-0 flex flex-col",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex-1 w-full",
						style: { background: bottomFadeGradient }
					})
				})
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: `relative z-10 ${maxWidthClass} mx-auto px-3 sm:px-4 pt-[178px] min-[400px]:pt-[196px] min-[460px]:pt-[224px] sm:pt-[260px] md:pt-[286px] lg:pt-[300px] pb-12`,
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				style: sheetTransitionStyle,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", {
					viewBox: "0 0 400 32",
					preserveAspectRatio: "none",
					"aria-hidden": "true",
					className: "block w-full h-[26px] sm:h-[30px] -mb-px pointer-events-none",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
						d: "M0,32 Q0,18 22,15 Q150,1 200,1 Q250,1 378,15 Q400,18 400,32 Z",
						fill: cardBgHex
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: `rounded-b-[28px] px-5 sm:px-7 pt-1 pb-7 sm:pb-8 ${isDarkArena ? "bg-[#111726] border-x border-b border-white/10 shadow-[0_18px_40px_rgba(0,0,0,0.45)]" : "bg-white border-x border-b border-slate-200/70 shadow-[0_14px_30px_rgba(15,23,42,0.1)]"}`,
					children
				})]
			}, location.pathname)
		})]
	});
}
// src/components/auth/SocialAuthButtons.tsx
function GoogleGlyph() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
		viewBox: "0 0 24 24",
		className: "w-[18px] h-[18px] shrink-0",
		"aria-hidden": "true",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
				fill: "#4285F4",
				d: "M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
				fill: "#34A853",
				d: "M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
				fill: "#FBBC05",
				d: "M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
				fill: "#EA4335",
				d: "M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
			})
		]
	});
}
function AppleGlyph({ isDarkArena }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", {
		viewBox: "0 0 24 24",
		className: `w-[18px] h-[18px] shrink-0 ${isDarkArena ? "fill-white" : "fill-[#0F172A]"}`,
		"aria-hidden": "true",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M17.05 20.28c-.98.95-2.05.88-3.08.4-1.09-.5-2.08-.48-3.24 0-1.44.62-2.2.44-3.06-.4C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" })
	});
}
function SocialAuthButtons({ loadingProvider, disabled = false, isDarkArena = false, onSelect }) {
	const [appleComingSoon, setAppleComingSoon] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		if (!appleComingSoon) return;
		const timer = window.setTimeout(() => setAppleComingSoon(false), 3500);
		return () => window.clearTimeout(timer);
	}, [appleComingSoon]);
	const isBusy = disabled || Boolean(loadingProvider);
	const buttonBase = isDarkArena ? "bg-[#171E2E] border-white/15 text-white hover:bg-[#1E273B]" : "bg-white border-slate-200/90 text-slate-900 hover:bg-slate-50 shadow-[0_1px_3px_rgba(15,23,42,0.05)]";
	function handleGoogleClick() {
		setAppleComingSoon(false);
		onSelect("google");
	}
	function handleAppleClick() {
		setAppleComingSoon(true);
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-4",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center gap-3",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: `h-px flex-1 ${isDarkArena ? "bg-white/10" : "bg-slate-200"}` }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: `text-[11px] font-semibold uppercase tracking-wider whitespace-nowrap ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
					children: "OR continue with"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: `h-px flex-1 ${isDarkArena ? "bg-white/10" : "bg-slate-200"}` })
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-2.5",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-2 gap-2.5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: handleGoogleClick,
					disabled: isBusy,
					"aria-label": "Continue with Google",
					className: `w-full min-w-0 min-h-[46px] px-3 py-2.5 rounded-xl border text-[13.5px] font-semibold inline-flex items-center justify-center gap-2 overflow-hidden transition-all active:scale-[0.98] disabled:opacity-60 cursor-pointer ${buttonBase}`,
					children: [loadingProvider === "google" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-4 h-4 animate-spin text-[#FF6B00] shrink-0" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(GoogleGlyph, {}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "truncate",
						children: "Google"
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: handleAppleClick,
					disabled: isBusy,
					"aria-label": "Apple sign-in coming soon",
					className: `w-full min-w-0 min-h-[46px] px-3 py-2.5 rounded-xl border text-[13.5px] font-semibold inline-flex items-center justify-center gap-2 overflow-hidden transition-all active:scale-[0.98] disabled:opacity-60 cursor-pointer ${buttonBase}`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppleGlyph, { isDarkArena }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "truncate",
						children: "Apple"
					})]
				})]
			}), appleComingSoon && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				role: "status",
				"aria-live": "polite",
				className: `w-full px-3.5 py-2.5 rounded-xl border text-[12.5px] font-medium flex items-center justify-center gap-2 text-center ${isDarkArena ? "bg-[#FF6B00]/12 border-[#FF6B00]/30 text-[#FFB074]" : "bg-orange-50 border-orange-200/90 text-[#C2410C]"}`,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "w-4 h-4 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Sign in with Apple is coming soon. Please use Google or Email." })]
			})]
		})]
	});
}
export { AuthHeroShell as n, signInWithSocialPopup as r, SocialAuthButtons as t };
