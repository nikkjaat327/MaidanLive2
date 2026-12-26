import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, Cn as LoaderCircle, Ii as AtSign, It as Phone, J as Sparkles, Sr as EyeOff, Vi as ArrowLeft, Wr as Clock, Z as Smartphone, bn as Lock, g as User, hn as Mail, ii as CircleAlert, mn as MapPin, ot as ShieldCheck, ri as CircleCheck, tr as Globe, wt as RefreshCw, xr as Eye, y as UserPlus } from "./icons-vendor-BrH_wgPl.js";
import { a as Navigate, f as useSearchParams, l as useLocation, r as Link, t as require_jsx_runtime, u as useNavigate } from "./react-vendor-jU9SdhP0.js";
import { T as axios, p as extractApiError } from "./httpClient-DDeKIgOY.js";
import { l as authService, t as useAuth } from "./useAuth-GOldhoGN.js";
import { n as AuthHeroShell, r as signInWithSocialPopup, t as SocialAuthButtons } from "./SocialAuthButtons-DYm8s_2X.js";
import { n as SPORT_OPTIONS } from "./sports-lzkNNMOk.js";
import { C as BrandLogo, Ft as resolvePostAuthPath, Nt as clearLastCustomerRoute, Pt as isSafeInternalReturnPath, jt as FeedbackBanner } from "./index-DPk2Ckn0.js";
import { n as useCustomerTheme } from "./CustomerThemeContext-B71lyaxd.js";
import { n as useLanguage } from "./LanguageContext-Db6ZSFJJ.js";
// src/pages/customer/CustomerRegisterPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var COUNTRY_CODE_OPTIONS = [
	{
		code: "+91",
		flag: "🇮🇳",
		label: "🇮🇳 +91"
	},
	{
		code: "+1",
		flag: "🇺🇸",
		label: "🇺🇸 +1"
	},
	{
		code: "+44",
		flag: "🇬🇧",
		label: "🇬🇧 +44"
	},
	{
		code: "+971",
		flag: "🇦🇪",
		label: "🇦🇪 +971"
	},
	{
		code: "+61",
		flag: "🇦🇺",
		label: "🇦🇺 +61"
	},
	{
		code: "+65",
		flag: "🇸🇬",
		label: "🇸🇬 +65"
	},
	{
		code: "+880",
		flag: "🇧🇩",
		label: "🇧🇩 +880"
	},
	{
		code: "+977",
		flag: "🇳🇵",
		label: "🇳🇵 +977"
	},
	{
		code: "+94",
		flag: "🇱🇰",
		label: "🇱🇰 +94"
	},
	{
		code: "OTHER",
		flag: "🌍",
		label: "Other"
	}
];
function validateClientUsername(raw) {
	let u = raw.trim().toLowerCase();
	if (u.startsWith("@")) u = u.slice(1);
	if (!u) return {
		valid: false,
		normalized: u,
		message: "Username is required."
	};
	if (u.length < 3 || u.length > 30) return {
		valid: false,
		normalized: u,
		message: "Username must be 3–30 characters."
	};
	if (!/^[a-z0-9._]+$/.test(u)) return {
		valid: false,
		normalized: u,
		message: "Use only letters, numbers, dots (.), and underscores (_). No spaces."
	};
	if (/^[._]|[._]$/.test(u)) return {
		valid: false,
		normalized: u,
		message: "Username cannot start or end with a dot or underscore."
	};
	if (/\.\.|__|._|_\./.test(u)) return {
		valid: false,
		normalized: u,
		message: "Username cannot contain consecutive dots or underscores."
	};
	return {
		valid: true,
		normalized: u
	};
}
function isExpiredStatusError(err) {
	if (!axios.isAxiosError(err)) return false;
	const status = err.response?.status;
	return status === 404 || status === 410;
}
function CustomerRegisterPage() {
	const { customerUser, registerCustomer, completeCustomerSession } = useAuth();
	const { theme, isDarkArena } = useCustomerTheme();
	const { t } = useLanguage();
	const navigate = useNavigate();
	const location = useLocation();
	const [searchParams] = useSearchParams();
	const rawNext = searchParams.get("next");
	const nextPath = resolvePostAuthPath(rawNext, location.state?.from);
	const loginLinkTo = isSafeInternalReturnPath(rawNext) ? `/login?next=${encodeURIComponent(rawNext)}` : "/login";
	const [config, setConfig] = (0, import_react.useState)(null);
	const [initializing, setInitializing] = (0, import_react.useState)(true);
	const [name, setName] = (0, import_react.useState)("");
	const [username, setUsername] = (0, import_react.useState)("");
	const [email, setEmail] = (0, import_react.useState)("");
	const [countryCode, setCountryCode] = (0, import_react.useState)("+91");
	const [phone, setPhone] = (0, import_react.useState)("");
	const [city, setCity] = (0, import_react.useState)("");
	const [password, setPassword] = (0, import_react.useState)("");
	const [showPassword, setShowPassword] = (0, import_react.useState)(false);
	const [favoriteSport, setFavoriteSport] = (0, import_react.useState)("");
	const [loading, setLoading] = (0, import_react.useState)(false);
	const [socialLoading, setSocialLoading] = (0, import_react.useState)(null);
	const [error, setError] = (0, import_react.useState)(null);
	const [notice, setNotice] = (0, import_react.useState)(null);
	const [usernameStatus, setUsernameStatus] = (0, import_react.useState)("idle");
	const [usernameFeedback, setUsernameFeedback] = (0, import_react.useState)("");
	const [usernameSuggestions, setUsernameSuggestions] = (0, import_react.useState)([]);
	const latestQueryRef = (0, import_react.useRef)("");
	const [verificationToken, setVerificationToken] = (0, import_react.useState)(null);
	const [pendingState, setPendingState] = (0, import_react.useState)(null);
	const [emailOtp, setEmailOtp] = (0, import_react.useState)("");
	const [emailVerifying, setEmailVerifying] = (0, import_react.useState)(false);
	const [emailResending, setEmailResending] = (0, import_react.useState)(false);
	const [emailError, setEmailError] = (0, import_react.useState)(null);
	const [emailSuccess, setEmailSuccess] = (0, import_react.useState)(null);
	const [mobileOtp, setMobileOtp] = (0, import_react.useState)("");
	const [mobileVerifying, setMobileVerifying] = (0, import_react.useState)(false);
	const [mobileResending, setMobileResending] = (0, import_react.useState)(false);
	const [mobileError, setMobileError] = (0, import_react.useState)(null);
	const [mobileSuccess, setMobileSuccess] = (0, import_react.useState)(null);
	const [emailCooldownEndsAt, setEmailCooldownEndsAt] = (0, import_react.useState)(0);
	const [mobileCooldownEndsAt, setMobileCooldownEndsAt] = (0, import_react.useState)(0);
	const [nowMs, setNowMs] = (0, import_react.useState)(() => Date.now());
	const [cancelingPending, setCancelingPending] = (0, import_react.useState)(false);
	const applyPendingSnapshot = (0, import_react.useCallback)((nextPending) => {
		const currentMs = Date.now();
		setPendingState(nextPending);
		setNowMs(currentMs);
		setEmailCooldownEndsAt(nextPending.emailCooldownSeconds > 0 ? currentMs + nextPending.emailCooldownSeconds * 1e3 : 0);
		setMobileCooldownEndsAt(nextPending.mobileCooldownSeconds > 0 ? currentMs + nextPending.mobileCooldownSeconds * 1e3 : 0);
	}, []);
	(0, import_react.useEffect)(() => {
		let active = true;
		async function init() {
			try {
				const cfg = await authService.getRegistrationConfig();
				if (!active) return;
				setConfig(cfg);
				if (cfg.defaultCountryCode) setCountryCode(cfg.defaultCountryCode);
				const savedToken = authService.getPendingVerificationToken();
				if (savedToken && (cfg.emailOtpEnabled || cfg.mobileOtpEnabled)) try {
					const statusRes = await authService.getPendingRegistrationStatus(savedToken);
					if (!active) return;
					setVerificationToken(savedToken);
					applyPendingSnapshot(statusRes.pending);
				} catch (resumeErr) {
					if (!active) return;
					authService.clearPendingVerificationToken();
					if (axios.isAxiosError(resumeErr) && resumeErr.response?.status === 410) setError("Your previous verification session expired. Please submit your details again.");
				}
				else if (savedToken && !cfg.emailOtpEnabled && !cfg.mobileOtpEnabled) authService.clearPendingVerificationToken();
			} catch {} finally {
				if (active) setInitializing(false);
			}
		}
		init();
		return () => {
			active = false;
		};
	}, [applyPendingSnapshot]);
	(0, import_react.useEffect)(() => {
		if (!verificationToken) return;
		if (!(emailCooldownEndsAt > Date.now()) && !(mobileCooldownEndsAt > Date.now())) return;
		const timer = window.setInterval(() => {
			setNowMs(Date.now());
		}, 1e3);
		return () => window.clearInterval(timer);
	}, [
		verificationToken,
		emailCooldownEndsAt,
		mobileCooldownEndsAt
	]);
	(0, import_react.useEffect)(() => {
		const trimmed = username.trim();
		if (!trimmed) {
			setUsernameStatus("idle");
			setUsernameFeedback("");
			setUsernameSuggestions([]);
			return;
		}
		const clientCheck = validateClientUsername(trimmed);
		if (!clientCheck.valid) {
			setUsernameStatus("invalid");
			setUsernameFeedback(clientCheck.message || "Invalid username format.");
			setUsernameSuggestions([]);
			return;
		}
		setUsernameStatus("checking");
		setUsernameFeedback("Checking availability...");
		setUsernameSuggestions([]);
		latestQueryRef.current = clientCheck.normalized;
		const timer = window.setTimeout(async () => {
			try {
				const res = await authService.checkUsernameAvailability(clientCheck.normalized);
				if (latestQueryRef.current !== clientCheck.normalized) return;
				if (!res.valid) {
					setUsernameStatus("invalid");
					setUsernameFeedback(res.message || "Invalid username.");
					setUsernameSuggestions(res.suggestions || []);
				} else if (res.available) {
					setUsernameStatus("available");
					setUsernameFeedback(res.message || `@${res.normalized} is available.`);
					setUsernameSuggestions([]);
				} else {
					setUsernameStatus("taken");
					setUsernameFeedback(res.message || "This username is already taken.");
					setUsernameSuggestions(res.suggestions || []);
				}
			} catch {
				if (latestQueryRef.current !== clientCheck.normalized) return;
				setUsernameStatus("idle");
				setUsernameFeedback("");
				setUsernameSuggestions([]);
			}
		}, 350);
		return () => window.clearTimeout(timer);
	}, [username]);
	if (customerUser) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Navigate, {
		to: nextPath,
		replace: true
	});
	function finishAuth() {
		clearLastCustomerRoute();
		navigate(nextPath, { replace: true });
	}
	const emailOtpEnabled = Boolean(config?.emailOtpEnabled);
	const mobileOtpEnabled = Boolean(config?.mobileOtpEnabled);
	const anyOtpEnabled = emailOtpEnabled || mobileOtpEnabled;
	const providerMisconfigured = Boolean(anyOtpEnabled && config && !config.providersConfigured);
	const emailCooldownSeconds = emailCooldownEndsAt > nowMs ? Math.ceil((emailCooldownEndsAt - nowMs) / 1e3) : 0;
	const mobileCooldownSeconds = mobileCooldownEndsAt > nowMs ? Math.ceil((mobileCooldownEndsAt - nowMs) / 1e3) : 0;
	async function handleSocialAuth(provider) {
		try {
			setSocialLoading(provider);
			setError(null);
			setNotice(null);
			const popupRes = await signInWithSocialPopup(provider);
			if (popupRes.cancelled || !popupRes.idToken) return;
			const res = await authService.loginWithSocialFirebase({
				provider,
				idToken: popupRes.idToken,
				favoriteSport: favoriteSport || void 0,
				city: city.trim() || void 0
			});
			completeCustomerSession({
				token: res.token,
				refreshToken: res.refreshToken,
				user: res.user
			});
			finishAuth();
		} catch (err) {
			setError(extractApiError(err, `Unable to continue with ${provider === "google" ? "Google" : "Apple"}.`));
		} finally {
			setSocialLoading(null);
		}
	}
	async function handleSubmit(e) {
		e.preventDefault();
		if (providerMisconfigured) {
			setError(config?.configurationError || "Verification service is temporarily unavailable. Please contact support.");
			return;
		}
		const clientCheck = validateClientUsername(username);
		if (!clientCheck.valid) {
			setUsernameStatus("invalid");
			setUsernameFeedback(clientCheck.message || "Please enter a valid username.");
			setError(clientCheck.message || "Please enter a valid unique username.");
			return;
		}
		if (usernameStatus === "taken" || usernameStatus === "invalid") {
			setError(usernameFeedback || "Please choose a valid, available username.");
			return;
		}
		const trimmedPhone = phone.trim();
		if (mobileOtpEnabled && !trimmedPhone) {
			setError("Mobile number is required for SMS verification.");
			return;
		}
		const effectiveCountryCode = countryCode === "OTHER" ? void 0 : countryCode;
		try {
			setLoading(true);
			setError(null);
			setNotice(null);
			const res = await registerCustomer({
				name,
				username: clientCheck.normalized,
				email,
				password,
				phone: trimmedPhone || void 0,
				countryCode: effectiveCountryCode,
				favoriteSport,
				city: city.trim() || void 0
			});
			if (res.requiresVerification && res.verificationToken && res.pending) {
				setVerificationToken(res.verificationToken);
				applyPendingSnapshot(res.pending);
				setEmailOtp("");
				setMobileOtp("");
				setEmailError(null);
				setMobileError(null);
				setEmailSuccess(null);
				setMobileSuccess(null);
				if (res.message) setNotice(res.message);
				return;
			}
			finishAuth();
		} catch (err) {
			const msg = extractApiError(err, "Registration failed.");
			setError(msg);
			if (msg.toLowerCase().includes("username")) {
				setUsernameStatus("taken");
				setUsernameFeedback(msg);
			}
		} finally {
			setLoading(false);
		}
	}
	function resetToFormWithSessionMessage(message) {
		authService.clearPendingVerificationToken();
		setVerificationToken(null);
		setPendingState(null);
		setEmailOtp("");
		setMobileOtp("");
		setEmailError(null);
		setMobileError(null);
		setEmailSuccess(null);
		setMobileSuccess(null);
		setNotice(null);
		setError(message);
	}
	async function handleVerifyEmail(e) {
		e.preventDefault();
		if (!verificationToken || !pendingState) return;
		const cleaned = emailOtp.replace(/\D/g, "").trim();
		if (cleaned.length < 4) {
			setEmailError("Enter the 6-digit verification code sent to your email.");
			return;
		}
		try {
			setEmailVerifying(true);
			setEmailError(null);
			setEmailSuccess(null);
			setError(null);
			const res = await authService.verifyEmailOtp(verificationToken, cleaned);
			applyPendingSnapshot(res.pending);
			if (res.completed && res.token && res.user) {
				completeCustomerSession({
					token: res.token,
					refreshToken: res.refreshToken,
					user: res.user
				});
				finishAuth();
				return;
			}
			setEmailSuccess(res.message || "Email verified successfully.");
			setEmailOtp("");
		} catch (err) {
			if (isExpiredStatusError(err)) {
				resetToFormWithSessionMessage(extractApiError(err, "Verification session expired. Please register again."));
				return;
			}
			if (axios.isAxiosError(err) && err.response?.data?.pending) applyPendingSnapshot(err.response.data.pending);
			setEmailError(extractApiError(err, "Invalid email verification code."));
		} finally {
			setEmailVerifying(false);
		}
	}
	async function handleVerifyMobile(e) {
		e.preventDefault();
		if (!verificationToken || !pendingState) return;
		const cleaned = mobileOtp.replace(/\D/g, "").trim();
		if (cleaned.length < 4) {
			setMobileError("Enter the SMS verification code sent to your mobile.");
			return;
		}
		try {
			setMobileVerifying(true);
			setMobileError(null);
			setMobileSuccess(null);
			setError(null);
			const res = await authService.verifyMobileOtp(verificationToken, cleaned);
			applyPendingSnapshot(res.pending);
			if (res.completed && res.token && res.user) {
				completeCustomerSession({
					token: res.token,
					refreshToken: res.refreshToken,
					user: res.user
				});
				finishAuth();
				return;
			}
			setMobileSuccess(res.message || "Mobile number verified successfully.");
			setMobileOtp("");
		} catch (err) {
			if (isExpiredStatusError(err)) {
				resetToFormWithSessionMessage(extractApiError(err, "Verification session expired. Please register again."));
				return;
			}
			if (axios.isAxiosError(err) && err.response?.data?.pending) applyPendingSnapshot(err.response.data.pending);
			setMobileError(extractApiError(err, "Invalid SMS verification code."));
		} finally {
			setMobileVerifying(false);
		}
	}
	async function handleResendEmail() {
		if (!verificationToken || emailCooldownSeconds > 0 || emailResending) return;
		try {
			setEmailResending(true);
			setEmailError(null);
			setEmailSuccess(null);
			const res = await authService.resendEmailOtp(verificationToken);
			applyPendingSnapshot(res.pending);
			setEmailOtp("");
			setEmailSuccess(res.message || "New verification code sent to your email.");
		} catch (err) {
			if (isExpiredStatusError(err)) {
				resetToFormWithSessionMessage(extractApiError(err, "Verification session expired. Please register again."));
				return;
			}
			if (axios.isAxiosError(err) && err.response?.data?.pending) applyPendingSnapshot(err.response.data.pending);
			setEmailError(extractApiError(err, "Unable to resend email verification code."));
		} finally {
			setEmailResending(false);
		}
	}
	async function handleResendMobile() {
		if (!verificationToken || mobileCooldownSeconds > 0 || mobileResending) return;
		try {
			setMobileResending(true);
			setMobileError(null);
			setMobileSuccess(null);
			const res = await authService.resendMobileOtp(verificationToken);
			applyPendingSnapshot(res.pending);
			setMobileOtp("");
			setMobileSuccess(res.message || "New SMS verification code sent to your mobile.");
		} catch (err) {
			if (isExpiredStatusError(err)) {
				resetToFormWithSessionMessage(extractApiError(err, "Verification session expired. Please register again."));
				return;
			}
			if (axios.isAxiosError(err) && err.response?.data?.pending) applyPendingSnapshot(err.response.data.pending);
			setMobileError(extractApiError(err, "Unable to resend SMS verification code."));
		} finally {
			setMobileResending(false);
		}
	}
	async function handleCancelVerification() {
		if (!verificationToken || cancelingPending) return;
		try {
			setCancelingPending(true);
			await authService.cancelPendingRegistration(verificationToken);
			setVerificationToken(null);
			setPendingState(null);
			setEmailOtp("");
			setMobileOtp("");
			setEmailError(null);
			setMobileError(null);
			setEmailSuccess(null);
			setMobileSuccess(null);
			setNotice(null);
			setError(null);
		} finally {
			setCancelingPending(false);
		}
	}
	const labelClass = `inline-flex items-center gap-1.5 text-[13px] font-semibold mb-1 ${isDarkArena ? "text-slate-200" : "text-slate-800"}`;
	const iconClass = `w-4 h-4 shrink-0 ${isDarkArena ? "text-slate-400" : "text-slate-600"}`;
	const inputClass = `w-full min-h-[42px] px-3.5 py-2 text-sm rounded-xl border transition-colors focus:outline-none focus:ring-2 focus:ring-[#FF6B00] focus:border-[#FF6B00] ${isDarkArena ? "bg-[#171E2E] border-white/15 text-white placeholder:text-slate-400" : "bg-white border-slate-300/90 text-slate-900 placeholder:text-slate-400"}`;
	if (initializing) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AuthHeroShell, {
		isDarkArena,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "py-10 flex flex-col items-center justify-center gap-3 text-center",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-6 h-6 text-[#FF6B00] animate-spin" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: `text-sm font-medium ${isDarkArena ? "text-slate-300" : "text-slate-600"}`,
				children: "Loading registration setup..."
			})]
		})
	});
	if (verificationToken && pendingState) {
		const isDualMode = pendingState.requireEmailOtp && pendingState.requireMobileOtp;
		return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AuthHeroShell, {
			isDarkArena,
			maxWidthClass: isDualMode ? "max-w-2xl" : "max-w-[480px]",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "mb-2",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BrandLogo, {
									themeTone: theme,
									size: "md"
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "w-5 h-5 text-[#FF6B00] shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
									className: `font-display text-xl sm:text-2xl font-extrabold ${isDarkArena ? "text-white" : "text-[#0F172A]"}`,
									children: isDualMode ? "Verify Email & Mobile" : pendingState.requireEmailOtp ? "Verify Your Email" : "Verify Your Mobile Number"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: `text-xs mt-1 ${isDarkArena ? "text-slate-300" : "text-slate-600"}`,
								children: [
									"Account",
									" ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: `font-mono font-bold ${isDarkArena ? "text-white" : "text-slate-900"}`,
										children: ["@", pendingState.username]
									}),
									" ",
									"will activate as soon as",
									" ",
									isDualMode ? "both verification steps are completed (in any order)." : "verification is completed."
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: `text-[11px] mt-1 inline-flex items-center gap-1.5 tabular-nums ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
									"Codes expire in ",
									pendingState.otpExpiryMinutes,
									" minutes"
								] })]
							})
						] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: handleCancelVerification,
							disabled: cancelingPending,
							className: `self-start inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 text-xs font-semibold border rounded-xl disabled:opacity-60 shrink-0 cursor-pointer ${isDarkArena ? "text-slate-200 border-white/15 hover:bg-white/10" : "text-slate-700 border-slate-300 hover:bg-slate-50"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: cancelingPending ? "Resetting..." : "Change details" })]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
						type: "error",
						message: error,
						onDismiss: () => setError(null)
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
						type: "info",
						message: notice,
						onDismiss: () => setNotice(null)
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `grid grid-cols-1 ${isDualMode ? "md:grid-cols-2" : ""} gap-4`,
						children: [pendingState.requireEmailOtp && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							"aria-label": "Email OTP Verification",
							className: `rounded-2xl border p-4 space-y-3 ${pendingState.emailVerified ? isDarkArena ? "bg-emerald-500/10 border-emerald-500/30" : "bg-emerald-50 border-emerald-200" : isDarkArena ? "bg-[#171E2E] border-white/10" : "bg-slate-50 border-slate-200"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-start justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mail, { className: `w-4 h-4 shrink-0 ${pendingState.emailVerified ? "text-emerald-500" : "text-[#FF6B00]"}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
											className: `text-sm font-bold ${isDarkArena ? "text-white" : "text-slate-900"}`,
											children: "Email Verification"
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: `text-xs mt-1 font-mono truncate ${isDarkArena ? "text-slate-300" : "text-slate-600"}`,
										children: pendingState.maskedEmail
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `inline-flex items-center gap-1 text-xs font-bold shrink-0 ${pendingState.emailVerified ? isDarkArena ? "text-emerald-400" : "text-emerald-700" : isDarkArena ? "text-amber-400" : "text-amber-800"}`,
									children: pendingState.emailVerified ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Verified" })] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Pending" })] })
								})]
							}), pendingState.emailVerified ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: `text-xs font-medium ${isDarkArena ? "text-emerald-300" : "text-emerald-800"}`,
								children: "Email address verified."
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
								onSubmit: handleVerifyEmail,
								className: "space-y-3",
								children: [
									emailError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										role: "alert",
										className: "p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-800 flex items-start gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleAlert, { className: "w-4 h-4 shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: emailError })]
									}),
									emailSuccess && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800 flex items-start gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-4 h-4 shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: emailSuccess })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											htmlFor: "email-otp-input",
											className: labelClass,
											children: "Enter 6-digit Email OTP"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											id: "email-otp-input",
											type: "text",
											inputMode: "numeric",
											autoComplete: "one-time-code",
											maxLength: 6,
											value: emailOtp,
											onChange: (e) => setEmailOtp(e.target.value.replace(/\D/g, "").slice(0, 6)),
											placeholder: "000000",
											className: `${inputClass} min-h-[48px] text-lg font-mono font-bold tracking-[0.35em] text-center tabular-nums`
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: `text-[11px] mt-1 tabular-nums ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
											children: [
												pendingState.emailAttemptsRemaining,
												" of ",
												pendingState.otpMaxAttempts,
												" attempts remaining"
											]
										})
									] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "submit",
										disabled: emailVerifying || pendingState.emailAttemptsRemaining <= 0,
										className: "w-full min-h-[44px] px-4 py-2 text-sm font-bold text-white rounded-full bg-gradient-to-r from-[#FF7B00] to-[#FF5500] hover:from-[#FF6B00] hover:to-[#EA580C] disabled:opacity-60 cursor-pointer",
										children: emailVerifying ? "Verifying Email..." : "Verify Email OTP"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: handleResendEmail,
										disabled: emailCooldownSeconds > 0 || emailResending,
										className: `w-full min-h-[42px] px-3 py-2 text-xs font-semibold border rounded-xl disabled:opacity-60 inline-flex items-center justify-center gap-1.5 tabular-nums cursor-pointer ${isDarkArena ? "bg-[#111726] border-white/15 text-slate-200 hover:bg-white/5" : "bg-white border-slate-300 text-slate-700 hover:bg-slate-100"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: `w-3.5 h-3.5 ${emailResending ? "animate-spin" : ""}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: emailResending ? "Sending Email OTP..." : emailCooldownSeconds > 0 ? `Resend Email OTP in ${emailCooldownSeconds}s` : "Resend Email OTP" })]
									})
								]
							})]
						}), pendingState.requireMobileOtp && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							"aria-label": "Mobile SMS OTP Verification",
							className: `rounded-2xl border p-4 space-y-3 ${pendingState.phoneVerified ? isDarkArena ? "bg-emerald-500/10 border-emerald-500/30" : "bg-emerald-50 border-emerald-200" : isDarkArena ? "bg-[#171E2E] border-white/10" : "bg-slate-50 border-slate-200"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-start justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Smartphone, { className: `w-4 h-4 shrink-0 ${pendingState.phoneVerified ? "text-emerald-500" : "text-[#FF6B00]"}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
											className: `text-sm font-bold ${isDarkArena ? "text-white" : "text-slate-900"}`,
											children: "Mobile SMS Verification"
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: `text-xs mt-1 font-mono truncate tabular-nums ${isDarkArena ? "text-slate-300" : "text-slate-600"}`,
										children: pendingState.maskedPhone
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `inline-flex items-center gap-1 text-xs font-bold shrink-0 ${pendingState.phoneVerified ? isDarkArena ? "text-emerald-400" : "text-emerald-700" : isDarkArena ? "text-amber-400" : "text-amber-800"}`,
									children: pendingState.phoneVerified ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Verified" })] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Pending" })] })
								})]
							}), pendingState.phoneVerified ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: `text-xs font-medium ${isDarkArena ? "text-emerald-300" : "text-emerald-800"}`,
								children: "Mobile number verified."
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
								onSubmit: handleVerifyMobile,
								className: "space-y-3",
								children: [
									mobileError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										role: "alert",
										className: "p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-800 flex items-start gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleAlert, { className: "w-4 h-4 shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: mobileError })]
									}),
									mobileSuccess && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800 flex items-start gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-4 h-4 shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: mobileSuccess })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											htmlFor: "mobile-otp-input",
											className: labelClass,
											children: "Enter SMS OTP"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											id: "mobile-otp-input",
											type: "text",
											inputMode: "numeric",
											autoComplete: "one-time-code",
											maxLength: 6,
											value: mobileOtp,
											onChange: (e) => setMobileOtp(e.target.value.replace(/\D/g, "").slice(0, 6)),
											placeholder: "000000",
											className: `${inputClass} min-h-[48px] text-lg font-mono font-bold tracking-[0.35em] text-center tabular-nums`
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: `text-[11px] mt-1 tabular-nums ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
											children: [
												pendingState.mobileAttemptsRemaining,
												" of ",
												pendingState.otpMaxAttempts,
												" attempts remaining"
											]
										})
									] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "submit",
										disabled: mobileVerifying || pendingState.mobileAttemptsRemaining <= 0,
										className: "w-full min-h-[44px] px-4 py-2 text-sm font-bold text-white rounded-full bg-gradient-to-r from-[#FF7B00] to-[#FF5500] hover:from-[#FF6B00] hover:to-[#EA580C] disabled:opacity-60 cursor-pointer",
										children: mobileVerifying ? "Verifying SMS OTP..." : "Verify Mobile OTP"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: handleResendMobile,
										disabled: mobileCooldownSeconds > 0 || mobileResending,
										className: `w-full min-h-[42px] px-3 py-2 text-xs font-semibold border rounded-xl disabled:opacity-60 inline-flex items-center justify-center gap-1.5 tabular-nums cursor-pointer ${isDarkArena ? "bg-[#111726] border-white/15 text-slate-200 hover:bg-white/5" : "bg-white border-slate-300 text-slate-700 hover:bg-slate-100"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: `w-3.5 h-3.5 ${mobileResending ? "animate-spin" : ""}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: mobileResending ? "Sending SMS OTP..." : mobileCooldownSeconds > 0 ? `Resend SMS OTP in ${mobileCooldownSeconds}s` : "Resend SMS OTP" })]
									})
								]
							})]
						})]
					})
				]
			})
		});
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AuthHeroShell, {
		isDarkArena,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-4",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "text-center space-y-1.5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex justify-center mb-1",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BrandLogo, {
								themeTone: theme,
								size: "md"
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
							className: `font-display text-[25px] sm:text-[27px] font-extrabold tracking-tight leading-tight ${isDarkArena ? "text-white" : "text-[#0F172A]"}`,
							children: t("auth.createAccount", "Create Account")
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: `text-[12.5px] leading-relaxed max-w-[330px] mx-auto ${isDarkArena ? "text-slate-300" : "text-slate-600"}`,
							children: "Create your MaidanLive identity to join sports updates, message players, follow teams, and register squads."
						})
					]
				}),
				providerMisconfigured && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
					type: "error",
					message: config?.configurationError || "Account verification service is currently misconfigured. Registration is temporarily unavailable."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
					type: "error",
					message: error,
					onDismiss: () => setError(null)
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
					type: "info",
					message: notice,
					onDismiss: () => setNotice(null)
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleSubmit,
					className: "space-y-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							htmlFor: "reg-name",
							className: labelClass,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(User, { className: iconClass }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Full Name ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-red-500",
								children: "*"
							})] })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							id: "reg-name",
							type: "text",
							required: true,
							autoComplete: "name",
							value: name,
							onChange: (e) => setName(e.target.value),
							placeholder: "e.g., Nikhil Sharma",
							className: inputClass
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								htmlFor: "reg-username",
								className: labelClass,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AtSign, { className: iconClass }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Username ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-red-500",
									children: "*"
								})] })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "relative",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									id: "reg-username",
									type: "text",
									required: true,
									autoCapitalize: "none",
									autoCorrect: "off",
									spellCheck: false,
									maxLength: 30,
									value: username,
									onChange: (e) => setUsername(e.target.value.replace(/\s+/g, "")),
									placeholder: "e.g., nikhil_123",
									className: `${inputClass} pr-10 ${usernameStatus === "available" ? "!border-emerald-500 focus:!ring-emerald-500" : usernameStatus === "taken" || usernameStatus === "invalid" ? "!border-red-400 focus:!ring-red-500" : ""}`
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "absolute right-3 top-1/2 -translate-y-1/2",
									children: [
										usernameStatus === "checking" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-4 h-4 text-slate-400 animate-spin" }),
										usernameStatus === "available" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-4 h-4 text-emerald-500" }),
										(usernameStatus === "taken" || usernameStatus === "invalid") && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleAlert, { className: "w-4 h-4 text-red-500" })
									]
								})]
							}),
							usernameFeedback ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: `text-[11px] mt-1 font-medium ${usernameStatus === "available" ? isDarkArena ? "text-emerald-400" : "text-emerald-600" : usernameStatus === "checking" ? isDarkArena ? "text-slate-400" : "text-slate-500" : isDarkArena ? "text-red-400" : "text-red-600"}`,
								children: usernameFeedback
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: `text-[11px] mt-1 ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
								children: "3–20 characters (letters, numbers, underscores, no spaces)."
							}),
							usernameSuggestions.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mt-1.5 space-y-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: `text-[11px] font-semibold inline-flex items-center gap-1 ${isDarkArena ? "text-slate-300" : "text-slate-500"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "w-3 h-3 text-[#FF6B00]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Try an available username:" })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex flex-wrap gap-1.5",
									children: usernameSuggestions.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => setUsername(s),
										className: `min-h-[32px] px-2.5 py-1 rounded-lg border text-[11px] font-mono font-bold cursor-pointer ${isDarkArena ? "bg-[#FF6B00]/15 border-[#FF6B00]/35 text-[#FF9B4A] hover:bg-[#FF6B00]/25" : "bg-orange-50 border-orange-200 text-[#EA580C] hover:bg-orange-100"}`,
										children: ["@", s]
									}, s))
								})]
							})
						] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								htmlFor: "reg-email",
								className: labelClass,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mail, { className: iconClass }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Email ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-red-500",
									children: "*"
								})] })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								id: "reg-email",
								type: "email",
								required: true,
								autoComplete: "email",
								value: email,
								onChange: (e) => setEmail(e.target.value),
								placeholder: "you@example.com",
								className: inputClass
							}),
							emailOtpEnabled && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: `text-[11px] mt-1 ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
								children: "A 6-digit verification code will be sent to this email address."
							})
						] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								htmlFor: "reg-phone",
								className: labelClass,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Phone, { className: iconClass }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: mobileOtpEnabled ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: ["Mobile Number ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-red-500",
									children: "*"
								})] }) : "Phone (Optional)" })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
									"aria-label": "Country Code",
									value: countryCode,
									onChange: (e) => setCountryCode(e.target.value),
									className: `min-h-[42px] px-2.5 py-2 text-sm font-semibold rounded-xl border shrink-0 focus:outline-none focus:ring-2 focus:ring-[#FF6B00] ${isDarkArena ? "bg-[#171E2E] border-white/15 text-white" : "bg-white border-slate-300/90 text-slate-900"}`,
									children: COUNTRY_CODE_OPTIONS.map((opt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: opt.code,
										children: opt.label
									}, opt.code))
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									id: "reg-phone",
									type: "tel",
									required: mobileOtpEnabled,
									inputMode: "tel",
									autoComplete: "tel",
									value: phone,
									onChange: (e) => setPhone(e.target.value),
									placeholder: "Enter mobile number",
									className: `${inputClass} flex-1 min-w-0 tabular-nums`
								})]
							}),
							mobileOtpEnabled && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: `text-[11px] mt-1 ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
								children: "An SMS OTP will be sent to verify your number."
							})
						] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							htmlFor: "reg-city",
							className: labelClass,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: iconClass }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "City (Optional)" })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							id: "reg-city",
							type: "text",
							value: city,
							onChange: (e) => setCity(e.target.value),
							placeholder: "e.g., Jaipur",
							className: inputClass
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							htmlFor: "reg-password",
							className: labelClass,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: iconClass }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Password ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-red-500",
								children: "*"
							})] })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "relative",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								id: "reg-password",
								type: showPassword ? "text" : "password",
								required: true,
								minLength: 6,
								autoComplete: "new-password",
								value: password,
								onChange: (e) => setPassword(e.target.value),
								placeholder: "Minimum 6 characters",
								className: `${inputClass} pr-11`
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setShowPassword((prev) => !prev),
								"aria-label": showPassword ? "Hide password" : "Show password",
								className: `absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg inline-flex items-center justify-center transition-colors cursor-pointer ${isDarkArena ? "text-slate-400 hover:text-white hover:bg-white/10" : "text-slate-500 hover:text-slate-800 hover:bg-slate-100"}`,
								children: showPassword ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-4 h-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EyeOff, { className: "w-4 h-4" })
							})]
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							htmlFor: "reg-sport",
							className: labelClass,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Globe, { className: iconClass }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Favorite Sport (Optional)" })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							id: "reg-sport",
							value: favoriteSport,
							onChange: (e) => setFavoriteSport(e.target.value),
							className: `${inputClass} font-medium`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "",
								children: "Select sport"
							}), SPORT_OPTIONS.map((sp) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: sp,
								children: sp
							}, sp))]
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "submit",
							disabled: loading || Boolean(socialLoading) || providerMisconfigured || usernameStatus === "taken" || usernameStatus === "invalid",
							className: "w-full min-h-[48px] mt-1 px-5 py-3 text-[15px] font-bold text-white rounded-full bg-gradient-to-r from-[#FF7B00] to-[#FF5500] hover:from-[#FF6B00] hover:to-[#EA580C] shadow-[0_8px_20px_rgba(255,107,0,0.3)] inline-flex items-center justify-center gap-2 transition-all active:scale-[0.98] disabled:opacity-60 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserPlus, { className: "w-[18px] h-[18px]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: loading ? anyOtpEnabled ? "Sending verification code..." : "Creating account..." : anyOtpEnabled ? "Continue & Verify" : "Create Account" })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SocialAuthButtons, {
							loadingProvider: socialLoading,
							disabled: loading || providerMisconfigured,
							isDarkArena,
							onSelect: handleSocialAuth
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: `text-[13px] text-center pt-1 ${isDarkArena ? "text-slate-300" : "text-slate-600"}`,
					children: [
						"Already registered?",
						" ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: loginLinkTo,
							className: "font-bold text-[#FF6B00] hover:underline",
							children: "Sign In"
						})
					]
				})
			]
		})
	});
}
export { CustomerRegisterPage };
