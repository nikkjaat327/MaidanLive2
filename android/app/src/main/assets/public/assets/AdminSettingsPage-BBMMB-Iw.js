import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, Bn as Image, Cn as LoaderCircle, Ln as KeyRound, Qt as MonitorSmartphone, Wr as Clock, _t as Save, a as X, bt as RotateCcw, j as Trash2, kr as Database, ot as ShieldCheck, st as ShieldAlert, vn as LogOut, wt as RefreshCw, xr as Eye } from "./icons-vendor-BrH_wgPl.js";
import { l as authService, t as useAuth } from "./useAuth-GOldhoGN.js";
import { Er as persistSplashConfig, i as ROLE_LABELS, jt as FeedbackBanner } from "./index-DPk2Ckn0.js";
import { t as platformOpsService } from "./platformOpsService-YNQKld8F.js";
import { p as extractApiError } from "./httpClient-DDeKIgOY.js";
import { t as AppPermissionsPanel } from "./AppPermissionsPanel-BCwOtVG0.js";
import { t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
// src/components/admin/AdminSplashSettingsCard.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var DEFAULT_SPLASH_IMAGE = "/splash-players.webp";
var DEFAULT_SPLASH_SECONDS = 4;
var DURATION_PRESETS = [
	2,
	4,
	6,
	8,
	10
];
function AdminSplashSettingsCard({ canEdit, onSuccess, onError }) {
	const [config, setConfig] = (0, import_react.useState)(null);
	const [imageUrl, setImageUrl] = (0, import_react.useState)("");
	const [durationSeconds, setDurationSeconds] = (0, import_react.useState)(String(DEFAULT_SPLASH_SECONDS));
	const [loading, setLoading] = (0, import_react.useState)(true);
	const [saving, setSaving] = (0, import_react.useState)(false);
	const [previewImgError, setPreviewImgError] = (0, import_react.useState)(false);
	const [fullscreenPreviewOpen, setFullscreenPreviewOpen] = (0, import_react.useState)(false);
	const previewUrl = imageUrl.trim() || config?.defaultImageUrl || DEFAULT_SPLASH_IMAGE;
	const parsedSec = Number(durationSeconds);
	const validSeconds = Number.isFinite(parsedSec) && parsedSec > 0 ? Math.min(15, Math.max(.5, parsedSec)) : DEFAULT_SPLASH_SECONDS;
	(0, import_react.useEffect)(() => {
		let active = true;
		platformOpsService.getSplashConfig().then((res) => {
			if (!active) return;
			setConfig(res);
			setImageUrl(res.imageUrl || "");
			const sec = (res.durationMs || DEFAULT_SPLASH_SECONDS * 1e3) / 1e3;
			setDurationSeconds(String(Number(sec.toFixed(1))));
		}).catch(() => {
			if (!active) return;
			setDurationSeconds(String(DEFAULT_SPLASH_SECONDS));
		}).finally(() => {
			if (active) setLoading(false);
		});
		return () => {
			active = false;
		};
	}, []);
	(0, import_react.useEffect)(() => {
		setPreviewImgError(false);
	}, [previewUrl]);
	(0, import_react.useEffect)(() => {
		if (!fullscreenPreviewOpen) return;
		const timer = window.setTimeout(() => {
			setFullscreenPreviewOpen(false);
		}, Math.round(validSeconds * 1e3));
		return () => window.clearTimeout(timer);
	}, [fullscreenPreviewOpen, validSeconds]);
	async function handleSave(e) {
		e.preventDefault();
		if (!canEdit) return;
		const trimmedUrl = imageUrl.trim();
		if (trimmedUrl && !trimmedUrl.startsWith("/") && !/^https?:\/\//i.test(trimmedUrl)) {
			onError("Please enter a valid http(s) image URL or a path starting with /.");
			return;
		}
		const sec = Number(durationSeconds);
		if (!Number.isFinite(sec) || sec < .5 || sec > 15) {
			onError("Splash duration must be between 0.5 and 15 seconds.");
			return;
		}
		try {
			setSaving(true);
			const updated = await platformOpsService.updateSplashConfig({
				imageUrl: trimmedUrl,
				durationMs: Math.round(sec * 1e3)
			});
			setConfig(updated);
			setImageUrl(updated.imageUrl || "");
			const updatedSec = (updated.durationMs || DEFAULT_SPLASH_SECONDS * 1e3) / 1e3;
			setDurationSeconds(String(Number(updatedSec.toFixed(1))));
			persistSplashConfig({
				imageUrl: updated.imageUrl,
				effectiveImageUrl: updated.effectiveImageUrl,
				durationMs: updated.durationMs
			});
			onSuccess(`Splash screen updated (${updatedSec.toFixed(1)}s${updated.imageUrl ? ", custom image" : ", default image"}). Reload the app to see it on startup.`);
		} catch (err) {
			onError(extractApiError(err, "Failed to save splash screen settings."));
		} finally {
			setSaving(false);
		}
	}
	function handleResetDefaults() {
		setImageUrl("");
		setDurationSeconds(String(DEFAULT_SPLASH_SECONDS));
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
		onSubmit: handleSave,
		className: "bg-white border border-slate-200 rounded-xl p-5 space-y-5",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-col sm:flex-row sm:items-start justify-between gap-3",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-start gap-2.5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "w-9 h-9 rounded-lg bg-orange-50 border border-orange-200 flex items-center justify-center shrink-0 mt-0.5",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Image, { className: "w-4 h-4 text-[#EA580C]" })
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "text-base font-bold text-slate-900",
					children: "Splash Screen Image & Timing"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-slate-500 mt-0.5",
					children: "Controls the startup splash screen shown to viewers when opening the app (default: 4 seconds)."
				})] })]
			}), config?.updatedAt && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: "text-[11px] text-slate-500 shrink-0",
				children: [
					"Updated ",
					new Date(config.updatedAt).toLocaleDateString(),
					config.updatedByName ? ` by ${config.updatedByName}` : ""
				]
			})]
		}), loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "text-xs text-slate-500",
			children: "Loading splash screen settings..."
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "grid grid-cols-1 md:grid-cols-[1fr_180px] gap-5 items-start",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1.5",
							children: "Splash Image URL"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							disabled: !canEdit,
							value: imageUrl,
							onChange: (e) => setImageUrl(e.target.value),
							placeholder: "https://example.com/splash.webp (leave blank for default)",
							className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#EA580C]/30 focus:border-[#EA580C] disabled:bg-slate-50 disabled:text-slate-500"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[11px] text-slate-500 mt-1",
							children: "Paste any direct HTTPS image URL (portrait 9:16 recommended) or leave empty to use the default MaidanLive artwork."
						})
					] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "w-3.5 h-3.5 text-slate-500" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Display Duration (seconds)" })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "number",
								min: .5,
								max: 15,
								step: .5,
								disabled: !canEdit,
								value: durationSeconds,
								onChange: (e) => setDurationSeconds(e.target.value),
								className: "w-28 min-h-[42px] px-3 py-2 text-sm font-mono tabular-nums font-bold border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#EA580C]/30 focus:border-[#EA580C] disabled:bg-slate-50 disabled:text-slate-500"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex flex-wrap items-center gap-1.5",
								children: DURATION_PRESETS.map((sec) => {
									const active = Math.abs(validSeconds - sec) < .05;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										disabled: !canEdit,
										onClick: () => setDurationSeconds(String(sec)),
										className: `min-h-[36px] px-3 rounded-lg border text-xs font-semibold tabular-nums transition-colors disabled:opacity-50 ${active ? "bg-[#EA580C] border-[#EA580C] text-white" : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"}`,
										children: [
											sec,
											"s",
											sec === 4 ? " (Default)" : ""
										]
									}, sec);
								})
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[11px] text-slate-500 mt-1",
							children: "Allowed range: 0.5s to 15s. The image will stay visible for this exact timing on app launch."
						})
					] }),
					previewImgError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs",
						children: "This image URL could not be loaded in preview. Double-check the URL before saving (viewers will fall back to default artwork if loading fails)."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-2 pt-1",
						children: [
							canEdit && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "submit",
								disabled: saving,
								className: "min-h-[42px] inline-flex items-center gap-1.5 px-5 py-2 text-sm font-semibold text-white bg-[#EA580C] rounded-lg hover:bg-orange-600 disabled:opacity-50",
								children: [saving ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-4 h-4 animate-spin shrink-0" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Save, { className: "w-4 h-4 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: saving ? "Saving..." : "Save Splash Settings" })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => setFullscreenPreviewOpen(true),
								className: "min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-800 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
									"Preview (",
									validSeconds.toFixed(1),
									"s)"
								] })]
							}),
							canEdit && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: handleResetDefaults,
								className: "min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Reset to Default" })]
							})
						]
					}),
					!canEdit && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-[11px] text-amber-700 font-medium",
						children: "Only Administrators can update splash screen image and timing."
					})
				]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mx-auto md:mx-0 w-[160px] space-y-1.5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "relative aspect-[9/16] w-full rounded-2xl overflow-hidden bg-[#070d1a] border border-slate-300 shadow-sm",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
							src: previewImgError ? "/splash-players-opt.jpg" : previewUrl,
							alt: "Splash preview",
							className: "w-full h-full object-cover object-top",
							onError: () => setPreviewImgError(true)
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "absolute inset-0 bg-gradient-to-b from-[#070d1a]/50 via-transparent to-[#070d1a]/85" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "absolute top-3 left-0 right-0 flex flex-col items-center pointer-events-none",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "font-display font-extrabold text-[11px] tracking-wider text-white drop-shadow",
								children: ["MAIDAN", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-orange-400",
									children: "LIVE"
								})]
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "absolute bottom-2.5 left-0 right-0 flex justify-center pointer-events-none",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "px-2 py-0.5 rounded bg-black/65 text-white text-[10px] font-mono tabular-nums font-bold",
								children: [validSeconds.toFixed(1), "s"]
							})
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-[10px] text-center text-slate-500",
					children: imageUrl.trim() ? "Custom Image Preview" : "Default Artwork"
				})]
			})]
		})]
	}), fullscreenPreviewOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		role: "dialog",
		"aria-modal": "true",
		"aria-label": "Splash Screen Preview",
		onClick: () => setFullscreenPreviewOpen(false),
		className: "fixed inset-0 z-[100000] bg-[#070d1a] flex items-center justify-center overflow-hidden cursor-pointer",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
				src: previewImgError ? "/splash-players-opt.jpg" : previewUrl,
				alt: "Fullscreen splash preview",
				className: "w-full h-full max-w-[620px] object-cover object-top"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "absolute inset-0 bg-gradient-to-b from-[#070d1a]/45 via-transparent to-[#070d1a]/85 pointer-events-none" }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "absolute top-[10%] left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5 pointer-events-none",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
					src: "/brand-logo-white-sm.webp",
					alt: "MaidanLive",
					className: "w-12 h-12 object-contain"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "font-display font-extrabold text-2xl tracking-wider text-white drop-shadow",
					children: ["MAIDAN", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-orange-500",
						children: "LIVE"
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "absolute bottom-6 left-1/2 -translate-x-1/2 text-white/80 text-xs font-semibold tracking-widest uppercase pointer-events-none",
				children: [
					"Preview • ",
					validSeconds.toFixed(1),
					"s • Tap to close"
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				onClick: (e) => {
					e.stopPropagation();
					setFullscreenPreviewOpen(false);
				},
				"aria-label": "Close preview",
				className: "absolute top-4 right-4 w-10 h-10 rounded-full bg-black/60 text-white border border-white/20 flex items-center justify-center hover:bg-black/80",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-5 h-5" })
			})
		]
	})] });
}
// src/pages/admin/AdminSettingsPage.tsx
function AdminSettingsPage() {
	const { adminUser, refreshAdmin } = useAuth();
	const canEditSplash = adminUser?.role === "SUPER_ADMIN" || adminUser?.role === "ADMIN";
	const [currentPassword, setCurrentPassword] = (0, import_react.useState)("");
	const [newPassword, setNewPassword] = (0, import_react.useState)("");
	const [saving, setSaving] = (0, import_react.useState)(false);
	const [error, setError] = (0, import_react.useState)(null);
	const [success, setSuccess] = (0, import_react.useState)(null);
	const [diagnostics, setDiagnostics] = (0, import_react.useState)(null);
	const [retryingMongo, setRetryingMongo] = (0, import_react.useState)(false);
	const [totpSetup, setTotpSetup] = (0, import_react.useState)(null);
	const [totpCode, setTotpCode] = (0, import_react.useState)("");
	const [disablePassword, setDisablePassword] = (0, import_react.useState)("");
	const [saving2fa, setSaving2fa] = (0, import_react.useState)(false);
	const [sessions, setSessions] = (0, import_react.useState)([]);
	const [loadingSessions, setLoadingSessions] = (0, import_react.useState)(true);
	const loadDiagnosticsAndSessions = (0, import_react.useCallback)(async () => {
		try {
			const [diagRes, sessRes] = await Promise.all([platformOpsService.getDiagnostics().catch(() => null), authService.listSessions("admin").catch(() => [])]);
			if (diagRes) setDiagnostics(diagRes);
			setSessions(sessRes);
		} finally {
			setLoadingSessions(false);
		}
	}, []);
	(0, import_react.useEffect)(() => {
		loadDiagnosticsAndSessions();
	}, [loadDiagnosticsAndSessions]);
	async function handleRetryMongo() {
		try {
			setRetryingMongo(true);
			setError(null);
			const res = await platformOpsService.retryMongoConnection();
			setSuccess(`${res.message}${res.syncedRecords ? ` (${res.syncedRecords} SQLite records synced)` : ""}`);
			await loadDiagnosticsAndSessions();
		} catch (err) {
			setError(extractApiError(err, "Failed to retry MongoDB connection."));
		} finally {
			setRetryingMongo(false);
		}
	}
	async function handlePasswordUpdate(e) {
		e.preventDefault();
		try {
			setSaving(true);
			setError(null);
			setSuccess(null);
			await authService.changeAdminPassword({
				currentPassword,
				newPassword
			});
			setCurrentPassword("");
			setNewPassword("");
			setSuccess("Password updated successfully.");
		} catch (err) {
			setError(extractApiError(err, "Failed to change password."));
		} finally {
			setSaving(false);
		}
	}
	async function handleStart2FA() {
		try {
			setSaving2fa(true);
			setError(null);
			const res = await authService.setup2FA("admin");
			setTotpSetup(res);
		} catch (err) {
			setError(extractApiError(err, "Failed to initialize 2FA setup."));
		} finally {
			setSaving2fa(false);
		}
	}
	async function handleVerify2FA(e) {
		e.preventDefault();
		try {
			setSaving2fa(true);
			setError(null);
			await authService.verify2FA(totpCode.trim(), "admin");
			setTotpSetup(null);
			setTotpCode("");
			await refreshAdmin();
			setSuccess("Two-factor authentication (TOTP) enabled for your account.");
		} catch (err) {
			setError(extractApiError(err, "Failed to verify 2FA code."));
		} finally {
			setSaving2fa(false);
		}
	}
	async function handleDisable2FA(e) {
		e.preventDefault();
		try {
			setSaving2fa(true);
			setError(null);
			await authService.disable2FA(disablePassword, "admin");
			setDisablePassword("");
			await refreshAdmin();
			setSuccess("Two-factor authentication disabled.");
		} catch (err) {
			setError(extractApiError(err, "Failed to disable 2FA."));
		} finally {
			setSaving2fa(false);
		}
	}
	async function handleRevokeSession(sessionId) {
		try {
			await authService.revokeSession(sessionId, "admin");
			setSuccess("Session revoked.");
			await loadDiagnosticsAndSessions();
		} catch (err) {
			setError(extractApiError(err, "Failed to revoke session."));
		}
	}
	async function handleLogoutAll() {
		try {
			await authService.logoutAllSessions("admin");
			setSuccess("All active sessions revoked.");
			await loadDiagnosticsAndSessions();
		} catch (err) {
			setError(extractApiError(err, "Failed to revoke all sessions."));
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "max-w-4xl space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "font-display text-2xl sm:text-3xl font-bold text-slate-900",
				children: "Security, Sessions & System Diagnostics"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-slate-500 mt-1",
				children: "Splash screen image & timing, dual-database health, MediaMTX endpoints, 2FA setup, and active device sessions."
			})] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
				type: "error",
				message: error,
				onDismiss: () => setError(null)
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
				type: "success",
				message: success,
				onDismiss: () => setSuccess(null)
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "bg-white border border-slate-200 rounded-xl p-5 space-y-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "text-base font-bold text-slate-900",
					children: "Active Admin Session"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-500",
							children: "Name"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-medium text-slate-900 mt-0.5",
							children: adminUser?.name
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-500",
							children: "Email"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-medium text-slate-900 mt-0.5",
							children: adminUser?.email
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-500",
							children: "Role"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-medium text-slate-900 mt-0.5",
							children: adminUser ? ROLE_LABELS[adminUser.role] : "—"
						})] })
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AdminSplashSettingsCard, {
				canEdit: canEditSplash,
				onSuccess: (msg) => {
					setError(null);
					setSuccess(msg);
				},
				onError: (msg) => {
					setSuccess(null);
					setError(msg);
				}
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "bg-white border border-slate-200 rounded-xl p-5 space-y-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col sm:flex-row sm:items-center justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Database, { className: "w-5 h-5 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-base font-bold text-slate-900",
							children: "Database Engine & Broadcast Diagnostics"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-500",
							children: "Automatic SQLite fallback preserves operations when MongoDB is unavailable."
						})] })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						disabled: retryingMongo,
						onClick: handleRetryMongo,
						className: "min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#EA580C] rounded-lg hover:bg-orange-600 disabled:opacity-50 whitespace-nowrap",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: `w-3.5 h-3.5 ${retryingMongo ? "animate-spin" : ""}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: retryingMongo ? "Connecting..." : "Retry MongoDB" })]
					})]
				}), diagnostics ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-3 text-xs",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 sm:grid-cols-3 gap-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-3 rounded-lg bg-slate-50 border border-slate-200",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-slate-500",
											children: "Active Database Engine"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-mono text-sm font-bold text-slate-900 uppercase mt-1",
											children: diagnostics.database.engine
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-[11px] text-slate-500 mt-0.5",
											children: ["Mongo: ", diagnostics.database.mongoConnected ? "Connected" : "Fallback / Disconnected"]
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-3 rounded-lg bg-slate-50 border border-slate-200",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-slate-500",
											children: "SQLite Fallback Store"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-mono text-[11px] font-semibold text-slate-800 mt-1 break-all",
											children: diagnostics.database.sqlitePath
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-[11px] text-slate-500 mt-0.5",
											children: [
												"Runtime: Node ",
												diagnostics.nodeVersion,
												" · Up ",
												Math.floor(diagnostics.uptimeSeconds / 60),
												"m"
											]
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-3 rounded-lg bg-slate-50 border border-slate-200",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-slate-500",
											children: "MediaMTX Endpoints"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "font-mono text-[11px] text-slate-800 mt-1 truncate",
											children: ["RTMP: ", diagnostics.mediamtx.rtmpBase]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "font-mono text-[11px] text-slate-600 truncate",
											children: ["HLS: ", diagnostics.mediamtx.hlsBase]
										})
									]
								})
							]
						}),
						diagnostics.database.lastMongoError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 font-mono text-[11px]",
							children: ["Last Mongo error: ", diagnostics.database.lastMongoError]
						}),
						diagnostics.database.sqliteCounts && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5",
							children: [
								"SQLite Collection Record Counts (",
								diagnostics.database.totalSqliteRecords,
								" total)"
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex flex-wrap gap-1.5",
							children: Object.entries(diagnostics.database.sqliteCounts).map(([col, count]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "px-2 py-1 rounded bg-slate-100 border border-slate-200 font-mono text-[11px] text-slate-700",
								children: [
									col,
									": ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: count })
								]
							}, col))
						})] })
					]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-slate-500",
					children: "Loading diagnostics..."
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "bg-white border border-slate-200 rounded-xl p-5 space-y-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2",
							children: [adminUser?.totpEnabled ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "w-5 h-5 text-emerald-600" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldAlert, { className: "w-5 h-5 text-amber-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-base font-bold text-slate-900",
								children: "Two-Factor Authentication (TOTP)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-xs text-slate-500",
								children: [
									"Status:",
									" ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
										className: adminUser?.totpEnabled ? "text-emerald-600" : "text-amber-600",
										children: adminUser?.totpEnabled ? "Enabled & Active" : "Not Configured"
									})
								]
							})] })]
						}), !adminUser?.totpEnabled && !totpSetup && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: saving2fa,
							onClick: handleStart2FA,
							className: "min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(KeyRound, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Enable 2FA" })]
						})]
					}),
					totpSetup && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("form", {
						onSubmit: handleVerify2FA,
						className: "p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-4",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col sm:flex-row items-start sm:items-center gap-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
								src: totpSetup.qrDataUrl,
								alt: "2FA Authenticator QR Code",
								className: "w-36 h-36 rounded-lg border border-slate-200 bg-white p-1.5"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-2 text-xs",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-semibold text-slate-900",
										children: "Scan this QR code with Google Authenticator, Authy, or 1Password:"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-slate-600",
										children: [
											"Manual secret:",
											" ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
												className: "px-2 py-0.5 rounded bg-slate-200 font-mono text-slate-900",
												children: totpSetup.manualSecret
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-2 pt-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											inputMode: "numeric",
											pattern: "[0-9]{6}",
											maxLength: 6,
											required: true,
											value: totpCode,
											onChange: (e) => setTotpCode(e.target.value.replace(/\D/g, "").slice(0, 6)),
											placeholder: "Enter 6-digit code",
											className: "min-h-[40px] w-40 px-3 py-1.5 text-sm font-mono tracking-widest border border-slate-300 rounded-lg"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "submit",
											disabled: saving2fa || totpCode.length !== 6,
											className: "min-h-[40px] px-4 py-1.5 text-xs font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 disabled:opacity-50",
											children: saving2fa ? "Verifying..." : "Verify & Activate 2FA"
										})]
									})
								]
							})]
						})
					}),
					adminUser?.totpEnabled && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						onSubmit: handleDisable2FA,
						className: "flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "password",
							required: true,
							value: disablePassword,
							onChange: (e) => setDisablePassword(e.target.value),
							placeholder: "Current password to disable 2FA",
							className: "min-h-[40px] flex-1 min-w-[200px] px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "submit",
							disabled: saving2fa,
							className: "min-h-[40px] px-4 py-1.5 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 disabled:opacity-50",
							children: "Disable 2FA"
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				onSubmit: handlePasswordUpdate,
				className: "bg-white border border-slate-200 rounded-xl p-5 space-y-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-base font-bold text-slate-900",
						children: "Change Password"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 sm:grid-cols-2 gap-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-sm font-medium text-slate-700 mb-1",
							children: "Current Password"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "password",
							required: true,
							value: currentPassword,
							onChange: (e) => setCurrentPassword(e.target.value),
							className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-sm font-medium text-slate-700 mb-1",
							children: "New Password"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "password",
							required: true,
							minLength: 6,
							value: newPassword,
							onChange: (e) => setNewPassword(e.target.value),
							className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
						})] })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "submit",
						disabled: saving,
						className: "min-h-[42px] px-5 py-2 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50",
						children: saving ? "Updating..." : "Update Password"
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "bg-white border border-slate-200 rounded-xl overflow-hidden",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MonitorSmartphone, { className: "w-4 h-4 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-base font-bold text-slate-900",
							children: "Active Sessions"
						})]
					}), sessions.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: handleLogoutAll,
						className: "min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LogOut, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Revoke All Sessions" })]
					})]
				}), loadingSessions ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "p-5 text-xs text-slate-500",
					children: "Loading active sessions..."
				}) : sessions.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "p-5 text-xs text-slate-500",
					children: "No active tracked refresh sessions found."
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "divide-y divide-slate-100",
					children: sessions.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "font-semibold text-slate-900 truncate",
								children: [
									s.userAgent || "Browser / Device",
									" ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-mono text-[11px] text-slate-500",
										children: [
											"(",
											s.ipAddress || "unknown IP",
											")"
										]
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-slate-500 mt-0.5",
								children: [
									"Last active: ",
									new Date(s.lastActiveAt).toLocaleString(),
									" · Expires:",
									" ",
									new Date(s.expiresAt).toLocaleDateString()
								]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => handleRevokeSession(s.id),
							className: "min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50 rounded-md self-start sm:self-auto",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Revoke" })]
						})]
					}, s.id))
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppPermissionsPanel, { portal: "admin" })
		]
	});
}
export { AdminSettingsPage };
