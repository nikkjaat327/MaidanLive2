import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, Bn as Image, Cn as LoaderCircle, Cr as ExternalLink, Di as Bell, Q as SlidersHorizontal, mi as Camera, mn as MapPin, nn as Mic, ot as ShieldCheck, ri as CircleCheck, wt as RefreshCw } from "./icons-vendor-BrH_wgPl.js";
import { a as requestPermission, i as openLocationSettings, o as subscribePermissionRefresh, r as openAppSettings, t as checkAllPermissions } from "./permissionService-SvsZlVYQ.js";
import { i as subscribeToWebPush } from "./useAuth-GOldhoGN.js";
import { n as useLanguage } from "./LanguageContext-Db6ZSFJJ.js";
import { t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
// src/components/common/AppPermissionsPanel.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var PERMISSION_ITEMS = [
	{
		key: "notifications",
		title: "Notifications",
		titleHi: "सूचनाएं (Notifications)",
		usage: "Live score alerts, match reminders, chat messages & approvals",
		usageHi: "लाइव स्कोर अलर्ट, मैच रिमाइंडर, चैट और अप्रूवल अपडेट",
		icon: Bell
	},
	{
		key: "camera",
		title: "Camera",
		titleHi: "कैमरा (Camera)",
		usage: "Capture player photos, tournament grounds & payment receipts",
		usageHi: "खिलाड़ी फ़ोटो, टूर्नामेंट मैदान और पेमेंट रसीद क्लिक करें",
		icon: Camera
	},
	{
		key: "photos",
		title: "Photos & Media",
		titleHi: "फ़ोटो और मीडिया (Gallery)",
		usage: "Upload gallery images, documents, logos & community posts",
		usageHi: "गैलरी फ़ोटो, दस्तावेज़, लोगो और कम्युनिटी पोस्ट अपलोड करें",
		icon: Image
	},
	{
		key: "microphone",
		title: "Microphone",
		titleHi: "माइक्रोफ़ोन (Microphone)",
		usage: "Record and send voice messages inside team & direct chats",
		usageHi: "टीम और डायरेक्ट चैट में वॉइस मैसेज रिकॉर्ड करें",
		icon: Mic
	},
	{
		key: "location",
		title: "Location (GPS)",
		titleHi: "लोकेशन (GPS)",
		usage: "Discover Near Me tournaments, matches & sports academies",
		usageHi: "अपने पास के टूर्नामेंट, मैच और अकादमी खोजें",
		icon: MapPin
	}
];
function getStatusBadge(status, key, locationServicesEnabled, isHi) {
	if (key === "location" && status === "granted" && !locationServicesEnabled) return {
		label: isHi ? "GPS बंद है" : "GPS Off",
		className: "bg-amber-50 text-amber-800 border-amber-200"
	};
	switch (status) {
		case "granted": return {
			label: isHi ? "अनुमति प्राप्त" : "Allowed",
			className: "bg-emerald-50 text-emerald-700 border-emerald-200"
		};
		case "denied": return {
			label: isHi ? "अस्वीकृत" : "Blocked",
			className: "bg-red-50 text-red-700 border-red-200"
		};
		case "unsupported": return {
			label: isHi ? "उपलब्ध नहीं" : "Unavailable",
			className: "bg-slate-100 text-slate-600 border-slate-200"
		};
		default: return {
			label: isHi ? "अनुमति दें" : "Not Allowed",
			className: "bg-amber-50 text-amber-800 border-amber-200"
		};
	}
}
function AppPermissionsPanel({ portal = "customer", className = "" }) {
	const { language } = useLanguage();
	const isHi = language === "hi";
	const [snapshot, setSnapshot] = (0, import_react.useState)(null);
	const [loading, setLoading] = (0, import_react.useState)(true);
	const [requestingKey, setRequestingKey] = (0, import_react.useState)(null);
	const [feedback, setFeedback] = (0, import_react.useState)(null);
	const refresh = (0, import_react.useCallback)(async () => {
		try {
			const next = await checkAllPermissions();
			setSnapshot(next);
		} finally {
			setLoading(false);
		}
	}, []);
	(0, import_react.useEffect)(() => {
		refresh();
		return subscribePermissionRefresh(() => {
			refresh();
		});
	}, [refresh]);
	async function handleRequest(key) {
		setFeedback(null);
		setRequestingKey(key);
		try {
			const res = await requestPermission(key);
			setSnapshot(res.snapshot);
			if (key === "notifications" && res.status === "granted") {
				const pushRes = await subscribeToWebPush(portal).catch(() => null);
				if (pushRes && !pushRes.ok && pushRes.reason) setFeedback(pushRes.reason);
			} else if (res.status === "denied") setFeedback(res.snapshot.isNativeAndroid ? isHi ? "यह अनुमति फ़ोन सेटिंग्स से ब्लॉक है। कृपया \"सेटिंग्स खोलें\" पर टैप करें।" : "Permission is blocked by Android. Tap Open Settings to enable it." : isHi ? "ब्राउज़र में अनुमति ब्लॉक है। एड्रेस बार की साइट सेटिंग्स से इसे चालू करें।" : "Permission is blocked in browser site settings. Allow it from your browser address bar.");
		} finally {
			setRequestingKey(null);
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: `bg-white border border-slate-200 rounded-xl p-5 space-y-4 ${className}`,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-start justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-start gap-2.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "h-9 w-9 rounded-lg bg-orange-50 border border-orange-200 text-[#EA580C] flex items-center justify-center shrink-0",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersHorizontal, { className: "w-4 h-4" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-display font-bold text-slate-900 text-base",
							children: isHi ? "ऐप और डिवाइस अनुमतियां" : "App & Device Permissions"
						}), snapshot && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[10px] font-semibold uppercase tracking-wide text-slate-600",
							children: snapshot.isNativeAndroid ? "Android APK" : "Web Browser"
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-500 mt-0.5",
						children: isHi ? "नोटिफिकेशन, कैमरा, मीडिया, माइक और GPS स्थिति देखें और तुरंत सक्षम करें।" : "Inspect and grant OS permissions for notifications, camera, gallery, voice chat, and Near Me."
					})] })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => void refresh(),
						className: "min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "रिफ्रेश" : "Refresh" })]
					}), snapshot?.isNativeAndroid && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => void openAppSettings(),
						className: "min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "फ़ोन सेटिंग्स" : "App Settings" })]
					})]
				})]
			}),
			feedback && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2",
				children: feedback
			}),
			loading || !snapshot ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "py-6 flex items-center justify-center gap-2 text-xs text-slate-500",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-4 h-4 animate-spin text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "अनुमति स्थिति जांच रहे हैं..." : "Checking device permissions..." })]
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden",
				children: PERMISSION_ITEMS.map((item) => {
					const Icon = item.icon;
					const status = snapshot.statuses[item.key];
					const badge = getStatusBadge(status, item.key, snapshot.locationServicesEnabled, isHi);
					const busy = requestingKey === item.key;
					const gpsNeedsEnable = item.key === "location" && status === "granted" && !snapshot.locationServicesEnabled;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "px-4 py-3 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start gap-3 min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0 mt-0.5",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "w-4 h-4" })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-sm font-semibold text-slate-900",
										children: isHi ? item.titleHi : item.title
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: `px-2 py-0.5 rounded-md border text-[11px] font-semibold ${badge.className}`,
										children: badge.label
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-500 mt-0.5",
									children: isHi ? item.usageHi : item.usage
								})]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex items-center gap-2 shrink-0 self-end sm:self-center",
							children: gpsNeedsEnable && snapshot.isNativeAndroid ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => void openLocationSettings(),
								className: "min-h-[34px] px-3 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold",
								children: isHi ? "GPS चालू करें" : "Turn On GPS"
							}) : status === "granted" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 px-2 py-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "सक्रिय" : "Active" })]
							}) : status === "denied" && snapshot.isNativeAndroid ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => void openAppSettings(),
								className: "min-h-[34px] px-3 py-1 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold",
								children: isHi ? "सेटिंग्स खोलें" : "Open Settings"
							}) : status === "unsupported" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs text-slate-400 px-2",
								children: isHi ? "असमर्थित" : "Unsupported"
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: busy,
								onClick: () => void handleRequest(item.key),
								className: "min-h-[34px] inline-flex items-center gap-1.5 px-3.5 py-1 rounded-lg bg-[#EA580C] hover:bg-orange-700 text-white text-xs font-semibold disabled:opacity-60",
								children: [busy ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3.5 h-3.5 animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "अनुमति दें" : "Allow" })]
							})
						})]
					}, item.key);
				})
			})
		]
	});
}
export { AppPermissionsPanel as t };
