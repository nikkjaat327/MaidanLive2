import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, Ln as KeyRound, ot as ShieldCheck } from "./icons-vendor-BrH_wgPl.js";
import { a as Navigate, t as require_jsx_runtime, u as useNavigate } from "./react-vendor-jU9SdhP0.js";
import { l as authService, t as useAuth } from "./useAuth-GOldhoGN.js";
import { p as extractApiError } from "./httpClient-DDeKIgOY.js";
import { C as BrandLogo, jt as FeedbackBanner } from "./index-DPk2Ckn0.js";
// src/pages/admin/AdminLoginPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function AdminLoginPage() {
	const { adminUser, adminLoading, loginAdmin, bootstrapSuperAdmin } = useAuth();
	const navigate = useNavigate();
	const [checkingSetup, setCheckingSetup] = (0, import_react.useState)(true);
	const [needsSetup, setNeedsSetup] = (0, import_react.useState)(false);
	const [requiresSetupKey, setRequiresSetupKey] = (0, import_react.useState)(false);
	const [setupCheckFailed, setSetupCheckFailed] = (0, import_react.useState)(null);
	const [name, setName] = (0, import_react.useState)("");
	const [email, setEmail] = (0, import_react.useState)("");
	const [password, setPassword] = (0, import_react.useState)("");
	const [setupKey, setSetupKey] = (0, import_react.useState)("");
	const [requires2FA, setRequires2FA] = (0, import_react.useState)(false);
	const [totpCode, setTotpCode] = (0, import_react.useState)("");
	const [submitting, setSubmitting] = (0, import_react.useState)(false);
	const [error, setError] = (0, import_react.useState)(null);
	const [infoMsg, setInfoMsg] = (0, import_react.useState)(null);
	const checkSetupStatus = import_react.useCallback(async () => {
		try {
			setCheckingSetup(true);
			setSetupCheckFailed(null);
			const res = await authService.getAdminSetupStatus();
			setNeedsSetup(Boolean(res.needsSetup) && !res.dbUnavailable && !res.setupDisabled);
			setRequiresSetupKey(Boolean(res.requiresSetupKey));
			if (res.dbUnavailable) setSetupCheckFailed(res.message || "Database is temporarily unavailable. Retry once MongoDB is reachable.");
		} catch (err) {
			setNeedsSetup(false);
			const msg = err?.response?.data?.message || "Unable to reach the backend API server. Verify your server URL and connection.";
			setSetupCheckFailed(msg);
		} finally {
			setCheckingSetup(false);
		}
	}, []);
	(0, import_react.useEffect)(() => {
		checkSetupStatus();
	}, [checkSetupStatus]);
	if (!adminLoading && adminUser) {
		const dest = adminUser.role === "BROADCASTER" ? "/broadcaster" : "/admin/dashboard";
		return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Navigate, {
			to: dest,
			replace: true
		});
	}
	async function handleSubmit(e) {
		e.preventDefault();
		try {
			setSubmitting(true);
			setError(null);
			setInfoMsg(null);
			if (needsSetup) {
				await bootstrapSuperAdmin({
					name,
					email,
					password,
					setupKey: requiresSetupKey ? setupKey : void 0
				});
				navigate("/admin/dashboard", { replace: true });
			} else {
				const res = await loginAdmin(email, password, requires2FA ? totpCode.trim() : void 0);
				if (res.requires2FA) {
					setRequires2FA(true);
					setInfoMsg(res.message || "Enter the 6-digit code from your authenticator app.");
					return;
				}
				const dest = res.user?.role === "BROADCASTER" ? "/broadcaster" : "/admin/dashboard";
				navigate(dest, { replace: true });
			}
		} catch (err) {
			if (err?.response?.data?.requires2FA) setRequires2FA(true);
			setError(extractApiError(err, "Authentication failed."));
		} finally {
			setSubmitting(false);
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "min-h-screen bg-slate-950 flex items-center justify-center px-4 py-12",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "w-full max-w-md bg-slate-900 border border-slate-800 text-slate-100 rounded-2xl p-6 sm:p-8 space-y-6 shadow-2xl",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BrandLogo, {
								variant: "white",
								size: "md"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "w-9 h-9 rounded-xl bg-[#F47719] text-white flex items-center justify-center shrink-0",
								children: requires2FA ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeyRound, { className: "w-4.5 h-4.5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "w-4.5 h-4.5" })
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
							className: "font-display text-2xl font-bold text-white",
							children: checkingSetup ? "MaidanLive Admin Portal" : needsSetup ? "Initialize Super Admin" : requires2FA ? "Two-Factor Verification" : "Admin Portal Sign In"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-slate-400",
							children: needsSetup ? "No Super Admin exists in the database yet. Create the primary Super Admin account to lock setup and unlock broadcast controls." : requires2FA ? "Enter the 6-digit TOTP code generated by your authenticator app to complete sign-in." : "Restricted to authorized administrators, tournament organizers, broadcasters, and scorers."
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
					type: "error",
					message: error,
					onDismiss: () => setError(null)
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
					type: "info",
					message: infoMsg,
					onDismiss: () => setInfoMsg(null)
				}),
				setupCheckFailed && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-lg border border-amber-500/40 bg-amber-950/40 px-3.5 py-2.5 text-xs text-amber-200 flex items-center justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: setupCheckFailed }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => void checkSetupStatus(),
						className: "shrink-0 px-2.5 py-1 rounded bg-amber-500/20 hover:bg-amber-500/30 font-semibold text-amber-100",
						children: "Retry"
					})]
				}),
				checkingSetup ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "py-8 text-center text-sm text-slate-400",
					children: "Checking initialization status..."
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleSubmit,
					className: "space-y-4",
					children: [
						needsSetup && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-sm font-medium text-slate-300 mb-1",
							children: "Super Admin Name"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							required: true,
							value: name,
							onChange: (e) => setName(e.target.value),
							placeholder: "Full name",
							className: "w-full min-h-[44px] px-3.5 py-2 text-sm bg-slate-950 text-white border border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-sm font-medium text-slate-300 mb-1",
							children: "Email"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "email",
							required: true,
							autoComplete: "email",
							value: email,
							onChange: (e) => setEmail(e.target.value),
							disabled: requires2FA,
							className: "w-full min-h-[44px] px-3.5 py-2 text-sm bg-slate-950 text-white border border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#EA580C] disabled:opacity-60"
						})] }),
						!requires2FA && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-sm font-medium text-slate-300 mb-1",
							children: "Password"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "password",
							required: true,
							minLength: needsSetup ? 8 : 1,
							autoComplete: needsSetup ? "new-password" : "current-password",
							value: password,
							onChange: (e) => setPassword(e.target.value),
							placeholder: needsSetup ? "Minimum 8 characters" : "",
							className: "w-full min-h-[44px] px-3.5 py-2 text-sm bg-slate-950 text-white border border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
						})] }),
						requires2FA && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-sm font-medium text-slate-300 mb-1",
							children: "6-Digit Authenticator Code"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							inputMode: "numeric",
							pattern: "[0-9]{6}",
							maxLength: 6,
							required: true,
							autoFocus: true,
							value: totpCode,
							onChange: (e) => setTotpCode(e.target.value.replace(/\D/g, "").slice(0, 6)),
							placeholder: "000000",
							className: "w-full min-h-[48px] px-4 py-2 text-lg font-mono tracking-[0.35em] text-center bg-slate-950 text-white border border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
						})] }),
						needsSetup && requiresSetupKey && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-sm font-medium text-slate-300 mb-1",
							children: "Server Setup Key"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "password",
							required: true,
							value: setupKey,
							onChange: (e) => setSetupKey(e.target.value),
							placeholder: "Configured ADMIN_SETUP_KEY",
							className: "w-full min-h-[44px] px-3.5 py-2 text-sm bg-slate-950 text-white border border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "submit",
							disabled: submitting,
							className: "w-full min-h-[46px] px-4 py-2.5 text-sm font-semibold text-white bg-[#EA580C] rounded-lg hover:bg-orange-600 disabled:opacity-60 transition-colors",
							children: submitting ? "Please wait..." : needsSetup ? "Create Super Admin & Continue" : requires2FA ? "Verify 2FA & Sign In" : "Sign In to Admin Portal"
						}),
						requires2FA && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => {
								setRequires2FA(false);
								setTotpCode("");
								setInfoMsg(null);
								setError(null);
							},
							className: "w-full text-xs text-slate-400 hover:text-slate-200 underline",
							children: "Use a different account or re-enter password"
						})
					]
				})
			]
		})
	});
}
export { AdminLoginPage };
