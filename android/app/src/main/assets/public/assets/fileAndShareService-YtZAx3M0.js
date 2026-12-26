const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/web-OmMgUCdb.js","assets/dist-CFkD9yQB.js","assets/web-Bzpa6lDB.js","assets/definitions-CNm_Q92W.js","assets/web-6dMS7qBj.js"])))=>i.map(i=>d[i]);
import { a as registerPlugin, t as Capacitor } from "./dist-CFkD9yQB.js";
import { n as f, r as __vitePreload, t as MaidanNative } from "./maidanNativePlugin-DM3P7zRJ.js";
import { t as Directory } from "./definitions-CNm_Q92W.js";
import "./httpClient-DDeKIgOY.js";
// node_modules/@capacitor/browser/dist/esm/index.js
var Browser = registerPlugin("Browser", { web: () => __vitePreload(() => import("./web-OmMgUCdb.js").then((m) => new m.BrowserWeb()), __vite__mapDeps([0,1])) });
// node_modules/@capacitor/filesystem/dist/esm/index.js
var Filesystem = registerPlugin("Filesystem", { web: () => __vitePreload(() => import("./web-Bzpa6lDB.js").then((m) => new m.FilesystemWeb()), __vite__mapDeps([2,1,3])) });
f();
// node_modules/@capacitor/share/dist/esm/index.js
var Share = registerPlugin("Share", { web: () => __vitePreload(() => import("./web-6dMS7qBj.js").then((m) => new m.ShareWeb()), __vite__mapDeps([4,1])) });
// src/services/native/fileAndShareService.ts
function sanitizeFileName(rawName, fallback = "maidanlive-file") {
	return String(rawName || "").replace(/[\\/:*?"<>|]/g, "_").trim() || fallback;
}
function inferMimeFromDataUrl(dataUrl, fallback = "application/octet-stream") {
	return dataUrl.match(/^data:([^;]+);/i)?.[1] || fallback;
}
function stripDataUrlPrefix(dataUrlOrBase64) {
	const idx = dataUrlOrBase64.indexOf(",");
	if (dataUrlOrBase64.startsWith("data:") && idx > 0) return dataUrlOrBase64.slice(idx + 1);
	return dataUrlOrBase64;
}
function blobToBase64(blob) {
	return new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onload = () => {
			resolve(stripDataUrlPrefix(typeof reader.result === "string" ? reader.result : ""));
		};
		reader.onerror = () => reject(/* @__PURE__ */ new Error("Failed to read file bytes."));
		reader.readAsDataURL(blob);
	});
}
function triggerWebAnchorDownload(href, fileName) {
	if (typeof document === "undefined") return;
	const a = document.createElement("a");
	a.href = href;
	a.download = fileName;
	a.rel = "noopener noreferrer";
	document.body.appendChild(a);
	a.click();
	document.body.removeChild(a);
}
async function saveBase64OrDataUrl(options) {
	const safeName = sanitizeFileName(options.fileName);
	const mimeType = options.mimeType || inferMimeFromDataUrl(options.dataUrlOrBase64, "application/octet-stream");
	const cleanBase64 = stripDataUrlPrefix(options.dataUrlOrBase64);
	if (Capacitor.isNativePlatform()) {
		try {
			const res = await MaidanNative.saveFileToDownloads({
				base64Data: cleanBase64,
				fileName: safeName,
				mimeType
			});
			if (res?.saved) return {
				saved: true,
				locationLabel: `Downloads/MaidanLive/${res.fileName || safeName}`
			};
		} catch {}
		const fsRes = await Filesystem.writeFile({
			path: `MaidanLive/${safeName}`,
			data: cleanBase64,
			directory: Directory.Documents,
			recursive: true
		});
		return {
			saved: Boolean(fsRes?.uri),
			locationLabel: `Documents/MaidanLive/${safeName}`
		};
	}
	triggerWebAnchorDownload(options.dataUrlOrBase64.startsWith("data:") ? options.dataUrlOrBase64 : `data:${mimeType};base64,${cleanBase64}`, safeName);
	return {
		saved: true,
		locationLabel: safeName
	};
}
async function saveBlobDownload(blob, fileName) {
	const safeName = sanitizeFileName(fileName);
	if (Capacitor.isNativePlatform()) return saveBase64OrDataUrl({
		dataUrlOrBase64: await blobToBase64(blob),
		fileName: safeName,
		mimeType: blob.type || "application/octet-stream"
	});
	const blobUrl = URL.createObjectURL(blob);
	triggerWebAnchorDownload(blobUrl, safeName);
	window.setTimeout(() => URL.revokeObjectURL(blobUrl), 5e3);
	return {
		saved: true,
		locationLabel: safeName
	};
}
async function saveTextDownload(textContent, fileName, mimeType = "text/plain;charset=utf-8") {
	return saveBlobDownload(new Blob([textContent], { type: mimeType }), fileName);
}
function isShareCancelError(err) {
	const name = String(err?.name || "");
	const msg = String(err?.message || err || "").toLowerCase();
	return name === "AbortError" || msg.includes("cancel") || msg.includes("dismissed");
}
async function shareNativeOrWeb(options) {
	const title = options.title || "MaidanLive";
	const text = options.text || "";
	const url = options.url || "";
	if (Capacitor.isNativePlatform()) try {
		const fileUris = [];
		if (options.files?.length) for (let i = 0; i < options.files.length; i += 1) {
			const f = options.files[i];
			const b64 = await blobToBase64(f);
			const safeName = sanitizeFileName(f.name || `share-${Date.now()}-${i}.png`);
			const writeRes = await Filesystem.writeFile({
				path: `share-temp/${Date.now()}-${safeName}`,
				data: b64,
				directory: Directory.Cache,
				recursive: true
			});
			if (writeRes?.uri) fileUris.push(writeRes.uri);
		}
		if (fileUris.length > 0) try {
			await Share.share({
				title,
				text,
				url: url || void 0,
				files: fileUris,
				dialogTitle: title
			});
			return "shared";
		} catch (fileErr) {
			if (isShareCancelError(fileErr)) return "cancelled";
		}
		await Share.share({
			title,
			text,
			url: url || void 0,
			dialogTitle: title
		});
		return "shared";
	} catch (err) {
		if (isShareCancelError(err)) return "cancelled";
	}
	if (typeof navigator !== "undefined" && typeof navigator.share === "function") try {
		if (options.files?.length && navigator.canShare?.({ files: options.files })) {
			await navigator.share({
				title,
				text,
				files: options.files,
				url: url || void 0
			});
			return "shared";
		}
		await navigator.share({
			title,
			text,
			url: url || void 0
		});
		return "shared";
	} catch (err) {
		if (isShareCancelError(err)) return "cancelled";
	}
	const copyPayload = url || text;
	if (copyPayload && typeof navigator !== "undefined" && navigator.clipboard?.writeText) try {
		await navigator.clipboard.writeText(copyPayload);
		return "copied";
	} catch {}
	return "cancelled";
}
async function openExternalUrl(rawUrl) {
	const trimmed = String(rawUrl || "").trim();
	if (!trimmed) return false;
	const lower = trimmed.toLowerCase();
	if (lower.startsWith("javascript:") || lower.startsWith("vbscript:") || lower.startsWith("data:")) return false;
	if (Capacitor.isNativePlatform()) {
		if (lower.startsWith("https://") || lower.startsWith("http://")) try {
			await Browser.open({ url: trimmed });
			return true;
		} catch {}
		if (lower.startsWith("mailto:") || lower.startsWith("tel:") || lower.startsWith("geo:")) {
			window.location.href = trimmed;
			return true;
		}
	}
	const a = document.createElement("a");
	a.href = trimmed;
	a.target = "_blank";
	a.rel = "noopener noreferrer";
	document.body.appendChild(a);
	a.click();
	document.body.removeChild(a);
	return true;
}
export { shareNativeOrWeb as a, saveTextDownload as i, saveBase64OrDataUrl as n, saveBlobDownload as r, openExternalUrl as t };
