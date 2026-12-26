import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, Cn as LoaderCircle, Ii as AtSign, J as Sparkles, Vn as ImagePlus, a as X, bn as Lock, ii as CircleAlert, j as Trash2, mi as Camera, ri as CircleCheck } from "./icons-vendor-BrH_wgPl.js";
import { t as Capacitor } from "./dist-CFkD9yQB.js";
import { h as appQueryClient, l as authService, t as useAuth } from "./useAuth-GOldhoGN.js";
import { t as communityService } from "./communityService-Df31C-LT.js";
import { p as extractApiError } from "./httpClient-DDeKIgOY.js";
import { n as SPORT_OPTIONS } from "./sports-lzkNNMOk.js";
import { i as normalizeImageFileForUpload } from "./mediaProcessing-BWzO9SPc.js";
import { n as invalidateCachedImageUrl } from "./imageCache-BtfK9BUu.js";
import { Rr as syncUserAvatarInQueryCaches, S as ImageCropEditModal, jt as FeedbackBanner, k as pickNativeImageAsFile } from "./index-DPk2Ckn0.js";
import { t as AppImage } from "./AppImage-BqjOXrmq.js";
import { t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
// src/components/profile/EditAccountProfileModal.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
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
function EditAccountProfileModal({ open, onClose, onSaved }) {
	const { customerUser, refreshCustomer, updateCustomerUser } = useAuth();
	const [name, setName] = (0, import_react.useState)("");
	const [username, setUsername] = (0, import_react.useState)("");
	const [email, setEmail] = (0, import_react.useState)("");
	const [phone, setPhone] = (0, import_react.useState)("");
	const [favoriteSport, setFavoriteSport] = (0, import_react.useState)("");
	const [bio, setBio] = (0, import_react.useState)("");
	const [city, setCity] = (0, import_react.useState)("");
	const [avatarUrl, setAvatarUrl] = (0, import_react.useState)("");
	const [coverPhotoUrl, setCoverPhotoUrl] = (0, import_react.useState)("");
	const [isPrivateProfile, setIsPrivateProfile] = (0, import_react.useState)(false);
	const [chatPrivacy, setChatPrivacy] = (0, import_react.useState)("everyone");
	const [usernameStatus, setUsernameStatus] = (0, import_react.useState)("idle");
	const [usernameFeedback, setUsernameFeedback] = (0, import_react.useState)("");
	const [usernameSuggestions, setUsernameSuggestions] = (0, import_react.useState)([]);
	const latestQueryRef = (0, import_react.useRef)("");
	const [pendingAvatarFile, setPendingAvatarFile] = (0, import_react.useState)(null);
	const [stagedAvatarFile, setStagedAvatarFile] = (0, import_react.useState)(null);
	const stagedBlobUrlRef = (0, import_react.useRef)(null);
	const [uploadingAvatar, setUploadingAvatar] = (0, import_react.useState)(false);
	const [avatarUploadProgress, setAvatarUploadProgress] = (0, import_react.useState)(null);
	const [pendingCoverFile, setPendingCoverFile] = (0, import_react.useState)(null);
	const [stagedCoverFile, setStagedCoverFile] = (0, import_react.useState)(null);
	const stagedCoverBlobUrlRef = (0, import_react.useRef)(null);
	const [uploadingCover, setUploadingCover] = (0, import_react.useState)(false);
	const [coverUploadProgress, setCoverUploadProgress] = (0, import_react.useState)(null);
	const [saving, setSaving] = (0, import_react.useState)(false);
	const [error, setError] = (0, import_react.useState)(null);
	const [discardConfirmOpen, setDiscardConfirmOpen] = (0, import_react.useState)(false);
	const formScrollRef = (0, import_react.useRef)(null);
	const nameInputRef = (0, import_react.useRef)(null);
	const usernameInputRef = (0, import_react.useRef)(null);
	const emailInputRef = (0, import_react.useRef)(null);
	const phoneInputRef = (0, import_react.useRef)(null);
	function revokeStagedBlobUrl() {
		if (stagedBlobUrlRef.current) {
			URL.revokeObjectURL(stagedBlobUrlRef.current);
			stagedBlobUrlRef.current = null;
		}
	}
	function revokeStagedCoverBlobUrl() {
		if (stagedCoverBlobUrlRef.current) {
			URL.revokeObjectURL(stagedCoverBlobUrlRef.current);
			stagedCoverBlobUrlRef.current = null;
		}
	}
	(0, import_react.useEffect)(() => {
		return () => {
			revokeStagedBlobUrl();
			revokeStagedCoverBlobUrl();
		};
	}, []);
	(0, import_react.useEffect)(() => {
		if (!open || !customerUser) return;
		revokeStagedBlobUrl();
		revokeStagedCoverBlobUrl();
		setStagedAvatarFile(null);
		setStagedCoverFile(null);
		setName(customerUser.name || "");
		setUsername(customerUser.username || "");
		setEmail(customerUser.email || "");
		setPhone(customerUser.phone || "");
		setFavoriteSport(customerUser.favoriteSport || "");
		setBio(customerUser.bio || "");
		setCity(customerUser.city || "");
		setAvatarUrl(customerUser.avatarUrl || "");
		setCoverPhotoUrl(customerUser.coverPhotoUrl || "");
		setIsPrivateProfile(Boolean(customerUser.isPrivateProfile));
		setChatPrivacy(customerUser.chatPrivacy || "everyone");
		setPendingAvatarFile(null);
		setPendingCoverFile(null);
		setError(null);
		setDiscardConfirmOpen(false);
		setUsernameSuggestions([]);
		if (customerUser.username) {
			setUsernameStatus("current");
			setUsernameFeedback(`Current handle: @${customerUser.username}`);
		} else {
			setUsernameStatus("idle");
			setUsernameFeedback("");
		}
	}, [open, customerUser]);
	const isDirty = (0, import_react.useMemo)(() => {
		if (!customerUser) return false;
		return stagedAvatarFile !== null || stagedCoverFile !== null || name !== (customerUser.name || "") || username !== (customerUser.username || "") || email !== (customerUser.email || "") || phone !== (customerUser.phone || "") || favoriteSport !== (customerUser.favoriteSport || "") || bio !== (customerUser.bio || "") || city !== (customerUser.city || "") || avatarUrl !== (customerUser.avatarUrl || "") || coverPhotoUrl !== (customerUser.coverPhotoUrl || "") || isPrivateProfile !== Boolean(customerUser.isPrivateProfile) || chatPrivacy !== (customerUser.chatPrivacy || "everyone");
	}, [
		customerUser,
		stagedAvatarFile,
		stagedCoverFile,
		name,
		username,
		email,
		phone,
		favoriteSport,
		bio,
		city,
		avatarUrl,
		coverPhotoUrl,
		isPrivateProfile,
		chatPrivacy
	]);
	const requestClose = (0, import_react.useCallback)(() => {
		if (saving || uploadingAvatar || uploadingCover) return;
		if (isDirty) {
			setDiscardConfirmOpen(true);
			return;
		}
		onClose();
	}, [
		isDirty,
		onClose,
		saving,
		uploadingAvatar,
		uploadingCover
	]);
	(0, import_react.useEffect)(() => {
		if (!open) return;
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
		const currentNormalized = (customerUser?.username || "").trim().toLowerCase();
		if (currentNormalized && clientCheck.normalized === currentNormalized) {
			setUsernameStatus("current");
			setUsernameFeedback(`Current handle: @${currentNormalized}`);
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
				} else if (res.isCurrent) {
					setUsernameStatus("current");
					setUsernameFeedback(res.message || `Current handle: @${res.normalized}`);
					setUsernameSuggestions([]);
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
		}, 300);
		return () => window.clearTimeout(timer);
	}, [
		open,
		username,
		customerUser?.username
	]);
	(0, import_react.useEffect)(() => {
		if (!open) return;
		document.documentElement.dataset.modalOverlayOpen = "true";
		const onCloseOverlay = () => {
			if (pendingAvatarFile) setPendingAvatarFile(null);
			else if (pendingCoverFile) setPendingCoverFile(null);
			else if (discardConfirmOpen) setDiscardConfirmOpen(false);
			else requestClose();
		};
		const onKeyDown = (e) => {
			if (e.key === "Escape") {
				e.preventDefault();
				onCloseOverlay();
			}
		};
		window.addEventListener("maidanlive:close-modal-overlay", onCloseOverlay);
		window.addEventListener("keydown", onKeyDown);
		return () => {
			delete document.documentElement.dataset.modalOverlayOpen;
			window.removeEventListener("maidanlive:close-modal-overlay", onCloseOverlay);
			window.removeEventListener("keydown", onKeyDown);
		};
	}, [
		open,
		pendingAvatarFile,
		pendingCoverFile,
		discardConfirmOpen,
		requestClose
	]);
	if (!open || !customerUser) return null;
	function focusInvalidField(ref) {
		const el = ref.current;
		if (!el) return;
		window.requestAnimationFrame(() => {
			el.focus({ preventScroll: true });
			el.scrollIntoView({
				behavior: "smooth",
				block: "center"
			});
		});
	}
	async function stageCroppedAvatar(file) {
		setUploadingAvatar(true);
		setError(null);
		try {
			const normalized = await normalizeImageFileForUpload(file, 900, .9);
			revokeStagedBlobUrl();
			const previewUrl = URL.createObjectURL(normalized);
			stagedBlobUrlRef.current = previewUrl;
			setStagedAvatarFile(normalized);
			setAvatarUrl(previewUrl);
		} catch (err) {
			setError(extractApiError(err, "Failed to prepare avatar photo."));
		} finally {
			setUploadingAvatar(false);
		}
	}
	function handleAvatarPick(e) {
		const file = e.target.files?.[0];
		e.target.value = "";
		if (!file) return;
		setError(null);
		setPendingAvatarFile(file);
	}
	async function handleNativeAvatarPick(source) {
		try {
			setError(null);
			const file = await pickNativeImageAsFile({
				source,
				quality: 90,
				fileNamePrefix: "avatar"
			});
			if (file) setPendingAvatarFile(file);
		} catch (err) {
			setError(err instanceof Error ? err.message : "Unable to access camera or gallery.");
		}
	}
	async function stageCroppedCover(file) {
		setUploadingCover(true);
		setError(null);
		try {
			const normalized = await normalizeImageFileForUpload(file, 1600, .9);
			revokeStagedCoverBlobUrl();
			const previewUrl = URL.createObjectURL(normalized);
			stagedCoverBlobUrlRef.current = previewUrl;
			setStagedCoverFile(normalized);
			setCoverPhotoUrl(previewUrl);
		} catch (err) {
			setError(extractApiError(err, "Failed to prepare cover photo."));
		} finally {
			setUploadingCover(false);
		}
	}
	function handleCoverPick(e) {
		const file = e.target.files?.[0];
		e.target.value = "";
		if (!file) return;
		setError(null);
		setPendingCoverFile(file);
	}
	async function handleNativeCoverPick(source) {
		try {
			setError(null);
			const file = await pickNativeImageAsFile({
				source,
				quality: 90,
				fileNamePrefix: "cover"
			});
			if (file) setPendingCoverFile(file);
		} catch (err) {
			setError(err instanceof Error ? err.message : "Unable to access camera or gallery.");
		}
	}
	async function handleSubmit(e) {
		e.preventDefault();
		if (saving || uploadingAvatar || uploadingCover) return;
		if (!name.trim()) {
			setError("Full name is required.");
			focusInvalidField(nameInputRef);
			return;
		}
		const clientCheck = validateClientUsername(username);
		if (!clientCheck.valid) {
			setUsernameStatus("invalid");
			setUsernameFeedback(clientCheck.message || "Please enter a valid username.");
			setError(clientCheck.message || "Please enter a valid username.");
			focusInvalidField(usernameInputRef);
			return;
		}
		if (usernameStatus === "taken" || usernameStatus === "invalid") {
			setError(usernameFeedback || "Please choose an available username.");
			focusInvalidField(usernameInputRef);
			return;
		}
		const normalizedEmail = email.trim().toLowerCase();
		if (!normalizedEmail || normalizedEmail.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalizedEmail)) {
			setError("Please enter a valid email address.");
			focusInvalidField(emailInputRef);
			return;
		}
		const trimmedPhone = phone.trim();
		if (trimmedPhone) {
			const digitsCount = trimmedPhone.replace(/\D/g, "").length;
			if (!/^[0-9+\-\s().]{6,30}$/.test(trimmedPhone) || digitsCount < 7 || digitsCount > 15) {
				setError("Please enter a valid mobile number (7–15 digits).");
				focusInvalidField(phoneInputRef);
				return;
			}
		}
		try {
			setSaving(true);
			setError(null);
			const prevAvatarUrl = customerUser?.avatarUrl || "";
			const prevCoverPhotoUrl = customerUser?.coverPhotoUrl || "";
			let nextAvatarUrl = avatarUrl;
			let nextCoverPhotoUrl = coverPhotoUrl;
			if (stagedAvatarFile) {
				setUploadingAvatar(true);
				setAvatarUploadProgress(0);
				try {
					nextAvatarUrl = (await communityService.uploadMedia(stagedAvatarFile, "avatar", void 0, (pct) => setAvatarUploadProgress(pct))).url;
				} finally {
					setUploadingAvatar(false);
					setAvatarUploadProgress(null);
				}
			}
			if (stagedCoverFile) {
				setUploadingCover(true);
				setCoverUploadProgress(0);
				try {
					nextCoverPhotoUrl = (await communityService.uploadMedia(stagedCoverFile, "avatar", void 0, (pct) => setCoverUploadProgress(pct))).url;
				} finally {
					setUploadingCover(false);
					setCoverUploadProgress(null);
				}
			}
			const updatedUser = await authService.updateCustomerProfile({
				name: name.trim(),
				username: clientCheck.normalized,
				email: normalizedEmail,
				phone: trimmedPhone,
				favoriteSport,
				bio,
				city,
				avatarUrl: nextAvatarUrl,
				coverPhotoUrl: nextCoverPhotoUrl,
				isPrivateProfile,
				chatPrivacy
			});
			revokeStagedBlobUrl();
			revokeStagedCoverBlobUrl();
			setStagedAvatarFile(null);
			setStagedCoverFile(null);
			if (prevAvatarUrl && prevAvatarUrl !== updatedUser.avatarUrl) invalidateCachedImageUrl(prevAvatarUrl);
			if (prevCoverPhotoUrl && prevCoverPhotoUrl !== updatedUser.coverPhotoUrl) invalidateCachedImageUrl(prevCoverPhotoUrl);
			syncUserAvatarInQueryCaches({
				userId: updatedUser.id,
				name: updatedUser.name,
				username: updatedUser.username,
				avatarUrl: updatedUser.avatarUrl || "",
				previousAvatarUrl: prevAvatarUrl
			});
			updateCustomerUser(updatedUser);
			appQueryClient.invalidateQueries({ queryKey: ["userProfile"] });
			appQueryClient.invalidateQueries({ queryKey: ["community"] });
			appQueryClient.invalidateQueries({ queryKey: ["chat"] });
			await refreshCustomer();
			onSaved?.("Profile & social privacy settings saved.", clientCheck.normalized);
			onClose();
		} catch (err) {
			const msg = extractApiError(err, "Failed to update profile.");
			setError(msg);
			if (msg.toLowerCase().includes("username")) {
				setUsernameStatus("taken");
				setUsernameFeedback(msg);
				focusInvalidField(usernameInputRef);
			} else formScrollRef.current?.scrollTo({
				top: 0,
				behavior: "smooth"
			});
		} finally {
			setSaving(false);
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			role: "dialog",
			"aria-modal": "true",
			"aria-label": "Account & Community Profile",
			onClick: (e) => {
				if (e.target === e.currentTarget && !pendingAvatarFile && !pendingCoverFile) requestClose();
			},
			className: "fixed inset-0 z-[80] bg-slate-950/65 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				onClick: (e) => e.stopPropagation(),
				className: "relative w-full sm:max-w-2xl bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-slate-200 flex flex-col max-h-[92dvh] overflow-hidden",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "px-4 sm:px-6 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0 bg-white",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "font-display font-bold text-slate-900 text-base truncate",
								children: "Account & Community Profile"
							}), isDirty && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] font-medium text-amber-600",
								children: "Unsaved changes"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: saving || uploadingAvatar || uploadingCover,
							onClick: requestClose,
							"aria-label": "Close edit profile modal",
							className: "min-h-[38px] min-w-[38px] rounded-lg inline-flex items-center justify-center text-slate-500 hover:bg-slate-100 disabled:opacity-40",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-5 h-5" })
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						id: "edit-account-profile-form",
						ref: formScrollRef,
						onSubmit: handleSubmit,
						noValidate: true,
						className: "flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 pb-8 space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
								type: "error",
								message: error,
								onDismiss: () => setError(null)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "text-xs font-bold text-slate-700",
											children: "Cover Photo"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[11px] text-slate-500",
											children: "Recommended 2.5:1 wide banner"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "relative h-28 sm:h-32 w-full rounded-xl overflow-hidden border border-slate-200 bg-gradient-to-br from-[#0A1633] via-[#132952] to-[#0D213F]",
										children: [coverPhotoUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppImage, {
											src: coverPhotoUrl,
											alt: "Profile cover preview",
											variant: "banner",
											maxWidth: 960,
											allowTransientBlob: coverPhotoUrl.startsWith("blob:"),
											showSkeleton: false,
											className: "w-full h-full",
											imgClassName: "w-full h-full object-cover",
											fallbackClassName: "bg-[#0A1633] text-white/60"
										}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "w-full h-full flex items-center justify-center text-white/75 text-xs font-medium",
											children: "Default athletic sport banner active"
										}), uploadingCover && coverUploadProgress !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "absolute inset-0 bg-slate-950/65 flex items-center justify-center text-white text-xs font-bold tabular-nums",
											children: [
												"Uploading cover… ",
												coverUploadProgress,
												"%"
											]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-2",
										children: [Capacitor.isNativePlatform() ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											disabled: uploadingCover || saving,
											onClick: () => void handleNativeCoverPick("CAMERA"),
											className: "min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 disabled:opacity-50",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, { className: "w-3.5 h-3.5 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Cover Camera" })]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											disabled: uploadingCover || saving,
											onClick: () => void handleNativeCoverPick("PHOTOS"),
											className: "min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 disabled:opacity-50",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ImagePlus, { className: "w-3.5 h-3.5 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Cover Gallery" })]
										})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer",
											children: [
												uploadingCover ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3.5 h-3.5 animate-spin text-[#EA580C]" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ImagePlus, { className: "w-3.5 h-3.5 text-[#EA580C]" }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: coverPhotoUrl ? "Change Cover Photo" : "Upload Cover Photo" }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "file",
													accept: "image/*",
													disabled: uploadingCover || saving,
													onChange: handleCoverPick,
													className: "hidden"
												})
											]
										}), coverPhotoUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											disabled: uploadingCover || saving,
											onClick: () => {
												revokeStagedCoverBlobUrl();
												setStagedCoverFile(null);
												setCoverPhotoUrl("");
											},
											className: "min-h-[38px] px-3 py-1.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-xs font-semibold text-red-600 inline-flex items-center gap-1.5 disabled:opacity-50",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Reset Cover" })]
										})]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-2.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-3.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "relative shrink-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppImage, {
											src: avatarUrl,
											name: name || customerUser.name || "M",
											alt: name || customerUser.name,
											variant: "avatar",
											maxWidth: 160,
											allowTransientBlob: avatarUrl.startsWith("blob:"),
											showSkeleton: false,
											className: "w-16 h-16 rounded-full border border-slate-200 font-bold text-xl shrink-0",
											fallbackClassName: "bg-gradient-to-br from-[#FF8A1F] to-[#EA580C] text-white"
										}), uploadingAvatar && avatarUploadProgress !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											"aria-live": "polite",
											className: "absolute inset-0 rounded-full bg-slate-950/65 flex flex-col items-center justify-center text-white",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "text-xs font-extrabold tabular-nums",
												children: [avatarUploadProgress, "%"]
											})
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-2",
										children: [Capacitor.isNativePlatform() ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											disabled: uploadingAvatar || saving,
											onClick: () => void handleNativeAvatarPick("CAMERA"),
											className: "min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 inline-flex items-center gap-2 disabled:opacity-50",
											children: [uploadingAvatar ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-4 h-4 animate-spin text-[#EA580C]" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, { className: "w-4 h-4 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: uploadingAvatar ? avatarUploadProgress !== null ? `Uploading ${avatarUploadProgress}%` : "Uploading..." : "Camera" })]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											disabled: uploadingAvatar || saving,
											onClick: () => void handleNativeAvatarPick("PHOTOS"),
											className: "min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 inline-flex items-center gap-2 disabled:opacity-50",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ImagePlus, { className: "w-4 h-4 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Gallery" })]
										})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 inline-flex items-center gap-2 cursor-pointer",
											children: [
												uploadingAvatar ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-4 h-4 animate-spin text-[#EA580C]" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, { className: "w-4 h-4 text-[#EA580C]" }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: uploadingAvatar ? avatarUploadProgress !== null ? `Uploading ${avatarUploadProgress}%` : "Uploading..." : "Change Profile Photo" }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "file",
													accept: "image/*",
													disabled: uploadingAvatar || saving,
													onChange: handleAvatarPick,
													className: "hidden"
												})
											]
										}), avatarUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											disabled: uploadingAvatar || saving,
											onClick: () => {
												revokeStagedBlobUrl();
												setStagedAvatarFile(null);
												setAvatarUrl("");
											},
											className: "min-h-[40px] px-3 py-2 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-xs font-semibold text-red-600 inline-flex items-center gap-1.5 disabled:opacity-50",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Remove" })]
										})]
									})]
								}), uploadingAvatar && avatarUploadProgress !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-1 max-w-xs",
									role: "progressbar",
									"aria-valuenow": avatarUploadProgress,
									"aria-valuemin": 0,
									"aria-valuemax": 100,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between text-[11px] font-semibold text-slate-600",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Uploading profile photo…" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "tabular-nums text-[#EA580C] font-bold",
											children: [avatarUploadProgress, "%"]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "h-1.5 w-full rounded-full bg-slate-200 overflow-hidden",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "h-full rounded-full bg-gradient-to-r from-[#FF8A1F] to-[#EA580C] transition-[width] duration-150",
											style: { width: `${avatarUploadProgress}%` }
										})
									})]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 sm:grid-cols-2 gap-4",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-sm font-medium text-slate-700 mb-1",
										children: "Full Name"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										ref: nameInputRef,
										type: "text",
										required: true,
										value: name,
										onChange: (e) => setName(e.target.value),
										className: "w-full min-h-[44px] px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-sm font-medium text-slate-700 mb-1",
											children: "Username"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "relative",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AtSign, { className: "w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													ref: usernameInputRef,
													type: "text",
													required: true,
													autoCapitalize: "none",
													autoCorrect: "off",
													spellCheck: false,
													maxLength: 30,
													value: username,
													onChange: (e) => setUsername(e.target.value.replace(/[^a-zA-Z0-9._]/g, "").toLowerCase()),
													className: `w-full min-h-[44px] pl-9 pr-10 py-2 text-sm font-mono border rounded-lg focus:outline-none focus:ring-2 ${usernameStatus === "available" || usernameStatus === "current" ? "border-emerald-500 focus:ring-emerald-500" : usernameStatus === "taken" || usernameStatus === "invalid" ? "border-red-400 focus:ring-red-500" : "border-slate-300 focus:ring-[#EA580C]"}`
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "absolute right-3 top-1/2 -translate-y-1/2",
													children: [
														usernameStatus === "checking" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-4 h-4 text-slate-400 animate-spin" }),
														(usernameStatus === "available" || usernameStatus === "current") && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-4 h-4 text-emerald-600" }),
														(usernameStatus === "taken" || usernameStatus === "invalid") && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleAlert, { className: "w-4 h-4 text-red-500" })
													]
												})
											]
										}),
										usernameFeedback && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: `text-xs mt-1 font-medium ${usernameStatus === "available" || usernameStatus === "current" ? "text-emerald-600" : usernameStatus === "checking" ? "text-slate-500" : "text-red-600"}`,
											children: usernameFeedback
										}),
										usernameSuggestions.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "mt-2 space-y-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-[11px] font-semibold text-slate-500 inline-flex items-center gap-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "w-3 h-3 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Available suggestions:" })]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "flex flex-wrap gap-1.5",
												children: usernameSuggestions.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													onClick: () => setUsername(s),
													className: "px-2.5 py-1 rounded-lg bg-orange-50 border border-orange-200 text-[11px] font-mono font-bold text-[#EA580C] hover:bg-orange-100",
													children: ["@", s]
												}, s))
											})]
										})
									] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-sm font-medium text-slate-700 mb-1",
										children: "Email Address"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										ref: emailInputRef,
										type: "email",
										required: true,
										maxLength: 160,
										autoComplete: "email",
										value: email,
										onChange: (e) => setEmail(e.target.value),
										placeholder: "you@example.com",
										className: "w-full min-h-[44px] px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-sm font-medium text-slate-700 mb-1",
										children: "Mobile Number (Optional)"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										ref: phoneInputRef,
										type: "tel",
										maxLength: 30,
										autoComplete: "tel",
										value: phone,
										onChange: (e) => setPhone(e.target.value),
										placeholder: "+91 98765 43210",
										className: "w-full min-h-[44px] px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-sm font-medium text-slate-700 mb-1",
										children: "City"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										value: city,
										onChange: (e) => setCity(e.target.value),
										placeholder: "e.g. Jaipur, Pune",
										className: "w-full min-h-[44px] px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-sm font-medium text-slate-700 mb-1",
										children: "Favorite Sport"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										value: favoriteSport,
										onChange: (e) => setFavoriteSport(e.target.value),
										className: "w-full min-h-[44px] px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "",
											children: "Select sport"
										}), SPORT_OPTIONS.map((sp) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: sp,
											children: sp
										}, sp))]
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "block text-sm font-medium text-slate-700 mb-1 inline-flex items-center gap-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "w-3.5 h-3.5 text-slate-500" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Who Can Message Me" })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										value: chatPrivacy,
										onChange: (e) => setChatPrivacy(e.target.value),
										className: "w-full min-h-[44px] px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "everyone",
												children: "Everyone (non-followers go to Requests)"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "followers",
												children: "Followers & People I Follow"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "mutuals",
												children: "Mutual Followers Only"
											})
										]
									})] })
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-sm font-medium text-slate-700 mb-1",
								children: "Sports Bio"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
								rows: 3,
								maxLength: 300,
								value: bio,
								onChange: (e) => setBio(e.target.value),
								placeholder: "Share your position, club, achievements, or tournament highlights...",
								className: "w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "checkbox",
									checked: isPrivateProfile,
									onChange: (e) => setIsPrivateProfile(e.target.checked),
									className: "w-4 h-4 accent-[#EA580C]"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs font-bold text-slate-900",
									children: "Private Community Profile"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[11px] text-slate-500",
									children: "Approve new followers before they can see your updates and follower lists."
								})] })]
							})
						]
					}),
					discardConfirmOpen ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "shrink-0 bg-amber-50 border-t border-amber-200 px-4 sm:px-6 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] flex flex-wrap items-center justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs font-semibold text-amber-900",
							children: "Discard unsaved profile changes?"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2 ml-auto",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setDiscardConfirmOpen(false),
								className: "min-h-[40px] px-3.5 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-50",
								children: "Keep Editing"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => {
									setDiscardConfirmOpen(false);
									onClose();
								},
								className: "min-h-[40px] px-3.5 py-1.5 text-xs font-bold text-white bg-red-600 rounded-xl hover:bg-red-700",
								children: "Discard Changes"
							})]
						})]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "shrink-0 bg-white border-t border-slate-200 px-4 sm:px-6 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] flex items-center justify-end gap-2.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: saving || uploadingAvatar || uploadingCover,
							onClick: requestClose,
							className: "min-h-[44px] px-4 py-2 text-sm font-semibold text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 disabled:opacity-50",
							children: "Cancel"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "submit",
							form: "edit-account-profile-form",
							disabled: saving || uploadingAvatar || uploadingCover || usernameStatus === "taken" || usernameStatus === "invalid" || usernameStatus === "checking",
							className: "min-h-[44px] px-5 py-2 text-sm font-semibold text-white bg-slate-900 rounded-xl hover:bg-slate-800 disabled:opacity-60 inline-flex items-center gap-2",
							children: [saving && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-4 h-4 animate-spin" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: saving ? "Saving..." : "Save Changes" })]
						})]
					})
				]
			})
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ImageCropEditModal, {
			open: Boolean(pendingAvatarFile),
			file: pendingAvatarFile,
			title: "Crop & Edit Profile Photo",
			defaultAspect: "1:1",
			outputSize: {
				w: 512,
				h: 512
			},
			allowAspectSwitch: false,
			onCancel: () => setPendingAvatarFile(null),
			onSkipOriginal: (orig) => {
				setPendingAvatarFile(null);
				stageCroppedAvatar(orig);
			},
			onApply: (edited) => {
				setPendingAvatarFile(null);
				stageCroppedAvatar(edited);
			}
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ImageCropEditModal, {
			open: Boolean(pendingCoverFile),
			file: pendingCoverFile,
			title: "Crop & Resize Cover Photo",
			defaultAspect: "2.5:1",
			allowedAspects: [
				"original",
				"16:9",
				"1.91:1",
				"2:1",
				"2.5:1",
				"3:1",
				"4:3"
			],
			showSizeSelector: true,
			applyButtonLabel: "Apply Cover",
			onCancel: () => setPendingCoverFile(null),
			onSkipOriginal: (orig) => {
				setPendingCoverFile(null);
				stageCroppedCover(orig);
			},
			onApply: (edited) => {
				setPendingCoverFile(null);
				stageCroppedCover(edited);
			}
		})
	] });
}
export { EditAccountProfileModal as t };
