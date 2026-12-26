import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, Ln as KeyRound, Sr as EyeOff, bn as Lock, g as User, ot as ShieldCheck, xr as Eye, yn as LogIn } from "./icons-vendor-BrH_wgPl.js";
import { a as Navigate, f as useSearchParams, l as useLocation, r as Link, t as require_jsx_runtime, u as useNavigate } from "./react-vendor-jU9SdhP0.js";
import { l as authService, t as useAuth } from "./useAuth-GOldhoGN.js";
import { n as AuthHeroShell, r as signInWithSocialPopup, t as SocialAuthButtons } from "./SocialAuthButtons-CCZ29NzE.js";
import { p as extractApiError } from "./httpClient-DDeKIgOY.js";
import { C as BrandLogo, Ft as resolvePostAuthPath, Nt as clearLastCustomerRoute, Pt as isSafeInternalReturnPath, jt as FeedbackBanner } from "./index-qbwMYAnc.js";
import { n as useCustomerTheme } from "./CustomerThemeContext-B71lyaxd.js";
import { n as useLanguage } from "./LanguageContext-Db6ZSFJJ.js";
// src/pages/customer/CustomerLoginPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function CustomerLoginPage() {
	const { customerUser, loginCustomer, completeCustomerSession, authNotice, clearAuthNotice } = useAuth();
	const { theme, isDarkArena } = useCustomerTheme();
	const { t } = useLanguage();
	const navigate = useNavigate();
	const location = useLocation();
	const [searchParams] = useSearchParams();
	const rawNext = searchParams.get("next");
	const nextPath = resolvePostAuthPath(rawNext, location.state?.from);
	const registerLinkTo = isSafeInternalReturnPath(rawNext) ? `/register?next=${encodeURIComponent(rawNext)}` : "/register";
	const [mode, setMode] = (0, import_react.useState)("login");
	const [email, setEmail] = (0, import_react.useState)("");
	const [password, setPassword] = (0, import_react.useState)("");
	const [showPassword, setShowPassword] = (0, import_react.useState)(false);
	const [totpCode, setTotpCode] = (0, import_react.useState)("");
	const [requires2FA, setRequires2FA] = (0, import_react.useState)(false);
	const [resetToken, setResetToken] = (0, import_react.useState)("");
	const [newPassword, setNewPassword] = (0, import_react.useState)("");
	const [loading, setLoading] = (0, import_react.useState)(false);
	const [socialLoading, setSocialLoading] = (0, import_react.useState)(null);
	const [error, setError] = (0, import_react.useState)(null);
	const [notice, setNotice] = (0, import_react.useState)(null);
	if (customerUser) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Navigate, {
		to: nextPath,
		replace: true
	});
	function finishSignIn() {
		clearLastCustomerRoute();
		navigate(nextPath, { replace: true });
	}
	async function handleSubmit(e) {
		e.preventDefault();
		try {
			setLoading(true);
			setError(null);
			clearAuthNotice();
			const res = await loginCustomer(email, password, totpCode.trim() || void 0);
			if (res.requires2FA) {
				setRequires2FA(true);
				setNotice(res.message || "Enter your 6-digit authenticator code.");
				return;
			}
			finishSignIn();
		} catch (err) {
			setError(extractApiError(err, "Unable to sign in."));
		} finally {
			setLoading(false);
		}
	}
	async function handleSocialAuth(provider) {
		try {
			setSocialLoading(provider);
			setError(null);
			setNotice(null);
			clearAuthNotice();
			const popupRes = await signInWithSocialPopup(provider);
			if (popupRes.cancelled || !popupRes.idToken) return;
			const res = await authService.loginWithSocialFirebase({
				provider,
				idToken: popupRes.idToken
			});
			completeCustomerSession({
				token: res.token,
				refreshToken: res.refreshToken,
				user: res.user
			});
			finishSignIn();
		} catch (err) {
			setError(extractApiError(err, `Unable to continue with ${provider === "google" ? "Google" : "Apple"}.`));
		} finally {
			setSocialLoading(null);
		}
	}
	async function handleForgot(e) {
		e.preventDefault();
		try {
			setLoading(true);
			setError(null);
			const res = await authService.forgotPassword(email);
			if (res.resetToken) setResetToken(res.resetToken);
			setNotice(res.message);
			setMode("reset");
		} catch (err) {
			setError(extractApiError(err, "Unable to request password reset."));
		} finally {
			setLoading(false);
		}
	}
	async function handleReset(e) {
		e.preventDefault();
		try {
			setLoading(true);
			setError(null);
			const res = await authService.resetPassword({
				token: resetToken.trim(),
				newPassword
			});
			setNotice(res.message || "Password reset complete. You can now sign in.");
			setMode("login");
			setPassword("");
		} catch (err) {
			setError(extractApiError(err, "Password reset failed."));
		} finally {
			setLoading(false);
		}
	}
	const labelClass = `inline-flex items-center gap-1.5 text-[13px] font-semibold ${isDarkArena ? "text-slate-200" : "text-slate-800"}`;
	const iconClass = `w-4 h-4 shrink-0 ${isDarkArena ? "text-slate-400" : "text-slate-600"}`;
	const inputClass = `w-full min-h-[46px] px-3.5 py-2.5 text-sm rounded-xl border transition-colors focus:outline-none focus:ring-2 focus:ring-[#FF6B00] focus:border-[#FF6B00] ${isDarkArena ? "bg-[#171E2E] border-white/15 text-white placeholder:text-slate-400" : "bg-white border-slate-300/90 text-slate-900 placeholder:text-slate-400"}`;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AuthHeroShell, {
		isDarkArena,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-5",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "text-center space-y-2",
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
							children: mode === "login" ? t("auth.signInTitle", "Sign In to MaidanLive") : mode === "forgot" ? t("auth.forgotTitle", "Forgot Password") : t("auth.resetTitle", "Reset Your Password")
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: `text-[13px] leading-relaxed max-w-[330px] mx-auto ${isDarkArena ? "text-slate-300" : "text-slate-600"}`,
							children: mode === "login" ? t("auth.signInSubtitle", "Access your profile, live streams, highlights, replays, team registrations, and tournament requests.") : t("auth.recoverSubtitle", "Recover access to your MaidanLive account securely.")
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
					type: "info",
					message: authNotice,
					onDismiss: clearAuthNotice
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
					type: "error",
					message: error,
					onDismiss: () => setError(null)
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
					type: "success",
					message: notice,
					onDismiss: () => setNotice(null)
				}),
				mode === "login" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleSubmit,
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							htmlFor: "login-identifier",
							className: `${labelClass} mb-1.5`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(User, { className: iconClass }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Username, Email, or Mobile Number" })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							id: "login-identifier",
							type: "text",
							required: true,
							autoCapitalize: "none",
							autoCorrect: "off",
							autoComplete: "username",
							value: email,
							onChange: (e) => setEmail(e.target.value),
							placeholder: "Enter username, email, or mobile number",
							className: inputClass
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-2 mb-1.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								htmlFor: "login-password",
								className: labelClass,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: iconClass }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Password" })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => {
									setError(null);
									setNotice(null);
									setMode("forgot");
								},
								className: "text-xs font-semibold text-[#FF6B00] hover:underline cursor-pointer",
								children: "Forgot password?"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "relative",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								id: "login-password",
								type: showPassword ? "text" : "password",
								required: true,
								autoComplete: "current-password",
								value: password,
								onChange: (e) => setPassword(e.target.value),
								placeholder: "Enter your password",
								className: `${inputClass} pr-11`
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setShowPassword((prev) => !prev),
								"aria-label": showPassword ? "Hide password" : "Show password",
								className: `absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg inline-flex items-center justify-center transition-colors cursor-pointer ${isDarkArena ? "text-slate-400 hover:text-white hover:bg-white/10" : "text-slate-500 hover:text-slate-800 hover:bg-slate-100"}`,
								children: showPassword ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-4 h-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EyeOff, { className: "w-4 h-4" })
							})]
						})] }),
						requires2FA && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: `p-3 rounded-xl border space-y-1.5 ${isDarkArena ? "bg-[#171E2E] border-white/15" : "bg-slate-50 border-slate-200"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								htmlFor: "login-totp",
								className: `flex items-center gap-1.5 text-xs font-bold ${isDarkArena ? "text-white" : "text-slate-800"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "w-4 h-4 text-[#FF6B00]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "6-Digit Authenticator Code" })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								id: "login-totp",
								type: "text",
								required: true,
								maxLength: 6,
								value: totpCode,
								onChange: (e) => setTotpCode(e.target.value),
								placeholder: "000000",
								className: `${inputClass} font-mono tracking-[0.25em] text-center`
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "submit",
							disabled: loading || Boolean(socialLoading),
							className: "w-full min-h-[48px] px-5 py-3 text-[15px] font-bold text-white rounded-full bg-gradient-to-r from-[#FF7B00] to-[#FF5500] hover:from-[#FF6B00] hover:to-[#EA580C] shadow-[0_8px_20px_rgba(255,107,0,0.3)] inline-flex items-center justify-center gap-2 transition-all active:scale-[0.98] disabled:opacity-60 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LogIn, { className: "w-[18px] h-[18px]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: loading ? "Signing in..." : "Sign In" })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SocialAuthButtons, {
							loadingProvider: socialLoading,
							disabled: loading,
							isDarkArena,
							onSelect: handleSocialAuth
						})
					]
				}),
				mode === "forgot" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleForgot,
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							htmlFor: "forgot-email",
							className: `${labelClass} mb-1.5`,
							children: "Account Email"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							id: "forgot-email",
							type: "email",
							required: true,
							value: email,
							onChange: (e) => setEmail(e.target.value),
							placeholder: "you@example.com",
							className: inputClass
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "submit",
							disabled: loading,
							className: "w-full min-h-[46px] px-4 py-2.5 text-sm font-bold text-white rounded-full bg-gradient-to-r from-[#FF7B00] to-[#FF5500] hover:from-[#FF6B00] hover:to-[#EA580C] disabled:opacity-60 cursor-pointer",
							children: loading ? "Generating Reset Token..." : "Request Reset Token"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setMode("login"),
							className: `w-full min-h-[40px] text-xs font-semibold cursor-pointer ${isDarkArena ? "text-slate-300 hover:text-white" : "text-slate-600 hover:text-slate-900"}`,
							children: "Back to Sign In"
						})
					]
				}),
				mode === "reset" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleReset,
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							htmlFor: "reset-token",
							className: `${labelClass} mb-1.5`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeyRound, { className: "w-4 h-4 text-[#FF6B00]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Reset Token" })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							id: "reset-token",
							type: "text",
							required: true,
							value: resetToken,
							onChange: (e) => setResetToken(e.target.value),
							className: `${inputClass} text-xs font-mono`
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							htmlFor: "reset-password",
							className: `${labelClass} mb-1.5`,
							children: "New Password (min 6 chars)"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							id: "reset-password",
							type: "password",
							required: true,
							minLength: 6,
							value: newPassword,
							onChange: (e) => setNewPassword(e.target.value),
							className: inputClass
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "submit",
							disabled: loading,
							className: "w-full min-h-[46px] px-4 py-2.5 text-sm font-bold text-white rounded-full bg-gradient-to-r from-[#FF7B00] to-[#FF5500] hover:from-[#FF6B00] hover:to-[#EA580C] disabled:opacity-60 cursor-pointer",
							children: loading ? "Updating Password..." : "Set New Password"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setMode("login"),
							className: `w-full min-h-[40px] text-xs font-semibold cursor-pointer ${isDarkArena ? "text-slate-300 hover:text-white" : "text-slate-600 hover:text-slate-900"}`,
							children: "Cancel"
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: `text-[13px] text-center pt-1 ${isDarkArena ? "text-slate-300" : "text-slate-600"}`,
					children: [
						"New to MaidanLive?",
						" ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: registerLinkTo,
							className: "font-bold text-[#FF6B00] hover:underline",
							children: "Create an account"
						})
					]
				})
			]
		})
	});
}
export { CustomerLoginPage };
