import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, At as Plus, Cn as LoaderCircle, D as Trophy, Dn as Link, It as Phone, Or as Download, Pi as BadgeCheck, Vi as ArrowLeft, Yn as HardDrive, a as X, j as Trash2, li as Check, mi as Camera, ot as ShieldCheck, ri as CircleCheck, vr as FileText, wt as RefreshCw, x as Upload, xr as Eye, yi as CalendarClock, yr as FileCheck2, zi as ArrowRight } from "./icons-vendor-BrH_wgPl.js";
import { n as SPORT_OPTIONS } from "./sports-lzkNNMOk.js";
import { t as platformOpsService } from "./platformOpsService-YNQKld8F.js";
import { p as extractApiError } from "./httpClient-DDeKIgOY.js";
import { c as isPlayerIdRequiredApiError, d as Modal, jt as FeedbackBanner, k as pickNativeImageAsFile } from "./index-DPk2Ckn0.js";
import { n as computeDateDrivenTournamentStatus, r as safeExternalUrl, t as TournamentGalleryUploadField } from "./TournamentGalleryUploadField-CVWU_HkX.js";
import { t as Capacitor } from "./dist-CFkD9yQB.js";
import { a as signInWithPopup, c as initializeApp, i as onAuthStateChanged, o as getApp, r as getAuth, s as getApps, t as GoogleAuthProvider } from "./auth-vendor-siUwqGfk.js";
import { t as firebase_applet_config_default } from "./firebase-applet-config-CF0vI6vT.js";
import { r as saveBlobDownload } from "./fileAndShareService-YtZAx3M0.js";
import { t as ConfirmDialog } from "./ConfirmDialog-CIjgxyrO.js";
import { t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
import { t as MapPinPicker } from "./MapPinPicker-B7wJGfhX.js";
import { t as useFormDraft } from "./useFormDraft-BOXDB8kO.js";
import { n as useLanguage } from "./LanguageContext-Db6ZSFJJ.js";
// src/services/drive/googleDriveService.ts
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var GOOGLE_DRIVE_SCOPES = ["https://www.googleapis.com/auth/drive.file", "https://www.googleapis.com/auth/drive.metadata.readonly"];
var app = getApps().length > 0 ? getApp() : initializeApp(firebase_applet_config_default);
var auth = getAuth(app);
var provider = new GoogleAuthProvider();
for (const scope of GOOGLE_DRIVE_SCOPES) provider.addScope(scope);
var cachedDriveAccessToken = null;
var isSigningIn = false;
var pickerScriptPromise = null;
function initGoogleDriveAuth(onReady, onSignedOut) {
	return onAuthStateChanged(auth, (user) => {
		if (user && cachedDriveAccessToken) onReady?.(user, cachedDriveAccessToken);
		else if (!user) {
			cachedDriveAccessToken = null;
			onSignedOut?.();
		} else if (!isSigningIn && !cachedDriveAccessToken) onSignedOut?.();
	});
}
function getCachedDriveAccessToken() {
	return cachedDriveAccessToken;
}
async function signInWithGoogleDrive() {
	isSigningIn = true;
	try {
		const result = await signInWithPopup(auth, provider);
		const credential = GoogleAuthProvider.credentialFromResult(result);
		if (!credential?.accessToken) throw new Error("Google authentication did not return a Drive access token.");
		cachedDriveAccessToken = credential.accessToken;
		return {
			user: result.user,
			accessToken: cachedDriveAccessToken
		};
	} finally {
		isSigningIn = false;
	}
}
function loadGooglePickerApi() {
	if (typeof window === "undefined") return Promise.reject(/* @__PURE__ */ new Error("Google Picker is only available in the browser."));
	const win = window;
	if (win.google?.picker) return Promise.resolve();
	if (pickerScriptPromise) return pickerScriptPromise;
	pickerScriptPromise = new Promise((resolve, reject) => {
		const finishLoad = () => {
			if (!win.gapi) {
				reject(/* @__PURE__ */ new Error("Google API loader failed to initialize."));
				return;
			}
			win.gapi.load("picker", {
				callback: () => {
					if (win.google?.picker) resolve();
					else reject(/* @__PURE__ */ new Error("Google Picker library failed to load."));
				},
				onerror: () => reject(/* @__PURE__ */ new Error("Failed to load Google Picker script."))
			});
		};
		const existing = document.querySelector("script[src=\"https://apis.google.com/js/api.js\"]");
		if (existing) {
			if (win.gapi) finishLoad();
			else existing.addEventListener("load", finishLoad, { once: true });
			return;
		}
		const script = document.createElement("script");
		script.src = "https://apis.google.com/js/api.js";
		script.async = true;
		script.defer = true;
		script.onload = finishLoad;
		script.onerror = () => {
			pickerScriptPromise = null;
			reject(/* @__PURE__ */ new Error("Could not load Google Picker API script."));
		};
		document.head.appendChild(script);
	});
	return pickerScriptPromise;
}
async function openGoogleDrivePicker(params) {
	await loadGooglePickerApi();
	const gPicker = window.google.picker;
	const pickerOrigin = window.location.ancestorOrigins && window.location.ancestorOrigins.length > 0 ? window.location.ancestorOrigins[window.location.ancestorOrigins.length - 1] : window.location.origin;
	return new Promise((resolve) => {
		const docsView = new gPicker.DocsView(gPicker.ViewId.DOCS);
		if (params.mimeTypes && params.mimeTypes.length > 0) docsView.setMimeTypes(params.mimeTypes.join(","));
		const builder = new gPicker.PickerBuilder().addView(docsView).addView(new gPicker.DocsUploadView()).setOAuthToken(params.accessToken).setOrigin(pickerOrigin).setCallback((data) => {
			if (data?.action === gPicker.Action.PICKED && Array.isArray(data.docs) && data.docs[0]) {
				const picked = data.docs[0];
				resolve({
					id: picked.id,
					name: picked.name || "drive-document",
					mimeType: picked.mimeType || "application/octet-stream",
					sizeBytes: Number(picked.sizeBytes) || void 0,
					url: picked.url || void 0
				});
			} else if (data?.action === gPicker.Action.CANCEL) resolve(null);
		});
		if (params.title) builder.setTitle(params.title);
		builder.build().setVisible(true);
	});
}
async function downloadGoogleDriveFileAsFile(params) {
	const { accessToken, picked } = params;
	const isGoogleDoc = picked.mimeType === "application/vnd.google-apps.document";
	const fetchUrl = isGoogleDoc ? `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(picked.id)}/export?mimeType=application/pdf` : `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(picked.id)}?alt=media`;
	const response = await fetch(fetchUrl, { headers: { Authorization: `Bearer ${accessToken}` } });
	if (!response.ok) {
		if (response.status === 401 || response.status === 403) {
			cachedDriveAccessToken = null;
			throw new Error("Google Drive authorization expired or insufficient. Please sign in with Google again.");
		}
		throw new Error(`Failed to fetch file from Google Drive (${response.status}).`);
	}
	const blob = await response.blob();
	const targetMime = isGoogleDoc ? "application/pdf" : picked.mimeType || blob.type || "application/octet-stream";
	const targetName = isGoogleDoc && !picked.name.toLowerCase().endsWith(".pdf") ? `${picked.name}.pdf` : picked.name;
	return new File([blob], targetName, { type: targetMime });
}
// src/components/common/DocumentUploadField.tsx
var import_jsx_runtime = require_jsx_runtime();
var DEFAULT_MAX_BYTES = 0xa00000;
function formatBytes(bytes) {
	if (!bytes || bytes <= 0) return "";
	if (bytes < 1024) return `${bytes} B`;
	if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
	return `${(bytes / 1048576).toFixed(2)} MB`;
}
function getExt(name) {
	const idx = name.lastIndexOf(".");
	return idx >= 0 ? name.slice(idx).toLowerCase() : "";
}
function DocumentUploadField({ label, helperText, purpose, accept, allowedMimeTypesForPicker, maxSizeBytes = DEFAULT_MAX_BYTES, value, tournamentId, registrationId, disabled = false, onUploaded }) {
	const fileInputRef = (0, import_react.useRef)(null);
	const [driveReady, setDriveReady] = (0, import_react.useState)(Boolean(getCachedDriveAccessToken()));
	const [driveConnecting, setDriveConnecting] = (0, import_react.useState)(false);
	const [uploading, setUploading] = (0, import_react.useState)(false);
	const [progress, setProgress] = (0, import_react.useState)(0);
	const [error, setError] = (0, import_react.useState)("");
	const [replaceAction, setReplaceAction] = (0, import_react.useState)(null);
	const [previewOpen, setPreviewOpen] = (0, import_react.useState)(false);
	const [previewUrl, setPreviewUrl] = (0, import_react.useState)("");
	const [previewMime, setPreviewMime] = (0, import_react.useState)("");
	const [previewLoading, setPreviewLoading] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		const unsub = initGoogleDriveAuth(() => setDriveReady(true), () => setDriveReady(false));
		return () => unsub();
	}, []);
	(0, import_react.useEffect)(() => {
		return () => {
			if (previewUrl) URL.revokeObjectURL(previewUrl);
		};
	}, [previewUrl]);
	const validateClientFile = (file) => {
		if (file.size <= 0) return "Selected file is empty.";
		if (file.size > maxSizeBytes) return `File is too large (${formatBytes(file.size)}). Maximum allowed size is ${formatBytes(maxSizeBytes)}.`;
		const allowedExts = purpose === "PAYMENT_PROOF" ? [
			".jpg",
			".jpeg",
			".png",
			".webp",
			".pdf"
		] : [
			".pdf",
			".jpg",
			".jpeg",
			".png",
			".webp",
			".doc",
			".docx"
		];
		const ext = getExt(file.name);
		if (!allowedExts.includes(ext)) return `Unsupported file type. Allowed formats: ${allowedExts.join(", ").toUpperCase()}.`;
		return null;
	};
	const performUpload = async (file, source, driveFileId, driveWebViewLink) => {
		const validationErr = validateClientFile(file);
		if (validationErr) {
			setError(validationErr);
			return;
		}
		setError("");
		setUploading(true);
		setProgress(10);
		try {
			onUploaded(await platformOpsService.uploadDocument({
				file,
				purpose,
				source,
				driveFileId,
				driveWebViewLink,
				tournamentId,
				registrationId,
				onProgress: (pct) => setProgress(pct)
			}));
		} catch (err) {
			setError(err.response?.data?.message || err.message || "Upload failed.");
		} finally {
			setUploading(false);
			setProgress(0);
		}
	};
	const handleDeviceFileSelected = async (e) => {
		const file = e.target.files?.[0];
		e.target.value = "";
		if (!file) return;
		await performUpload(file, "DEVICE");
	};
	const handleGoogleSignIn = async () => {
		setError("");
		setDriveConnecting(true);
		try {
			await signInWithGoogleDrive();
			setDriveReady(true);
		} catch (err) {
			setError(err.message || "Google sign-in was cancelled or failed.");
		} finally {
			setDriveConnecting(false);
		}
	};
	const handlePickFromDrive = async () => {
		setError("");
		let token = getCachedDriveAccessToken();
		if (!token) {
			setDriveConnecting(true);
			try {
				token = (await signInWithGoogleDrive()).accessToken;
				setDriveReady(true);
			} catch (err) {
				setError(err.message || "Please sign in with Google to access Google Drive.");
				setDriveConnecting(false);
				return;
			} finally {
				setDriveConnecting(false);
			}
		}
		try {
			const picked = await openGoogleDrivePicker({
				accessToken: token,
				mimeTypes: allowedMimeTypesForPicker,
				title: purpose === "PAYMENT_PROOF" ? "Select Payment Screenshot / Receipt from Google Drive" : "Select Team Verification Document from Google Drive"
			});
			if (!picked) return;
			setUploading(true);
			setProgress(25);
			const downloadedFile = await downloadGoogleDriveFileAsFile({
				accessToken: token,
				picked
			});
			await performUpload(downloadedFile, "GOOGLE_DRIVE", picked.id, picked.url);
		} catch (err) {
			setUploading(false);
			setProgress(0);
			setError(err.message || "Failed to import document from Google Drive.");
		}
	};
	const triggerDevicePicker = () => {
		if (value?.fileId) setReplaceAction("DEVICE");
		else fileInputRef.current?.click();
	};
	const triggerDrivePicker = () => {
		if (value?.fileId) setReplaceAction("DRIVE");
		else handlePickFromDrive();
	};
	const handleOpenPreview = async () => {
		if (!value?.fileId) return;
		setPreviewOpen(true);
		setPreviewLoading(true);
		setError("");
		try {
			if (previewUrl) URL.revokeObjectURL(previewUrl);
			const res = await platformOpsService.fetchProtectedFileBlob(`/v1/documents/${value.fileId}`, "customer");
			setPreviewUrl(res.objectUrl);
			setPreviewMime(res.mimeType || value.mimeType);
		} catch (err) {
			setError(err.response?.data?.message || "Unable to load document preview.");
			setPreviewOpen(false);
		} finally {
			setPreviewLoading(false);
		}
	};
	const [downloadSavedNote, setDownloadSavedNote] = (0, import_react.useState)("");
	const handleCameraCapture = async () => {
		setError("");
		try {
			const file = await pickNativeImageAsFile({
				source: "CAMERA",
				quality: 88,
				fileNamePrefix: purpose === "PAYMENT_PROOF" ? "payment-proof" : "verification-doc"
			});
			if (file) await performUpload(file, "DEVICE");
		} catch (err) {
			setError(err?.message || "Unable to capture document photo.");
		}
	};
	const handleDownload = async () => {
		if (!value?.fileId) return;
		setError("");
		setDownloadSavedNote("");
		try {
			const res = await platformOpsService.fetchProtectedFileBlob(`/v1/documents/${value.fileId}?download=1`, "customer");
			const saved = await saveBlobDownload(res.blob, value.fileName || "document");
			URL.revokeObjectURL(res.objectUrl);
			if (Capacitor.isNativePlatform() && saved.saved) setDownloadSavedNote(`Saved to ${saved.locationLabel}`);
		} catch (err) {
			setError(err.response?.data?.message || err?.message || "Unable to download document.");
		}
	};
	const isImage = (previewMime || value?.mimeType || "").startsWith("image/");
	const isPdf = (previewMime || value?.mimeType || "").includes("pdf");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-2",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center justify-between gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
					className: "block text-xs font-semibold text-slate-700",
					children: label
				}), helperText && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-[11px] text-slate-500",
					children: helperText
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
				ref: fileInputRef,
				type: "file",
				accept,
				onChange: handleDeviceFileSelected,
				className: "hidden"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center gap-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						disabled: disabled || uploading,
						onClick: triggerDevicePicker,
						className: "min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 disabled:opacity-50",
						children: [value?.fileId ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "w-3.5 h-3.5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Upload, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: value?.fileId ? "Replace from Device" : "Upload from Device" })]
					}),
					Capacitor.isNativePlatform() && !value?.fileId && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						disabled: disabled || uploading,
						onClick: () => void handleCameraCapture(),
						className: "min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 disabled:opacity-50",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Take Photo" })]
					}),
					!driveReady ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						disabled: disabled || uploading || driveConnecting,
						onClick: handleGoogleSignIn,
						className: "gsi-material-button min-h-[34px] inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-50 disabled:opacity-50 shadow-2xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "gsi-material-button-icon w-4 h-4 shrink-0 inline-block",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
								version: "1.1",
								xmlns: "http://www.w3.org/2000/svg",
								viewBox: "0 0 48 48",
								style: { display: "block" },
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
										fill: "#EA4335",
										d: "M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
										fill: "#4285F4",
										d: "M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
										fill: "#FBBC05",
										d: "M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
										fill: "#34A853",
										d: "M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
										fill: "none",
										d: "M0 0h48v48H0z"
									})
								]
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "gsi-material-button-contents",
							children: driveConnecting ? "Connecting..." : "Sign in with Google (Drive)"
						})]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						disabled: disabled || uploading,
						onClick: triggerDrivePicker,
						className: "min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100 disabled:opacity-50",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(HardDrive, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: value?.fileId ? "Replace via Google Drive" : "Choose from Google Drive" })]
					})
				]
			}),
			uploading && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-1",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between text-[11px] font-medium text-slate-600",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "inline-flex items-center gap-1.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3 h-3 animate-spin text-[#EA580C]" }), "Uploading document..."]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [progress, "%"] })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "w-full h-1.5 bg-slate-200 rounded-full overflow-hidden",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "h-full bg-[#EA580C] transition-all duration-200",
						style: { width: `${Math.max(8, progress)}%` }
					})
				})]
			}),
			value?.fileId && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg border border-emerald-200 bg-emerald-50/70",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-4 h-4 text-emerald-600 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs font-semibold text-slate-900 truncate",
							children: value.fileName
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-[11px] text-slate-600",
							children: [value.source === "GOOGLE_DRIVE" ? "Imported from Google Drive" : "Uploaded from Device", value.sizeBytes ? ` · ${formatBytes(value.sizeBytes)}` : ""]
						})]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-1.5 shrink-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: handleOpenPreview,
						className: "min-h-[30px] inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md bg-white border border-slate-200 text-slate-700 hover:bg-slate-50",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Preview" })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: handleDownload,
						className: "min-h-[30px] inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md bg-white border border-slate-200 text-slate-700 hover:bg-slate-50",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Download" })]
					})]
				})]
			}),
			downloadSavedNote && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-[11px] font-medium text-emerald-700",
				children: downloadSavedNote
			}),
			error && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "text-xs font-medium text-red-600 flex items-center gap-1",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-3.5 h-3.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: error })]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ConfirmDialog, {
				open: replaceAction !== null,
				onClose: () => setReplaceAction(null),
				title: "Replace Uploaded Document?",
				message: `Replacing "${value?.fileName || "existing document"}" will overwrite your current attachment for this registration. Do you want to continue?`,
				confirmLabel: "Yes, Replace File",
				cancelLabel: "Cancel",
				variant: "primary",
				onConfirm: () => {
					const action = replaceAction;
					setReplaceAction(null);
					if (action === "DEVICE") fileInputRef.current?.click();
					else if (action === "DRIVE") handlePickFromDrive();
				}
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: previewOpen,
				onClose: () => setPreviewOpen(false),
				title: value?.fileName || "Document Preview",
				maxWidthClass: "max-w-4xl",
				zIndexClass: "z-[120]",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-3",
					children: [previewUrl && !previewLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex justify-end gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
							href: previewUrl,
							target: "_blank",
							rel: "noopener noreferrer",
							className: "min-h-[32px] inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Open in New Tab" })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: handleDownload,
							className: "min-h-[32px] inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-lg bg-[#0F172A] text-white hover:bg-slate-800",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Download" })]
						})]
					}), previewLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "py-12 flex items-center justify-center gap-2 text-xs text-slate-500",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-4 h-4 animate-spin text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Loading encrypted preview..." })]
					}) : isImage && previewUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "bg-slate-900 rounded-xl p-2 flex items-center justify-center max-h-[68vh] overflow-auto",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
							src: previewUrl,
							alt: value?.fileName || "Document preview",
							className: "max-w-full max-h-[62vh] object-contain rounded"
						})
					}) : isPdf && previewUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("iframe", {
						src: previewUrl,
						title: value?.fileName || "PDF preview",
						className: "w-full h-[65vh] rounded-xl border border-slate-200"
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-8 text-center bg-slate-50 rounded-xl border border-slate-200 space-y-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, { className: "w-10 h-10 text-slate-400 mx-auto" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm font-semibold text-slate-800",
								children: value?.fileName
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500",
								children: "Inline browser preview is unavailable for this document type. Use Download to open it locally."
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: handleDownload,
								className: "min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0F172A] text-white text-xs font-semibold rounded-lg",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Download File" })]
							})
						]
					})]
				})
			})
		]
	});
}
// src/components/tournaments/ApplyTournamentModal.tsx
function getApplySteps(isHi) {
	return isHi ? [
		{
			id: 0,
			title: "मूल विवरण और खेल",
			subtitle: "नाम, खेल, सीज़न और लोगो"
		},
		{
			id: 1,
			title: "प्रारूप और मैदान",
			subtitle: "ब्रैकेट प्रारूप, तिथियां और मैदान"
		},
		{
			id: 2,
			title: "टीम और शुल्क",
			subtitle: "पंजीकरण नियम और टीम शुल्क"
		},
		{
			id: 3,
			title: "पुरस्कार, नियम और KYC",
			subtitle: "पुरस्कार, नियम और सत्यापन"
		}
	] : [
		{
			id: 0,
			title: "Basics & Sport",
			subtitle: "Name, sport, season & logo"
		},
		{
			id: 1,
			title: "Format & Venue",
			subtitle: "Bracket format, dates & ground"
		},
		{
			id: 2,
			title: "Teams & Fees",
			subtitle: "Registration rules & team fees"
		},
		{
			id: 3,
			title: "Prizes, Rules & KYC",
			subtitle: "Awards, rules & verification"
		}
	];
}
function ApplyTournamentModal({ open, onClose, initialApplication = null, mode, draftUserId = "anon", defaultApplicantName = "", defaultApplicantPhone = "", onSuccess, onPlayerIdRequired }) {
	const { language } = useLanguage();
	const isHi = language === "hi";
	const applySteps = getApplySteps(isHi);
	const effectiveMode = mode || (initialApplication ? "edit" : "create");
	const isPostApprovalEdit = effectiveMode === "post_approval_edit";
	const [step, setStep] = (0, import_react.useState)(0);
	const [config, setConfig] = (0, import_react.useState)(null);
	const [venues, setVenues] = (0, import_react.useState)([]);
	const [loadingConfig, setLoadingConfig] = (0, import_react.useState)(false);
	const [name, setName] = (0, import_react.useState)("");
	const [sportType, setSportType] = (0, import_react.useState)("Cricket");
	const [season, setSeason] = (0, import_react.useState)("");
	const [organizerName, setOrganizerName] = (0, import_react.useState)("");
	const [logoUrl, setLogoUrl] = (0, import_react.useState)("");
	const [galleryImages, setGalleryImages] = (0, import_react.useState)([]);
	const [description, setDescription] = (0, import_react.useState)("");
	const [format, setFormat] = (0, import_react.useState)("KNOCKOUT");
	const [groupCount, setGroupCount] = (0, import_react.useState)("2");
	const [startDate, setStartDate] = (0, import_react.useState)("");
	const [endDate, setEndDate] = (0, import_react.useState)("");
	const [venueId, setVenueId] = (0, import_react.useState)("");
	const [location, setLocation] = (0, import_react.useState)("");
	const [googleMapsUrl, setGoogleMapsUrl] = (0, import_react.useState)("");
	const [latitude, setLatitude] = (0, import_react.useState)(null);
	const [longitude, setLongitude] = (0, import_react.useState)(null);
	const [registrationOpen, setRegistrationOpen] = (0, import_react.useState)(true);
	const [requireRosterApproval, setRequireRosterApproval] = (0, import_react.useState)(true);
	const [paymentMode, setPaymentMode] = (0, import_react.useState)("NONE");
	const [registrationFee, setRegistrationFee] = (0, import_react.useState)("0");
	const [securityDepositAmount, setSecurityDepositAmount] = (0, import_react.useState)("0");
	const [refundPolicy, setRefundPolicy] = (0, import_react.useState)("");
	const [paymentInstructions, setPaymentInstructions] = (0, import_react.useState)("");
	const [prizeMoney, setPrizeMoney] = (0, import_react.useState)("");
	const [firstPrizeAmount, setFirstPrizeAmount] = (0, import_react.useState)("");
	const [firstPrizeLabel, setFirstPrizeLabel] = (0, import_react.useState)("");
	const [secondPrizeAmount, setSecondPrizeAmount] = (0, import_react.useState)("");
	const [secondPrizeLabel, setSecondPrizeLabel] = (0, import_react.useState)("");
	const [thirdPrizeAmount, setThirdPrizeAmount] = (0, import_react.useState)("");
	const [thirdPrizeLabel, setThirdPrizeLabel] = (0, import_react.useState)("");
	const [customAwardFields, setCustomAwardFields] = (0, import_react.useState)([]);
	const [rules, setRules] = (0, import_react.useState)("");
	const [qualificationRules, setQualificationRules] = (0, import_react.useState)("");
	const [applicantPhone, setApplicantPhone] = (0, import_react.useState)("");
	const [aadhaarMode, setAadhaarMode] = (0, import_react.useState)("UPLOAD");
	const [aadhaarDocMeta, setAadhaarDocMeta] = (0, import_react.useState)(null);
	const [aadhaarDocFileId, setAadhaarDocFileId] = (0, import_react.useState)("");
	const [aadhaarDriveLink, setAadhaarDriveLink] = (0, import_react.useState)("");
	const [feeProofMode, setFeeProofMode] = (0, import_react.useState)("UPLOAD");
	const [feeProofMeta, setFeeProofMeta] = (0, import_react.useState)(null);
	const [feeProofFileId, setFeeProofFileId] = (0, import_react.useState)("");
	const [feeProofLink, setFeeProofLink] = (0, import_react.useState)("");
	const [feePaymentRef, setFeePaymentRef] = (0, import_react.useState)("");
	const [submitting, setSubmitting] = (0, import_react.useState)(false);
	const [error, setError] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		if (!open) return;
		setStep(0);
		setError(null);
		setLoadingConfig(true);
		Promise.all([platformOpsService.getTournamentCreationConfig().catch(() => null), platformOpsService.listVenues().catch(() => [])]).then(([cfg, vList]) => {
			setConfig(cfg);
			setVenues(vList || []);
		}).finally(() => setLoadingConfig(false));
		if (initialApplication) {
			setName(initialApplication.name || "");
			setSportType(initialApplication.sportType || "Cricket");
			setSeason(initialApplication.season || "");
			setOrganizerName(initialApplication.organizerName || defaultApplicantName || "");
			setLogoUrl(initialApplication.logoUrl || "");
			setGalleryImages(Array.isArray(initialApplication.galleryImages) ? initialApplication.galleryImages.slice(0, 3) : []);
			setDescription(initialApplication.description || "");
			setFormat(initialApplication.format || "KNOCKOUT");
			setGroupCount(String(initialApplication.groupCount || 2));
			setStartDate(initialApplication.startDate ? initialApplication.startDate.slice(0, 10) : "");
			setEndDate(initialApplication.endDate ? initialApplication.endDate.slice(0, 10) : "");
			setVenueId(typeof initialApplication.venueId === "object" && initialApplication.venueId ? initialApplication.venueId.id || initialApplication.venueId._id || "" : initialApplication.venueId || "");
			setLocation(initialApplication.location || "");
			setGoogleMapsUrl(initialApplication.googleMapsUrl || "");
			setLatitude(typeof initialApplication.latitude === "number" ? initialApplication.latitude : null);
			setLongitude(typeof initialApplication.longitude === "number" ? initialApplication.longitude : null);
			setRegistrationOpen(initialApplication.registrationOpen !== false);
			setRequireRosterApproval(initialApplication.requireRosterApproval !== false);
			const derivedMode = initialApplication.paymentMode || ((initialApplication.securityDepositAmount || 0) > 0 ? "SECURITY_DEPOSIT" : (initialApplication.registrationFee || 0) > 0 ? "ENTRY_FEE" : "NONE");
			setPaymentMode(derivedMode);
			setRegistrationFee(String(initialApplication.registrationFee ?? 0));
			setSecurityDepositAmount(String(initialApplication.securityDepositAmount ?? 0));
			setRefundPolicy(initialApplication.refundPolicy || "");
			setPaymentInstructions(initialApplication.paymentInstructions || "");
			setPrizeMoney(initialApplication.prizeMoney || "");
			setFirstPrizeAmount(initialApplication.prizes?.first?.amount || "");
			setFirstPrizeLabel(initialApplication.prizes?.first?.label || "");
			setSecondPrizeAmount(initialApplication.prizes?.second?.amount || "");
			setSecondPrizeLabel(initialApplication.prizes?.second?.label || "");
			setThirdPrizeAmount(initialApplication.prizes?.third?.amount || "");
			setThirdPrizeLabel(initialApplication.prizes?.third?.label || "");
			setCustomAwardFields(Array.isArray(initialApplication.customAwardFields) ? initialApplication.customAwardFields.map((f) => ({ ...f })) : []);
			setRules(initialApplication.rules || "");
			setQualificationRules(initialApplication.qualificationRules || "");
			setApplicantPhone(initialApplication.applicantPhone || defaultApplicantPhone || "");
			const hasDriveLink = Boolean(initialApplication.aadhaarDriveLink) && !initialApplication.aadhaarDocFileId;
			setAadhaarMode(hasDriveLink || initialApplication.aadhaarInputMode === "LINK" ? "LINK" : "UPLOAD");
			setAadhaarDocMeta(initialApplication.aadhaarDocMeta || null);
			setAadhaarDocFileId(initialApplication.aadhaarDocFileId || initialApplication.aadhaarDocMeta?.fileId || "");
			setAadhaarDriveLink(initialApplication.aadhaarDriveLink || "");
			const hasFeeLink = Boolean(initialApplication.creationFeeProofLink) && !initialApplication.creationFeeProofFileId;
			setFeeProofMode(hasFeeLink ? "LINK" : "UPLOAD");
			setFeeProofMeta(initialApplication.creationFeeProofMeta || null);
			setFeeProofFileId(initialApplication.creationFeeProofFileId || initialApplication.creationFeeProofMeta?.fileId || "");
			setFeeProofLink(initialApplication.creationFeeProofLink || "");
			setFeePaymentRef(initialApplication.creationFeePaymentRef || "");
		} else {
			setName("");
			setSportType("Cricket");
			setSeason("");
			setOrganizerName(defaultApplicantName || "");
			setLogoUrl("");
			setGalleryImages([]);
			setDescription("");
			setFormat("KNOCKOUT");
			setGroupCount("2");
			setStartDate("");
			setEndDate("");
			setVenueId("");
			setLocation("");
			setGoogleMapsUrl("");
			setLatitude(null);
			setLongitude(null);
			setRegistrationOpen(true);
			setRequireRosterApproval(true);
			setPaymentMode("NONE");
			setRegistrationFee("0");
			setSecurityDepositAmount("0");
			setRefundPolicy("");
			setPaymentInstructions("");
			setPrizeMoney("");
			setFirstPrizeAmount("");
			setFirstPrizeLabel("");
			setSecondPrizeAmount("");
			setSecondPrizeLabel("");
			setThirdPrizeAmount("");
			setThirdPrizeLabel("");
			setCustomAwardFields([]);
			setRules("");
			setQualificationRules("");
			setApplicantPhone(defaultApplicantPhone || "");
			setAadhaarMode("UPLOAD");
			setAadhaarDocMeta(null);
			setAadhaarDocFileId("");
			setAadhaarDriveLink("");
			setFeeProofMode("UPLOAD");
			setFeeProofMeta(null);
			setFeeProofFileId("");
			setFeeProofLink("");
			setFeePaymentRef("");
		}
	}, [
		open,
		initialApplication,
		defaultApplicantName,
		defaultApplicantPhone
	]);
	const draftSnapshot = {
		name,
		sportType,
		season,
		organizerName,
		logoUrl,
		galleryImages,
		description,
		format,
		groupCount,
		startDate,
		endDate,
		venueId,
		location,
		googleMapsUrl,
		latitude,
		longitude,
		registrationOpen,
		requireRosterApproval,
		paymentMode,
		registrationFee,
		securityDepositAmount,
		refundPolicy,
		paymentInstructions,
		prizeMoney,
		firstPrizeAmount,
		firstPrizeLabel,
		secondPrizeAmount,
		secondPrizeLabel,
		thirdPrizeAmount,
		thirdPrizeLabel,
		customAwardFields,
		rules,
		qualificationRules,
		applicantPhone
	};
	const { hasRestoredDraft, clearDraft, dismissRestoredNotice } = useFormDraft({
		storageKey: open && !initialApplication && effectiveMode === "create" ? `maidanlive:draft:tournament:${draftUserId || "anon"}` : null,
		value: draftSnapshot,
		enabled: open && !initialApplication && effectiveMode === "create",
		onRestore: (d) => {
			if (!d) return;
			if (d.name) setName(d.name);
			if (d.sportType) setSportType(d.sportType);
			if (d.season) setSeason(d.season);
			if (d.organizerName) setOrganizerName(d.organizerName);
			if (d.logoUrl) setLogoUrl(d.logoUrl);
			if (Array.isArray(d.galleryImages)) setGalleryImages(d.galleryImages.slice(0, 3));
			if (d.description) setDescription(d.description);
			if (d.format) setFormat(d.format);
			if (d.groupCount) setGroupCount(d.groupCount);
			if (d.startDate) setStartDate(d.startDate);
			if (d.endDate) setEndDate(d.endDate);
			if (d.venueId) setVenueId(d.venueId);
			if (d.location) setLocation(d.location);
			if (d.googleMapsUrl) setGoogleMapsUrl(d.googleMapsUrl);
			if (typeof d.latitude === "number") setLatitude(d.latitude);
			if (typeof d.longitude === "number") setLongitude(d.longitude);
			if (typeof d.registrationOpen === "boolean") setRegistrationOpen(d.registrationOpen);
			if (typeof d.requireRosterApproval === "boolean") setRequireRosterApproval(d.requireRosterApproval);
			if (d.paymentMode) setPaymentMode(d.paymentMode);
			if (d.registrationFee) setRegistrationFee(d.registrationFee);
			if (d.securityDepositAmount) setSecurityDepositAmount(d.securityDepositAmount);
			if (d.refundPolicy) setRefundPolicy(d.refundPolicy);
			if (d.paymentInstructions) setPaymentInstructions(d.paymentInstructions);
			if (d.prizeMoney) setPrizeMoney(d.prizeMoney);
			if (d.firstPrizeAmount) setFirstPrizeAmount(d.firstPrizeAmount);
			if (d.firstPrizeLabel) setFirstPrizeLabel(d.firstPrizeLabel);
			if (d.secondPrizeAmount) setSecondPrizeAmount(d.secondPrizeAmount);
			if (d.secondPrizeLabel) setSecondPrizeLabel(d.secondPrizeLabel);
			if (d.thirdPrizeAmount) setThirdPrizeAmount(d.thirdPrizeAmount);
			if (d.thirdPrizeLabel) setThirdPrizeLabel(d.thirdPrizeLabel);
			if (Array.isArray(d.customAwardFields)) setCustomAwardFields(d.customAwardFields);
			if (d.rules) setRules(d.rules);
			if (d.qualificationRules) setQualificationRules(d.qualificationRules);
			if (d.applicantPhone) setApplicantPhone(d.applicantPhone);
		}
	});
	const activeFeeEnabled = initialApplication ? (initialApplication.creationFeeAmount || 0) > 0 : Boolean(config?.feeEnabled && (config?.feeAmount || 0) > 0);
	const activeFeeAmount = initialApplication ? Number(initialApplication.creationFeeAmount || 0) : Number(config?.feeAmount || 0);
	const activeFeeCurrency = initialApplication?.creationFeeCurrency || config?.currency || "INR";
	const autoStatusPreview = computeDateDrivenTournamentStatus(startDate || null, endDate || null);
	function validateStep(targetStep) {
		setError(null);
		if (targetStep === 0) {
			if (name.trim().length < 3) {
				setError(isHi ? "टूर्नामेंट का नाम कम से कम 3 अक्षरों का होना चाहिए।" : "Tournament name must be at least 3 characters.");
				return false;
			}
			if (logoUrl.trim() && !safeExternalUrl(logoUrl)) {
				setError(isHi ? "लोगो URL https:// या http:// से शुरू होना चाहिए।" : "Logo URL must start with https:// or http://.");
				return false;
			}
		}
		if (targetStep === 1) {
			if (!location.trim()) {
				setError(isHi ? "मैदान / शहर का स्थान आवश्यक है।" : "Ground / city location is required.");
				return false;
			}
			if (googleMapsUrl.trim() && !safeExternalUrl(googleMapsUrl)) {
				setError(isHi ? "Google Maps लिंक https:// या http:// से शुरू होना चाहिए।" : "Google Maps link must start with https:// or http://.");
				return false;
			}
			if (startDate && endDate && endDate < startDate) {
				setError(isHi ? "समाप्ति तिथि प्रारंभ तिथि से पहले नहीं हो सकती।" : "End date cannot be earlier than start date.");
				return false;
			}
		}
		if (targetStep === 2) {
			const entryAmt = Math.max(0, Number(registrationFee) || 0);
			const depositAmt = Math.max(0, Number(securityDepositAmount) || 0);
			if (paymentMode === "ENTRY_FEE" && entryAmt <= 0) {
				setError(isHi ? "0 से अधिक प्रवेश शुल्क दर्ज करें या निःशुल्क प्रवेश चुनें।" : "Enter an Entry Fee amount greater than 0, or choose Free Entry.");
				return false;
			}
			if (paymentMode === "SECURITY_DEPOSIT" && depositAmt <= 0) {
				setError(isHi ? "0 से अधिक वापसी योग्य सुरक्षा जमा राशि दर्ज करें या निःशुल्क प्रवेश चुनें।" : "Enter a Refundable Security Deposit greater than 0, or choose Free Entry.");
				return false;
			}
		}
		return true;
	}
	function handleNext() {
		if (!validateStep(step)) return;
		if (step < 3) setStep((prev) => prev + 1);
	}
	function handleStepTabClick(nextStep) {
		if (nextStep > step && !initialApplication) {
			for (let s = step; s < nextStep; s += 1) if (!validateStep(s)) return;
		}
		setError(null);
		setStep(nextStep);
	}
	function buildPrizesPayload() {
		const out = {};
		if (firstPrizeAmount.trim() || firstPrizeLabel.trim()) out.first = {
			amount: firstPrizeAmount.trim(),
			label: firstPrizeLabel.trim()
		};
		if (secondPrizeAmount.trim() || secondPrizeLabel.trim()) out.second = {
			amount: secondPrizeAmount.trim(),
			label: secondPrizeLabel.trim()
		};
		if (thirdPrizeAmount.trim() || thirdPrizeLabel.trim()) out.third = {
			amount: thirdPrizeAmount.trim(),
			label: thirdPrizeLabel.trim()
		};
		return out;
	}
	async function handleSubmit(e) {
		e.preventDefault();
		if (!validateStep(0) || !validateStep(1) || !validateStep(2)) return;
		setError(null);
		const phoneDigits = applicantPhone.replace(/\D/g, "");
		if (!isPostApprovalEdit && (!applicantPhone.trim() || phoneDigits.length < 7)) {
			setError(isHi ? "मान्य फ़ोन नंबर अनिवार्य है।" : "A valid phone number is mandatory.");
			return;
		}
		const cleanAadhaarLink = aadhaarDriveLink.trim();
		if (!isPostApprovalEdit) {
			if (aadhaarMode === "UPLOAD" && !aadhaarDocFileId) {
				setError(isHi ? "कृपया अपना आधार कार्ड दस्तावेज़ अपलोड करें या Google Drive लिंक चुनें।" : "Please upload your Aadhaar Card document or switch to Google Drive Link.");
				return;
			}
			if (aadhaarMode === "LINK") {
				if (!cleanAadhaarLink || !safeExternalUrl(cleanAadhaarLink)) {
					setError(isHi ? "कृपया आधार कार्ड के लिए मान्य https:// या http:// Google Drive लिंक दें।" : "Please provide a valid https:// or http:// Google Drive link for your Aadhaar Card.");
					return;
				}
			}
		}
		const cleanFeeLink = feeProofLink.trim();
		if (!isPostApprovalEdit && activeFeeEnabled) {
			if (cleanFeeLink && !safeExternalUrl(cleanFeeLink)) {
				setError(isHi ? "भुगतान प्रमाण लिंक https:// या http:// से शुरू होना चाहिए।" : "Payment proof link must start with https:// or http://.");
				return;
			}
			if (!feeProofFileId && !cleanFeeLink && !feePaymentRef.trim()) {
				setError(isHi ? `${activeFeeCurrency} ${activeFeeAmount} सत्यापन शुल्क के लिए भुगतान प्रमाण अपलोड करें, लिंक पेस्ट करें, या ट्रांज़ैक्शन संदर्भ दर्ज करें।` : `Please upload payment proof, paste a proof link, or enter a transaction reference for the ${activeFeeCurrency} ${activeFeeAmount} verification fee.`);
				return;
			}
		}
		const entryAmt = Math.max(0, Number(registrationFee) || 0);
		const depositAmt = Math.max(0, Number(securityDepositAmount) || 0);
		const payload = {
			name: name.trim(),
			sportType,
			season: season.trim(),
			organizerName: organizerName.trim(),
			logoUrl: logoUrl.trim(),
			galleryImages: galleryImages.slice(0, 3),
			description: description.trim(),
			format,
			groupCount: Math.max(1, Math.min(8, Number(groupCount) || 2)),
			startDate: startDate || null,
			endDate: endDate || null,
			venueId: venueId || null,
			location: location.trim(),
			googleMapsUrl: googleMapsUrl.trim(),
			...typeof latitude === "number" && typeof longitude === "number" ? {
				latitude,
				longitude
			} : {
				latitude: null,
				longitude: null
			},
			registrationOpen,
			requireRosterApproval,
			paymentMode,
			registrationFee: paymentMode === "ENTRY_FEE" ? entryAmt : 0,
			securityDepositAmount: paymentMode === "SECURITY_DEPOSIT" ? depositAmt : 0,
			refundPolicy: paymentMode === "SECURITY_DEPOSIT" ? refundPolicy.trim() : "",
			paymentInstructions: paymentMode !== "NONE" ? paymentInstructions.trim() : "",
			prizeMoney: prizeMoney.trim(),
			prizes: buildPrizesPayload(),
			customAwardFields: customAwardFields.filter((f) => f.label.trim()).map((f, idx) => ({
				id: f.id || `custom-${Date.now()}-${idx}`,
				label: f.label.trim(),
				value: f.value.trim()
			})),
			rules: rules.trim(),
			qualificationRules: qualificationRules.trim()
		};
		if (!isPostApprovalEdit) {
			payload.applicantPhone = applicantPhone.trim();
			payload.aadhaarDocFileId = aadhaarMode === "UPLOAD" ? aadhaarDocFileId : null;
			payload.aadhaarDriveLink = aadhaarMode === "LINK" ? cleanAadhaarLink : "";
			if (activeFeeEnabled) {
				payload.creationFeeProofFileId = feeProofMode === "UPLOAD" ? feeProofFileId || null : null;
				payload.creationFeeProofLink = feeProofMode === "LINK" ? cleanFeeLink : "";
				payload.creationFeePaymentRef = feePaymentRef.trim();
			}
		}
		try {
			setSubmitting(true);
			const res = isPostApprovalEdit && initialApplication ? await platformOpsService.submitPostApprovalTournamentEdit(initialApplication.id, payload) : initialApplication ? await platformOpsService.updateMyTournamentApplication(initialApplication.id, payload) : await platformOpsService.applyForTournament(payload);
			if (!initialApplication && effectiveMode === "create") clearDraft();
			onSuccess(res.tournament, res.message);
			onClose();
		} catch (err) {
			if (isPlayerIdRequiredApiError(err) && onPlayerIdRequired) {
				onClose();
				onPlayerIdRequired();
				return;
			}
			setError(extractApiError(err, isHi ? "टूर्नामेंट अनुरोध सबमिट करने में असमर्थ।" : "Unable to submit tournament request."));
		} finally {
			setSubmitting(false);
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
		open,
		onClose,
		title: isPostApprovalEdit && initialApplication ? isHi ? `1-बार स्वीकृति-पूर्व संपादन · ${initialApplication.name}` : `1-Time Post-Approval Edit · ${initialApplication.name}` : initialApplication ? isHi ? `टूर्नामेंट आवेदन संपादित करें · ${initialApplication.name}` : `Edit Tournament Application · ${initialApplication.name}` : isHi ? "टूर्नामेंट बनाएं / आवेदन करें" : "Create / Apply for a Tournament",
		subtitle: isHi ? `चरण ${step + 1} / 4 · ${applySteps[step].subtitle}` : `Step ${step + 1} of 4 · ${applySteps[step].subtitle}`,
		maxWidthClass: "max-w-3xl",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
			onSubmit: handleSubmit,
			className: "space-y-5",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
					type: "error",
					message: error,
					onDismiss: () => setError(null)
				}),
				hasRestoredDraft && effectiveMode === "create" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "p-3 rounded-xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-950",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-semibold",
						children: isHi ? "सहेजा गया टूर्नामेंट ड्राफ़्ट स्वतः पुनर्स्थापित हो गया।" : "Saved tournament draft restored automatically."
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: dismissRestoredNotice,
							className: "px-2 py-1 rounded bg-white border border-amber-300 text-amber-900 font-semibold hover:bg-amber-100",
							children: isHi ? "रखें" : "Keep"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => {
								clearDraft();
								setName("");
								setSeason("");
								setDescription("");
								setStartDate("");
								setEndDate("");
								setLocation("");
								setGoogleMapsUrl("");
								setLatitude(null);
								setLongitude(null);
							},
							className: "px-2 py-1 rounded bg-red-50 border border-red-200 text-red-700 font-semibold hover:bg-red-100",
							children: isHi ? "ड्राफ़्ट हटाएं" : "Discard Draft"
						})]
					})]
				}),
				isPostApprovalEdit && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "p-3 rounded-xl bg-sky-50 border border-sky-200 text-xs text-sky-950",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-bold",
						children: isHi ? "1-बार मैच-पूर्व संपादन · एडमिन स्वीकृति आवश्यक" : "1-Time Pre-Start Edit · Requires Admin Approval"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-0.5",
						children: isHi ? "मैच शुरू होने से पहले आप किसी भी टूर्नामेंट विवरण को एक बार संपादित कर सकते हैं। एडमिन स्वीकृति मिलने तक आपकी वर्तमान लाइव सूची सक्रिय रहेगी।" : "You can edit any tournament field once before matches begin. Your current live listing stays active until an Admin approves these changes."
					})]
				}),
				(initialApplication?.rejectionReason || initialApplication?.reviewNotes) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: `p-3 rounded-lg border text-xs ${initialApplication.approvalStatus === "REJECTED" ? "bg-red-50 border-red-200 text-red-800" : "bg-blue-50 border-blue-200 text-blue-900"}`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-bold",
						children: isHi ? "एडमिन समीक्षा नोट:" : "Admin Review Note:"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-0.5",
						children: initialApplication.rejectionReason || initialApplication.reviewNotes
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-2 sm:grid-cols-4 gap-2",
					children: applySteps.map((s) => {
						const isActive = step === s.id;
						const isCompleted = step > s.id;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							"aria-pressed": isActive,
							onClick: () => handleStepTabClick(s.id),
							className: `text-left px-3 py-2 rounded-xl border transition-colors flex items-center gap-2 ${isActive ? "bg-[#EA580C] text-white border-[#EA580C]" : isCompleted ? "bg-emerald-50 text-emerald-900 border-emerald-200 hover:bg-emerald-100" : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: `w-5 h-5 rounded-full text-[11px] font-mono font-bold flex items-center justify-center shrink-0 ${isActive ? "bg-[#EA580C] text-white" : isCompleted ? "bg-emerald-600 text-white" : "bg-slate-200 text-slate-700"}`,
								children: isCompleted ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-3 h-3" }) : s.id + 1
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs font-semibold truncate",
								children: s.title
							})]
						}, s.id);
					})
				}),
				step === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-1 sm:grid-cols-2 gap-3.5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "sm:col-span-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-semibold text-slate-700 mb-1",
								children: isHi ? "टूर्नामेंट का नाम *" : "Tournament Name *"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								required: true,
								minLength: 3,
								value: name,
								onChange: (e) => setName(e.target.value),
								placeholder: isHi ? "उदा. जिला मानसून क्रिकेट कप 2026" : "e.g. District Monsoon Cricket Cup 2026",
								className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: isHi ? "खेल *" : "Sport *"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
							value: sportType,
							onChange: (e) => setSportType(e.target.value),
							className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white",
							children: SPORT_OPTIONS.map((sp) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: sp,
								children: sp
							}, sp))
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: isHi ? "सीज़न / संस्करण (वैकल्पिक)" : "Season / Edition (Optional)"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							value: season,
							onChange: (e) => setSeason(e.target.value),
							placeholder: isHi ? "उदा. सीज़न 2026" : "e.g. Season 2026",
							className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: isHi ? "आयोजक / समिति का नाम" : "Organizer / Committee Name"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							value: organizerName,
							onChange: (e) => setOrganizerName(e.target.value),
							placeholder: isHi ? "क्लब या संघ का नाम" : "Club or association name",
							className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: isHi ? "टूर्नामेंट लोगो URL (वैकल्पिक)" : "Tournament Logo URL (Optional)"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "url",
							value: logoUrl,
							onChange: (e) => setLogoUrl(e.target.value),
							placeholder: "https://...",
							className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "sm:col-span-2",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TournamentGalleryUploadField, {
								images: galleryImages,
								onChange: setGalleryImages,
								portal: "customer",
								maxCount: 3
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "sm:col-span-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-semibold text-slate-700 mb-1",
								children: isHi ? "टूर्नामेंट विवरण (वैकल्पिक)" : "Tournament Overview / Description (Optional)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
								rows: 3,
								value: description,
								onChange: (e) => setDescription(e.target.value),
								placeholder: isHi ? "ओवर, आयु वर्ग, टीम संख्या या प्रतियोगिता की मुख्य विशेषताएं..." : "Overs, age group, squad size, or key highlights of the competition...",
								className: "w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
							})]
						})
					]
				}),
				step === 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 sm:grid-cols-2 gap-3.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-semibold text-slate-700 mb-1",
								children: isHi ? "प्रारूप *" : "Format *"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: format,
								onChange: (e) => setFormat(e.target.value),
								className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "KNOCKOUT",
										children: isHi ? "नॉकआउट ब्रैकेट" : "Knockout Bracket"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "LEAGUE",
										children: isHi ? "लीग / राउंड रॉबिन" : "League / Round Robin"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "GROUP_STAGE",
										children: isHi ? "ग्रुप स्टेज" : "Group Stage"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "GROUP_KNOCKOUT",
										children: isHi ? "ग्रुप स्टेज + नॉकआउट" : "Group Stage + Knockout"
									})
								]
							})] }),
							(format === "GROUP_STAGE" || format === "GROUP_KNOCKOUT") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-semibold text-slate-700 mb-1",
								children: isHi ? "ग्रुप संख्या" : "Group Count"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "number",
								min: 1,
								max: 8,
								value: groupCount,
								onChange: (e) => setGroupCount(e.target.value),
								placeholder: isHi ? "उदा. 2" : "e.g., 2",
								className: "w-full min-h-[42px] px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg bg-white"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-semibold text-slate-700 mb-1",
								children: isHi ? "प्रारंभ तिथि (वैकल्पिक)" : "Start Date (Optional)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "date",
								value: startDate,
								onChange: (e) => setStartDate(e.target.value),
								className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-semibold text-slate-700 mb-1",
								children: isHi ? "समाप्ति तिथि (वैकल्पिक)" : "End Date (Optional)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "date",
								value: endDate,
								onChange: (e) => setEndDate(e.target.value),
								className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
							})] }),
							venues.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-semibold text-slate-700 mb-1",
								children: isHi ? "सहेजा गया मैदान (वैकल्पिक)" : "Saved Ground / Venue (Optional)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: venueId,
								onChange: (e) => {
									const vid = e.target.value;
									setVenueId(vid);
									const found = venues.find((v) => v.id === vid);
									if (found && !location.trim()) setLocation([found.name, found.city].filter(Boolean).join(", "));
								},
								className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "",
									children: isHi ? "स्थान मैन्युअल रूप से दर्ज करें" : "Enter location manually"
								}), venues.map((v) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
									value: v.id,
									children: [
										v.name,
										" ",
										v.city ? `(${v.city})` : ""
									]
								}, v.id))]
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: venues.length > 0 ? "" : "sm:col-span-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-semibold text-slate-700 mb-1",
									children: isHi ? "मैदान / शहर का स्थान *" : "Ground / City Location *"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									required: true,
									value: location,
									onChange: (e) => setLocation(e.target.value),
									placeholder: isHi ? "उदा. सेक्टर 12 स्टेडियम, जयपुर" : "e.g. Sector 12 Stadium, Jaipur",
									className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "sm:col-span-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-semibold text-slate-700 mb-1",
									children: isHi ? "Google Maps लिंक (वैकल्पिक)" : "Google Maps Link (Optional)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "url",
									value: googleMapsUrl,
									onChange: (e) => setGoogleMapsUrl(e.target.value),
									placeholder: "https://maps.google.com/?q=...",
									className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "sm:col-span-2",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPinPicker, {
									latitude,
									longitude,
									locationLabel: location,
									onChange: (pin) => {
										setLatitude(pin.latitude);
										setLongitude(pin.longitude);
										if (!location.trim() && pin.addressLabel) setLocation(pin.addressLabel);
										if (!googleMapsUrl.trim() && pin.googleMapsUrl) setGoogleMapsUrl(pin.googleMapsUrl);
									},
									onClear: () => {
										setLatitude(null);
										setLongitude(null);
									}
								})
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-2.5 text-xs text-slate-700",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarClock, { className: "w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "font-semibold text-slate-900",
							children: [isHi ? "स्वचालित तिथि-आधारित स्थिति: " : "Automatic Date-Driven Lifecycle Status: ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[#EA580C] font-bold",
								children: autoStatusPreview || (isHi ? "UPCOMING (तिथियां सेट होने तक डिफ़ॉल्ट)" : "UPCOMING (Default until dates set)")
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[11px] text-slate-500 mt-0.5",
							children: isHi ? "आपकी तिथियों के अनुसार टूर्नामेंट की स्थिति आगामी, जारी और समाप्त के बीच स्वतः अपडेट होती है। बनने के बाद आप या एडमिन कारण देकर स्थिति मैन्युअल रूप से भी बदल सकते हैं।" : "Tournament status updates automatically between Upcoming, Ongoing, and Completed based on your dates. Once created, you or an Admin can also manually override status with a reason."
						})] })]
					})]
				}),
				step === 2 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "text-xs font-bold text-slate-800",
									children: isHi ? "टीम प्रवेश भुगतान आवश्यकता" : "Team Entry Payment Requirement"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[11px] text-slate-500",
									children: isHi ? "निःशुल्क, प्रवेश शुल्क, या वापसी योग्य सुरक्षा जमा" : "Free, Entry Fee, or Refundable Security Deposit"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-1 sm:grid-cols-3 gap-2",
								children: [
									{
										id: "NONE",
										label: isHi ? "कोई शुल्क नहीं (निःशुल्क)" : "No Payment (Free)"
									},
									{
										id: "ENTRY_FEE",
										label: isHi ? "प्रवेश शुल्क" : "Entry Fee"
									},
									{
										id: "SECURITY_DEPOSIT",
										label: isHi ? "वापसी योग्य जमा" : "Refundable Deposit"
									}
								].map((opt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									"aria-pressed": paymentMode === opt.id,
									onClick: () => setPaymentMode(opt.id),
									className: `min-h-[38px] px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${paymentMode === opt.id ? "bg-[#EA580C] text-white border-[#EA580C]" : "bg-white text-slate-700 border-slate-300 hover:bg-slate-100"}`,
									children: opt.label
								}, opt.id))
							}),
							paymentMode === "ENTRY_FEE" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-semibold text-slate-700 mb-1",
									children: isHi ? "प्रवेश पंजीकरण शुल्क (₹) *" : "Entry Registration Fee (₹) *"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									min: 1,
									value: registrationFee,
									onChange: (e) => setRegistrationFee(e.target.value),
									placeholder: isHi ? "उदा. 1500" : "e.g., 1500",
									className: "w-full min-h-[38px] px-3 py-1.5 text-sm font-mono border border-slate-300 rounded-lg bg-white"
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-semibold text-slate-700 mb-1",
									children: isHi ? "भुगतान / UPI निर्देश" : "Payment / UPI Instructions"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: paymentInstructions,
									onChange: (e) => setPaymentInstructions(e.target.value),
									placeholder: isHi ? "उदा. UPI ID: club@upi — स्क्रीनशॉट अपलोड करें" : "e.g. UPI ID: club@upi — upload screenshot",
									className: "w-full min-h-[38px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white"
								})] })]
							}),
							paymentMode === "SECURITY_DEPOSIT" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-semibold text-slate-700 mb-1",
										children: isHi ? "वापसी योग्य सुरक्षा जमा (₹) *" : "Refundable Security Deposit (₹) *"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "number",
										min: 1,
										value: securityDepositAmount,
										onChange: (e) => setSecurityDepositAmount(e.target.value),
										placeholder: isHi ? "उदा. 2000" : "e.g., 2000",
										className: "w-full min-h-[38px] px-3 py-1.5 text-sm font-mono border border-slate-300 rounded-lg bg-white"
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-semibold text-slate-700 mb-1",
										children: isHi ? "भुगतान / UPI निर्देश" : "Payment / UPI Instructions"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										value: paymentInstructions,
										onChange: (e) => setPaymentInstructions(e.target.value),
										placeholder: isHi ? "उदा. UPI ID: club@upi — रसीद अपलोड करें" : "e.g. UPI ID: club@upi — upload receipt",
										className: "w-full min-h-[38px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white"
									})] })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-semibold text-slate-700 mb-1",
									children: isHi ? "वापसी योग्य जमा नीति" : "Refundable Deposit Policy"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
									rows: 2,
									value: refundPolicy,
									onChange: (e) => setRefundPolicy(e.target.value),
									placeholder: isHi ? "उदा. ग्रुप मैच पूरे होने के बाद 100% राशि वापस कर दी जाएगी।" : "e.g. 100% refundable after completion of group matches.",
									className: "w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
								})] })]
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-2.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: registrationOpen,
								onChange: (e) => setRegistrationOpen(e.target.checked),
								className: "w-4 h-4 rounded border-slate-300 text-[#EA580C]"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "सत्यापित और प्रकाशित होते ही टीम पंजीकरण तुरंत खोलें" : "Open team registration immediately once verified & published" })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: requireRosterApproval,
								onChange: (e) => setRequireRosterApproval(e.target.checked),
								className: "w-4 h-4 rounded border-slate-300 text-[#EA580C]"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "स्वीकृत टीम रोस्टर संपादित करने पर आयोजक/एडमिन की पुनः स्वीकृति अनिवार्य करें" : "Require organizer approval when teams edit approved rosters" })]
						})]
					})]
				}),
				step === 3 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: isHi ? "कुल पुरस्कार राशि सारांश (वैकल्पिक)" : "Prize Pool Summary (Optional)"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							value: prizeMoney,
							onChange: (e) => setPrizeMoney(e.target.value),
							placeholder: isHi ? "उदा. ₹50,000 + ट्रॉफी" : "e.g. ₹50,000 + Trophy",
							className: "w-full min-h-[40px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-3.5 rounded-xl bg-amber-50/60 border border-amber-200/80 space-y-2.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-xs font-bold text-slate-800 inline-flex items-center gap-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-3.5 h-3.5 text-amber-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "पोडियम पुरस्कार विवरण (वैकल्पिक)" : "Podium Prize Breakdown (Optional)" })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[11px] text-slate-500",
									children: isHi ? "यदि लागू न हो तो खाली छोड़ें" : "Leave blank if not awarded"
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 sm:grid-cols-3 gap-2.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "p-2.5 rounded-lg bg-white border border-amber-200 space-y-1.5",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] font-bold text-amber-800 uppercase tracking-wider",
												children: isHi ? "प्रथम पुरस्कार" : "1st Prize"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												value: firstPrizeAmount,
												onChange: (e) => setFirstPrizeAmount(e.target.value),
												placeholder: isHi ? "राशि (उदा. ₹25,000)" : "Amount (e.g. ₹25,000)",
												className: "w-full min-h-[34px] px-2.5 text-xs border border-slate-300 rounded-md"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												value: firstPrizeLabel,
												onChange: (e) => setFirstPrizeLabel(e.target.value),
												placeholder: isHi ? "लेबल (उदा. विजेता)" : "Label (e.g. Champion)",
												className: "w-full min-h-[34px] px-2.5 text-xs border border-slate-300 rounded-md"
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "p-2.5 rounded-lg bg-white border border-slate-200 space-y-1.5",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] font-bold text-slate-600 uppercase tracking-wider",
												children: isHi ? "द्वितीय पुरस्कार" : "2nd Prize"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												value: secondPrizeAmount,
												onChange: (e) => setSecondPrizeAmount(e.target.value),
												placeholder: isHi ? "राशि (उदा. ₹15,000)" : "Amount (e.g. ₹15,000)",
												className: "w-full min-h-[34px] px-2.5 text-xs border border-slate-300 rounded-md"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												value: secondPrizeLabel,
												onChange: (e) => setSecondPrizeLabel(e.target.value),
												placeholder: isHi ? "लेबल (उदा. उपविजेता)" : "Label (e.g. Runner-Up)",
												className: "w-full min-h-[34px] px-2.5 text-xs border border-slate-300 rounded-md"
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "p-2.5 rounded-lg bg-white border border-orange-200/80 space-y-1.5",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] font-bold text-orange-800 uppercase tracking-wider",
												children: isHi ? "तृतीय पुरस्कार" : "3rd Prize"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												value: thirdPrizeAmount,
												onChange: (e) => setThirdPrizeAmount(e.target.value),
												placeholder: isHi ? "राशि (उदा. ₹5,000)" : "Amount (e.g. ₹5,000)",
												className: "w-full min-h-[34px] px-2.5 text-xs border border-slate-300 rounded-md"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												value: thirdPrizeLabel,
												onChange: (e) => setThirdPrizeLabel(e.target.value),
												placeholder: isHi ? "लेबल (उदा. तीसरा स्थान)" : "Label (e.g. 3rd Place)",
												className: "w-full min-h-[34px] px-2.5 text-xs border border-slate-300 rounded-md"
											})
										]
									})
								]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-xs font-bold text-slate-800",
										children: isHi ? "विशेष पुरस्कार और कस्टम लेबल (वैकल्पिक)" : "Special Awards & Custom Labels (Optional)"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] text-slate-500",
										children: isHi ? "सर्वश्रेष्ठ खिलाड़ी, सर्वश्रेष्ठ रेडर, सर्वश्रेष्ठ बल्लेबाज़ आदि पुरस्कार जोड़ें।" : "Add awards like Best Player, Best Raider, Best Batsman, Best Bowler, etc."
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => setCustomAwardFields((prev) => [...prev, {
											id: `award-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
											label: "",
											value: ""
										}]),
										className: "min-h-[32px] inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "लेबल जोड़ें" : "Add Label & Input" })]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex flex-wrap gap-1.5",
									children: [
										"Best Player",
										"Best Raider",
										"Best Batsman",
										"Best Bowler",
										"Best Defender"
									].map((preset) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => setCustomAwardFields((prev) => {
											if (prev.some((x) => x.label.trim().toLowerCase() === preset.toLowerCase())) return prev;
											return [...prev, {
												id: `award-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
												label: preset,
												value: ""
											}];
										}),
										className: "px-2 py-1 text-[11px] font-medium rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-orange-50 hover:border-orange-300 hover:text-orange-800 transition-colors",
										children: ["+ ", preset]
									}, preset))
								}),
								customAwardFields.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "space-y-2 pt-1",
									children: customAwardFields.map((field, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid grid-cols-1 sm:grid-cols-12 gap-2 items-center",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												value: field.label,
												onChange: (e) => setCustomAwardFields((prev) => prev.map((item, i) => i === idx ? {
													...item,
													label: e.target.value
												} : item)),
												placeholder: isHi ? "लेबल (उदा. बेस्ट रेडर)" : "Label (e.g. Best Raider)",
												className: "sm:col-span-5 min-h-[36px] px-2.5 py-1 text-xs border border-slate-300 rounded-md bg-white"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												value: field.value,
												onChange: (e) => setCustomAwardFields((prev) => prev.map((item, i) => i === idx ? {
													...item,
													value: e.target.value
												} : item)),
												placeholder: isHi ? "पुरस्कार / नोट (उदा. ₹5,000 + ट्रॉफी)" : "Prize / Reward / Note (e.g. ₹5,000 + Trophy)",
												className: "sm:col-span-6 min-h-[36px] px-2.5 py-1 text-xs border border-slate-300 rounded-md bg-white"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "sm:col-span-1 flex justify-end",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => setCustomAwardFields((prev) => prev.filter((_, i) => i !== idx)),
													"aria-label": isHi ? "पुरस्कार हटाएं" : "Remove custom award",
													className: "min-h-[32px] min-w-[32px] inline-flex items-center justify-center rounded-md text-red-600 hover:bg-red-50",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" })
												})
											})
										]
									}, field.id || idx))
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 sm:grid-cols-2 gap-3.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-semibold text-slate-700 mb-1",
								children: isHi ? "टूर्नामेंट नियम (वैकल्पिक)" : "Tournament Rules (Optional)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
								rows: 2,
								value: rules,
								onChange: (e) => setRules(e.target.value),
								placeholder: isHi ? "मैच ओवर, हाफ़ अवधि, टाई-ब्रेकर..." : "Match overs, half durations, tie-breakers...",
								className: "w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-semibold text-slate-700 mb-1",
								children: isHi ? "योग्यता मानदंड (वैकल्पिक)" : "Qualification Criteria (Optional)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
								rows: 2,
								value: qualificationRules,
								onChange: (e) => setQualificationRules(e.target.value),
								placeholder: isHi ? "हर ग्रुप की शीर्ष 2 टीमें सेमीफ़ाइनल में जाएंगी..." : "Top 2 per group advance to Semi-Finals...",
								className: "w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
							})] })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-start gap-2.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "text-xs font-bold uppercase tracking-wider text-slate-800",
										children: isHi ? "अनिवार्य आयोजक KYC सत्यापन" : "Mandatory Organizer KYC Verification"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-slate-600 mt-0.5",
										children: isHi ? "फ़ोन नंबर और आधार कार्ड पूर्णतः निजी हैं और केवल सत्यापन हेतु MaidanLive एडमिन को ही दिखाई देते हैं।" : "Phone number and Aadhaar Card are strictly private and visible only to MaidanLive Admins for verification."
									})] })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Phone, { className: "w-3.5 h-3.5 text-slate-500" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "संपर्क फ़ोन नंबर *" : "Contact Phone Number *" })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "tel",
									required: true,
									value: applicantPhone,
									onChange: (e) => setApplicantPhone(e.target.value),
									placeholder: "+91 98765 43210",
									className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white tabular-nums"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-2.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center justify-between gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "text-xs font-semibold text-slate-700",
											children: isHi ? "आधार कार्ड सत्यापन * (फ़ाइल अपलोड या Google Drive लिंक)" : "Aadhaar Card Verification * (Upload File or Google Drive Link)"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "inline-flex rounded-lg border border-slate-300 bg-white p-0.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												"aria-pressed": aadhaarMode === "UPLOAD",
												onClick: () => setAadhaarMode("UPLOAD"),
												className: `min-h-[30px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${aadhaarMode === "UPLOAD" ? "bg-[#EA580C] text-white" : "text-slate-600 hover:text-slate-900"}`,
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Upload, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "फ़ाइल अपलोड" : "Upload File" })]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												"aria-pressed": aadhaarMode === "LINK",
												onClick: () => setAadhaarMode("LINK"),
												className: `min-h-[30px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${aadhaarMode === "LINK" ? "bg-[#EA580C] text-white" : "text-slate-600 hover:text-slate-900"}`,
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "Google Drive लिंक" : "Google Drive Link" })]
											})]
										})]
									}), aadhaarMode === "UPLOAD" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DocumentUploadField, {
										label: isHi ? "आधार कार्ड अपलोड करें (PDF या फ़ोटो)" : "Upload Aadhaar Card (PDF or Photo)",
										helperText: isHi ? "अधिकतम 10 MB · JPG, PNG, WEBP, PDF" : "Max 10 MB · JPG, PNG, WEBP, PDF",
										purpose: "VERIFICATION_DOC",
										accept: ".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx",
										allowedMimeTypesForPicker: [
											"application/pdf",
											"image/jpeg",
											"image/png",
											"image/webp"
										],
										value: aadhaarDocMeta,
										onUploaded: (meta) => {
											setAadhaarDocMeta(meta);
											setAadhaarDocFileId(meta.fileId || meta.id || "");
										}
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "url",
										value: aadhaarDriveLink,
										onChange: (e) => setAadhaarDriveLink(e.target.value),
										placeholder: "https://drive.google.com/file/d/...",
										className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] text-slate-500 mt-1",
										children: isHi ? "सुनिश्चित करें कि सत्यापन के लिए एडमिन इस लिंक को देख सकें।" : "Ensure link sharing allows Admins with the link to view for verification."
									})] })]
								})
							]
						}),
						loadingConfig ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2 text-xs text-slate-500 py-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3.5 h-3.5 animate-spin text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "टूर्नामेंट सत्यापन सेटिंग्स जांची जा रही हैं..." : "Checking tournament verification settings..." })]
						}) : activeFeeEnabled && activeFeeAmount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-4 rounded-xl bg-amber-50/70 border border-amber-200 space-y-3.5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex flex-wrap items-start justify-between gap-2",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-start gap-2.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BadgeCheck, { className: "w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
											className: "text-xs font-bold uppercase tracking-wider text-slate-900",
											children: [
												isHi ? "सत्यापन जमा राशि:" : "Verification Deposit:",
												" ",
												activeFeeCurrency,
												" ",
												activeFeeAmount
											]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs font-semibold text-emerald-700 mt-0.5",
											children: isHi ? "एडमिन द्वारा टूर्नामेंट सत्यापित होने के बाद 100% वापसी योग्य।" : "100% Refundable after your tournament is verified by Admin."
										})] })]
									})
								}),
								config?.paymentInfo && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "p-2.5 rounded-lg bg-white border border-amber-200 text-xs text-slate-700 whitespace-pre-wrap",
									children: config.paymentInfo
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-2.5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center justify-between gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "text-xs font-semibold text-slate-800",
												children: isHi ? "भुगतान प्रमाण अपलोड करें *" : "Upload Payment Proof *"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "inline-flex rounded-lg border border-slate-300 bg-white p-0.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													"aria-pressed": feeProofMode === "UPLOAD",
													onClick: () => setFeeProofMode("UPLOAD"),
													className: `min-h-[30px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold ${feeProofMode === "UPLOAD" ? "bg-[#EA580C] text-white" : "text-slate-600 hover:text-slate-900"}`,
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileCheck2, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "रसीद अपलोड करें" : "Upload Receipt" })]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													"aria-pressed": feeProofMode === "LINK",
													onClick: () => setFeeProofMode("LINK"),
													className: `min-h-[30px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold ${feeProofMode === "LINK" ? "bg-[#EA580C] text-white" : "text-slate-600 hover:text-slate-900"}`,
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "Drive / प्रमाण लिंक" : "Drive / Proof Link" })]
												})]
											})]
										}),
										feeProofMode === "UPLOAD" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DocumentUploadField, {
											label: isHi ? "भुगतान स्क्रीनशॉट या रसीद" : "Payment Screenshot or Receipt",
											helperText: isHi ? "अधिकतम 10 MB · JPG, PNG, WEBP, PDF" : "Max 10 MB · JPG, PNG, WEBP, PDF",
											purpose: "PAYMENT_PROOF",
											accept: ".jpg,.jpeg,.png,.webp,.pdf",
											allowedMimeTypesForPicker: [
												"image/jpeg",
												"image/png",
												"image/webp",
												"application/pdf"
											],
											value: feeProofMeta,
											onUploaded: (meta) => {
												setFeeProofMeta(meta);
												setFeeProofFileId(meta.fileId || meta.id || "");
											}
										}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "url",
											value: feeProofLink,
											onChange: (e) => setFeeProofLink(e.target.value),
											placeholder: "https://drive.google.com/...",
											className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-xs font-semibold text-slate-700 mb-1",
											children: isHi ? "UPI / ट्रांज़ैक्शन संदर्भ ID" : "UPI / Transaction Reference ID"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											value: feePaymentRef,
											onChange: (e) => setFeePaymentRef(e.target.value),
											placeholder: isHi ? "उदा. UTR / UPI संदर्भ संख्या" : "e.g. UTR / UPI Ref No.",
											className: "w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white"
										})] })
									]
								})
							]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: onClose,
							className: "min-h-[40px] px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50",
							children: isHi ? "रद्द करें" : "Cancel"
						}), step > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => {
								setError(null);
								setStep((prev) => prev - 1);
							},
							className: "min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "पिछला" : "Back" })]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex items-center gap-2",
						children: step < 3 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: handleNext,
							className: "min-h-[40px] inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? `अगला: ${applySteps[step + 1].title}` : `Next: ${applySteps[step + 1].title}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "w-3.5 h-3.5" })]
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "submit",
							disabled: submitting,
							className: "min-h-[40px] inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold text-white bg-[#EA580C] rounded-lg hover:bg-orange-700 disabled:opacity-60",
							children: [submitting && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-4 h-4 animate-spin" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: submitting ? isHi ? "सबमिट हो रहा है..." : "Submitting..." : isPostApprovalEdit ? isHi ? "एडमिन स्वीकृति के लिए संपादन भेजें" : "Submit Edit for Admin Approval" : initialApplication ? initialApplication.approvalStatus === "REJECTED" ? isHi ? "सहेजें और पुनः सबमिट करें" : "Save & Resubmit for Verification" : isHi ? "आवेदन अपडेट सहेजें" : "Save Application Updates" : isHi ? "टूर्नामेंट अनुरोध सबमिट करें" : "Submit Tournament Request" })]
						})
					})]
				})
			]
		})
	});
}
export { DocumentUploadField as n, ApplyTournamentModal as t };
