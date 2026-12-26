import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, A as Trees, Dr as Dumbbell, Ir as Copy, Pi as BadgeCheck, Q as SlidersHorizontal, Wn as House, a as X, at as Shield, bi as Bus, c as Waves, h as Users, hi as Calendar, ht as Search, ji as BedDouble, li as Check, lt as Share2, m as Utensils, mn as MapPin, nr as GraduationCap, ot as ShieldCheck, qn as HeartPulse, qr as ClipboardList, rr as GitCompare, sr as Funnel, wi as Bookmark, xi as Building2, zi as ArrowRight, zn as IndianRupee } from "./icons-vendor-BrH_wgPl.js";
import { r as Link, t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
import { A as EmptyState, Ar as OfflineState, F as ImagePlaceholder, G as useNearMePreference, H as isNearMeActivePref, K as useNearMeRanked, Mr as useUndoToast, Mt as academyService, Qt as require_browser, U as matchesPreferredCity, V as renderCardSportGlyph, W as setPreferredCity, X as formatDistanceKm, d as Modal, ft as useAcademiesListQuery, j as CardGridSkeleton, jr as ErrorState, jt as FeedbackBanner, kt as useOnlineStatus, pt as useAcademyBookmarksQuery, vt as useMyAcademiesQuery, yt as useMyAcademySummaryQuery } from "./index-DPk2Ckn0.js";
import { t as BookTrialModal } from "./BookTrialModal-CJpvNZkH.js";
import { n as useQueryClient } from "./QueryClientProvider-DWxwSZOq.js";
import { p as extractApiError, y as resolveApiMediaUrl } from "./httpClient-DDeKIgOY.js";
import { c as useScrollRestoration, t as useAuth } from "./useAuth-GOldhoGN.js";
import { n as SPORT_OPTIONS } from "./sports-lzkNNMOk.js";
import { t as buildAcademyUrl } from "./shareUrl-DbZ8Pzn8.js";
import { t as buildAcademyMapUrl } from "./mapLink-8yATPT85.js";
import { r as queryKeys } from "./queryKeys-soaF7rxF.js";
import { t as useViewerScope } from "./useAuthScope-DJGmB7Di.js";
import { n as useLanguage } from "./LanguageContext-Db6ZSFJJ.js";
import { n as useCustomerTheme } from "./CustomerThemeContext-B71lyaxd.js";
// src/assets/images/academies_building_hero_1797838148771.jpg
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_browser = /* @__PURE__ */ __toESM(require_browser(), 1);
var academies_building_hero_1797838148771_default = "/assets/academies_building_hero_1797838148771-mGdHeWuX.jpg";
// src/pages/customer/AcademyDirectoryPage.tsx
var import_jsx_runtime = require_jsx_runtime();
var FACILITY_FILTERS = [
	{
		key: "gymFitnessArea",
		label: "Gym",
		labelHi: "जिम",
		icon: Dumbbell
	},
	{
		key: "indoorTrainingArea",
		label: "Indoor",
		labelHi: "इंडोर हॉल",
		icon: House
	},
	{
		key: "outdoorGround",
		label: "Outdoor Ground",
		shortLabel: "Ground",
		labelHi: "ग्राउंड",
		icon: Trees
	},
	{
		key: "swimmingPool",
		label: "Pool",
		labelHi: "पूल",
		icon: Waves
	},
	{
		key: "medicalFirstAid",
		label: "Medical Aid",
		shortLabel: "Medical",
		labelHi: "मेडिकल",
		icon: HeartPulse
	},
	{
		key: "transportAvailable",
		label: "Transport",
		labelHi: "परिवहन",
		icon: Bus
	},
	{
		key: "foodAvailable",
		label: "Mess / Food",
		shortLabel: "Mess",
		labelHi: "मेस",
		icon: Utensils
	},
	{
		key: "equipmentProvided",
		label: "Equipment",
		labelHi: "उपकरण",
		icon: Shield
	}
];
function formatAcademyFeeSummary(ac, isHi = false) {
	const customSports = (ac.sports || []).filter((sp) => sp && (sp.feeMode === "exact" || sp.feeMode === "starting") && (sp.monthlyFee !== null && sp.monthlyFee !== void 0 ? true : sp.annualFee !== null && sp.annualFee !== void 0));
	const f = ac.feeDetails;
	const fromPrefix = isHi ? "शुरुआत " : "From ";
	const moUnit = isHi ? "/माह" : "/mo";
	const yrUnit = isHi ? "/वर्ष" : "/yr";
	const contactText = isHi ? "फीस के लिए संपर्क करें" : "Contact for Fees";
	if ((!f || f.feeDisplayMode === "contact") && customSports.length > 0) {
		const minMonthly = customSports.map((s) => s.monthlyFee).filter((v) => typeof v === "number" && v >= 0);
		if (minMonthly.length > 0) return `${fromPrefix}₹${Math.min(...minMonthly).toLocaleString("en-IN")}${moUnit}`;
		const minAnnual = customSports.map((s) => s.annualFee).filter((v) => typeof v === "number" && v >= 0);
		if (minAnnual.length > 0) return `${fromPrefix}₹${Math.min(...minAnnual).toLocaleString("en-IN")}${yrUnit}`;
	}
	if (!f || f.feeDisplayMode === "contact") return contactText;
	const suffix = customSports.length > 0 ? isHi ? " (खेल अनुसार)" : " (Game-wise)" : "";
	if (f.monthlyFee !== null && f.monthlyFee !== void 0) return `${f.feeDisplayMode === "starting" ? fromPrefix : ""}₹${f.monthlyFee.toLocaleString("en-IN")}${moUnit}${suffix}`;
	if (f.annualFee !== null && f.annualFee !== void 0) return `${f.feeDisplayMode === "starting" ? fromPrefix : ""}₹${f.annualFee.toLocaleString("en-IN")}${yrUnit}${suffix}`;
	return contactText;
}
function AcademyDirectoryPage() {
	const { language } = useLanguage();
	const isHi = language === "hi";
	const { isDarkArena } = useCustomerTheme();
	const isOnline = useOnlineStatus();
	const { customerUser } = useAuth();
	const { customerScope } = useViewerScope();
	const qc = useQueryClient();
	const { showUndoToast } = useUndoToast();
	const [page, setPage] = (0, import_react.useState)(1);
	const [mutationError, setMutationError] = (0, import_react.useState)(null);
	const [savedOnly, setSavedOnly] = (0, import_react.useState)(false);
	const [trialAcademy, setTrialAcademy] = (0, import_react.useState)(null);
	const [trialNotice, setTrialNotice] = (0, import_react.useState)(null);
	const [showFilters, setShowFilters] = (0, import_react.useState)(false);
	const [search, setSearch] = (0, import_react.useState)("");
	const [sport, setSport] = (0, import_react.useState)("");
	const [city, setCity] = (0, import_react.useState)("");
	const [stateFilter, setStateFilter] = (0, import_react.useState)("");
	const [hostelOnly, setHostelOnly] = (0, import_react.useState)(false);
	const [admissionOpenOnly, setAdmissionOpenOnly] = (0, import_react.useState)(false);
	const [genderBatch, setGenderBatch] = (0, import_react.useState)("");
	const [ageGroup, setAgeGroup] = (0, import_react.useState)("");
	const [level, setLevel] = (0, import_react.useState)("");
	const [maxFee, setMaxFee] = (0, import_react.useState)("");
	const [selectedFacilities, setSelectedFacilities] = (0, import_react.useState)([]);
	const [sort, setSort] = (0, import_react.useState)("recent");
	const nearMePref = useNearMePreference();
	const isNearMeActive = isNearMeActivePref(nearMePref);
	const [compareIds, setCompareIds] = (0, import_react.useState)([]);
	const [compareOpen, setCompareOpen] = (0, import_react.useState)(false);
	const [shareAcademy, setShareAcademy] = (0, import_react.useState)(null);
	const [shareQrUrl, setShareQrUrl] = (0, import_react.useState)("");
	const [copiedLink, setCopiedLink] = (0, import_react.useState)(false);
	const summaryQuery = useMyAcademySummaryQuery(Boolean(customerUser));
	const myAcademiesQuery = useMyAcademiesQuery(Boolean(customerUser));
	const bookmarksQuery = useAcademyBookmarksQuery(Boolean(customerUser));
	const academiesQuery = useAcademiesListQuery({
		...search.trim() ? { search: search.trim() } : {},
		...sport ? { sport } : {},
		...city.trim() ? { city: city.trim() } : {},
		...stateFilter.trim() ? { state: stateFilter.trim() } : {},
		...hostelOnly ? { hostel: true } : {},
		...admissionOpenOnly ? { admissionOpen: true } : {},
		...genderBatch ? { genderBatch } : {},
		...ageGroup.trim() ? { ageGroup: ageGroup.trim() } : {},
		...level ? { level } : {},
		...maxFee.trim() && Number(maxFee) > 0 ? { maxFee: Number(maxFee) } : {},
		...selectedFacilities.length ? { facilities: selectedFacilities } : {},
		sort,
		page: isNearMeActive ? 1 : page,
		limit: isNearMeActive ? 48 : 18
	});
	const academies = academiesQuery.data?.academies || [];
	const total = academiesQuery.data?.total || 0;
	const totalPages = academiesQuery.data?.totalPages || 1;
	const loading = academiesQuery.isPending && !academiesQuery.data;
	const error = mutationError || (academiesQuery.isError ? extractApiError(academiesQuery.error, isHi ? "स्पोर्ट्स अकादमियां लोड नहीं हो सकीं।" : "Unable to load sports academies.") : null);
	const setError = setMutationError;
	const ownedSummary = {
		ownedCount: customerUser ? summaryQuery.data?.ownedCount || 0 : 0,
		unreadEnquiries: customerUser ? summaryQuery.data?.unreadEnquiries || 0 : 0
	};
	const myAcademies = customerUser ? myAcademiesQuery.data || [] : [];
	const bookmarkedIds = customerUser ? bookmarksQuery.data || [] : [];
	useScrollRestoration(`academies:${sort}:${sport}:${page}`, { ready: !loading });
	(0, import_react.useEffect)(() => {
		if (!shareAcademy) {
			setShareQrUrl("");
			return;
		}
		const url = buildAcademyUrl(shareAcademy.id);
		import_browser.toDataURL(url, {
			width: 240,
			margin: 1
		}).then((img) => setShareQrUrl(img)).catch(() => setShareQrUrl(""));
	}, [shareAcademy]);
	const baseAcademies = (0, import_react.useMemo)(() => !savedOnly ? academies : academies.filter((ac) => bookmarkedIds.includes(ac.id)), [
		academies,
		savedOnly,
		bookmarkedIds
	]);
	const displayedEntries = useNearMeRanked(baseAcademies, nearMePref, (ac) => ({
		lat: ac.latitude ?? null,
		lng: ac.longitude ?? null,
		googleMapsUrl: ac.googleMapsUrl ?? null,
		locationText: [ac.city, ac.state].filter(Boolean).join(", ")
	})).ranked;
	const compareAcademies = (0, import_react.useMemo)(() => academies.filter((a) => compareIds.includes(a.id)), [academies, compareIds]);
	const activeFilterCount = [
		sport,
		city.trim(),
		stateFilter.trim(),
		genderBatch,
		ageGroup.trim(),
		level,
		maxFee.trim(),
		hostelOnly ? "1" : "",
		admissionOpenOnly ? "1" : "",
		savedOnly ? "1" : ""
	].filter(Boolean).length + selectedFacilities.length;
	const handleToggleBookmark = async (academyId) => {
		if (!customerUser) {
			setMutationError(isHi ? "अकादमियों को बुकमार्क करने के लिए साइन इन करें।" : "Please sign in to bookmark academies.");
			return;
		}
		try {
			setMutationError(null);
			const res = await academyService.toggleBookmark(academyId);
			qc.setQueryData(queryKeys.academyBookmarks(customerScope), (prev = []) => res.bookmarked ? Array.from(/* @__PURE__ */ new Set([...prev, academyId])) : prev.filter((id) => id !== academyId));
			qc.invalidateQueries({ queryKey: ["savedHub"] });
			if (!res.bookmarked) showUndoToast({
				message: isHi ? "अकादमी बुकमार्क हटाया गया।" : "Removed academy bookmark.",
				onUndo: async () => {
					await handleToggleBookmark(academyId);
				}
			});
		} catch (err) {
			setMutationError(extractApiError(err, isHi ? "बुकमार्क अपडेट नहीं हो सका।" : "Unable to update bookmark."));
		}
	};
	const toggleCompare = (academyId) => {
		setCompareIds((prev) => {
			if (prev.includes(academyId)) return prev.filter((id) => id !== academyId);
			if (prev.length >= 3) {
				setError(isHi ? "आप एक साथ अधिकतम 3 अकादमियों की तुलना कर सकते हैं।" : "You can compare up to 3 academies at a time.");
				return prev;
			}
			return [...prev, academyId];
		});
	};
	const clearFilters = () => {
		setSearch("");
		setSport("");
		setCity("");
		setStateFilter("");
		setHostelOnly(false);
		setAdmissionOpenOnly(false);
		setGenderBatch("");
		setAgeGroup("");
		setLevel("");
		setMaxFee("");
		setSelectedFacilities([]);
		setSavedOnly(false);
		setPage(1);
	};
	const inputSurface = isDarkArena ? "bg-[#0F172A] border-white/15 text-slate-100 placeholder:text-slate-400" : "bg-white border-slate-200 text-slate-800 placeholder:text-slate-400";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "relative w-full mx-auto px-3 sm:px-5 lg:px-8 pt-2 sm:pt-3 pb-24 space-y-3.5 sm:space-y-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "relative rounded-[22px] overflow-hidden bg-[#071126] min-h-[250px] sm:min-h-[270px] flex items-center shadow-lg shadow-slate-950/15",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
						src: academies_building_hero_1797838148771_default,
						alt: isHi ? "MaidanLive Academy भवन" : "MaidanLive Academy training campus building",
						referrerPolicy: "no-referrer",
						className: "absolute inset-0 w-full h-full object-cover object-right sm:object-[78%_42%]"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						"aria-hidden": "true",
						className: "absolute inset-0 pointer-events-none",
						style: { background: "linear-gradient(100deg, rgba(7,17,38,0.97) 0%, rgba(7,17,38,0.88) 42%, rgba(7,17,38,0.42) 70%, rgba(7,17,38,0.12) 100%)" }
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						"aria-hidden": "true",
						className: "absolute -bottom-8 -right-8 w-44 h-44 pointer-events-none opacity-85",
						style: {
							background: "linear-gradient(135deg, transparent 42%, rgba(255,107,0,0.45) 68%, rgba(255,122,0,0.95) 100%)",
							clipPath: "polygon(100% 18%, 100% 100%, 15% 100%)"
						}
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative z-10 w-full p-4 sm:p-7 space-y-3.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.14em] text-emerald-400",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(GraduationCap, { className: "w-4 h-4 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "प्रशिक्षण केंद्र" : "Training Centers" })]
								}), (ownedSummary.ownedCount > 0 || myAcademies.length > 0) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
									to: "/my-academy",
									className: "inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-extrabold shadow-md shadow-emerald-950/35 whitespace-nowrap shrink-0 active:scale-95 transition-all",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Building2, { className: "w-4 h-4 shrink-0" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "मेरी अकादमी" : "My Academy" }),
										ownedSummary.unreadEnquiries > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "px-1.5 py-0.5 rounded-full bg-white text-emerald-700 text-[10px] font-extrabold tabular-nums leading-none",
											children: ownedSummary.unreadEnquiries
										})
									]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "max-w-lg space-y-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
									className: "font-display text-[28px] sm:text-4xl font-extrabold italic tracking-tight text-white leading-[1.05] text-balance",
									children: isHi ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: ["स्पोर्ट्स अकादमी", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "block text-[#FF7A00]",
										children: "निर्देशिका"
									})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: ["Sports Academy", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "block text-[#FF7A00]",
										children: "Directory"
									})] })
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[12.5px] sm:text-sm text-slate-200/95 leading-snug max-w-[290px] sm:max-w-md",
									children: isHi ? "भारत भर की सत्यापित खेल अकादमियां — खेल, हॉस्टल, बैच और सुविधाओं के आधार पर खोजें व सीधे पूछताछ करें।" : "Find verified sports academies across India — filter by sport, hostel, batches, facilities, and enquire directly."
								})]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 sm:gap-2.5 pt-1 max-w-2xl",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl bg-[#0B162C]/80 backdrop-blur-md border border-white/20 px-3 py-2.5 inline-flex items-center gap-2 text-[11.5px] sm:text-xs font-bold text-white min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "w-4 h-4 text-[#FF8A33] shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "truncate",
										children: isHi ? "सत्यापित" : "Verified"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl bg-[#0B162C]/80 backdrop-blur-md border border-white/20 px-3 py-2.5 inline-flex items-center gap-2 text-[11.5px] sm:text-xs font-bold text-white min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(GraduationCap, { className: "w-4 h-4 text-[#FF8A33] shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "truncate leading-tight",
										children: isHi ? "प्रो प्रशिक्षण" : "Professional Training"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl bg-[#0B162C]/80 backdrop-blur-md border border-white/20 px-3 py-2.5 inline-flex items-center gap-2 text-[11.5px] sm:text-xs font-bold text-white min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BedDouble, { className: "w-4 h-4 text-[#FF8A33] shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "truncate leading-tight",
										children: isHi ? "हॉस्टल सुविधा" : "Hostel Facility"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl bg-[#0B162C]/80 backdrop-blur-md border border-white/20 px-3 py-2.5 inline-flex items-center gap-2 text-[11.5px] sm:text-xs font-bold text-white min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "w-4 h-4 text-[#FF8A33] shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "truncate leading-tight",
										children: isHi ? "प्रमाणित कोच" : "Certified Coaches"
									})]
								})
							]
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-2.5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "relative flex-1 min-w-0",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "search",
							value: search,
							onChange: (e) => {
								setSearch(e.target.value);
								setPage(1);
							},
							placeholder: isHi ? "अकादमी का नाम, शहर या खेल खोजें..." : "Search academy name, city, or sport...",
							"aria-label": isHi ? "अकादमी का नाम, शहर या खेल खोजें" : "Search academy name, city, or sport",
							className: `w-full min-h-[44px] pl-10 pr-9 rounded-full border text-sm focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 focus:border-[#FF6B00] transition ${isDarkArena ? "bg-[#111827] border-white/10 text-white placeholder:text-slate-400" : "bg-[#F3F5F8] border-slate-200/80 text-slate-900 placeholder:text-slate-400"}`
						}),
						search && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => {
								setSearch("");
								setPage(1);
							},
							"aria-label": isHi ? "खोज साफ़ करें" : "Clear search",
							className: `absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center transition-colors ${isDarkArena ? "text-slate-400 hover:text-white" : "text-slate-400 hover:text-slate-700"}`,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-4 h-4" })
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					"aria-expanded": showFilters,
					onClick: () => setShowFilters((v) => !v),
					className: "min-h-[44px] px-4 rounded-full bg-[#FF6B00] hover:bg-[#EA580C] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 shrink-0 shadow-md shadow-orange-600/25 transition-all active:scale-95",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersHorizontal, { className: "w-4 h-4 shrink-0" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "फ़िल्टर" : "Filter" }),
						activeFilterCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "min-w-[18px] h-[18px] px-1 rounded-full bg-white text-[#EA580C] text-[10px] font-extrabold font-mono inline-flex items-center justify-center leading-none",
							children: activeFilterCount
						})
					]
				})]
			}),
			showFilters && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				"aria-label": isHi ? "अकादमी फ़िल्टर" : "Filter Academies",
				className: `rounded-2xl border p-4 sm:p-5 space-y-4 shadow-sm ${isDarkArena ? "bg-[#111827] border-[#FF6B00]/55 text-slate-100" : "bg-white border-[#FF6B00]/50 text-slate-900"}`,
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
							className: "inline-flex items-center gap-1.5 font-display text-sm sm:text-base font-extrabold",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Funnel, { className: "w-4 h-4 text-[#FF6B00]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "अकादमी फ़िल्टर करें" : "Filter Academies" })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: clearFilters,
							className: "text-xs font-bold text-red-500 hover:text-red-600 inline-flex items-center gap-1 transition-colors",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "सभी हटाएं" : "Clear All" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-3.5 h-3.5" })]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 sm:grid-cols-2 gap-2.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: sport,
								onChange: (e) => {
									setSport(e.target.value);
									setPage(1);
								},
								"aria-label": isHi ? "खेल चुनें" : "Select sport",
								className: `min-h-[42px] px-3 py-2 text-xs sm:text-sm font-semibold border rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 focus:border-[#FF6B00] ${inputSurface}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "",
									children: isHi ? "सभी खेल" : "All Sports"
								}), SPORT_OPTIONS.map((sp) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: sp,
									children: sp
								}, sp))]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: sort,
								onChange: (e) => setSort(e.target.value),
								"aria-label": isHi ? "क्रम चुनें" : "Sort academies",
								className: `min-h-[42px] px-3 py-2 text-xs sm:text-sm font-semibold border rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 focus:border-[#FF6B00] ${inputSurface}`,
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "recent",
										children: isHi ? "हाल ही में जोड़ी गईं" : "Recently Added"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "alpha",
										children: isHi ? "A–Z क्रम" : "Name (A–Z)"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "location",
										children: isHi ? "स्थान" : "Location"
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								value: city,
								onChange: (e) => {
									const val = e.target.value;
									setCity(val);
									if (val.trim()) setPreferredCity(val.trim());
									setPage(1);
								},
								placeholder: isHi ? "शहर (जैसे पुणे)" : "City (e.g., Pune)",
								className: `min-h-[42px] px-3 py-2 text-xs sm:text-sm border rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 focus:border-[#FF6B00] ${inputSurface}`
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								value: stateFilter,
								onChange: (e) => {
									setStateFilter(e.target.value);
									setPage(1);
								},
								placeholder: isHi ? "राज्य (जैसे हरियाणा)" : "State (e.g., Haryana)",
								className: `min-h-[42px] px-3 py-2 text-xs sm:text-sm border rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 focus:border-[#FF6B00] ${inputSurface}`
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: genderBatch,
								onChange: (e) => setGenderBatch(e.target.value),
								className: `min-h-[42px] px-3 py-2 text-xs sm:text-sm font-semibold border rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 focus:border-[#FF6B00] ${inputSurface}`,
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "",
										children: isHi ? "सभी जेंडर बैच" : "All Gender Batches"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "Boys",
										children: isHi ? "लड़के (Boys)" : "Boys"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "Girls",
										children: isHi ? "लड़कियां (Girls)" : "Girls"
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: level,
								onChange: (e) => setLevel(e.target.value),
								className: `min-h-[42px] px-3 py-2 text-xs sm:text-sm font-semibold border rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 focus:border-[#FF6B00] ${inputSurface}`,
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "",
										children: isHi ? "सभी कौशल स्तर" : "All Skill Levels"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "Beginner",
										children: isHi ? "शुरुआती (Beginner)" : "Beginner"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "Intermediate",
										children: isHi ? "मध्यम (Intermediate)" : "Intermediate"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "Advanced",
										children: isHi ? "उन्नत (Advanced)" : "Advanced"
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								value: ageGroup,
								onChange: (e) => setAgeGroup(e.target.value),
								placeholder: isHi ? "आयु वर्ग (जैसे U-16)" : "Age Group (e.g., U-16)",
								className: `min-h-[42px] px-3 py-2 text-xs sm:text-sm border rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 focus:border-[#FF6B00] ${inputSurface}`
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "number",
								value: maxFee,
								onChange: (e) => setMaxFee(e.target.value),
								placeholder: isHi ? "अधिकतम मासिक शुल्क (₹)" : "Max Monthly Fee (₹)",
								className: `min-h-[42px] px-3 py-2 text-xs sm:text-sm border rounded-xl focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 focus:border-[#FF6B00] ${inputSurface}`
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: `min-h-[42px] px-3 py-2 rounded-xl border flex items-center gap-2 text-xs sm:text-sm font-semibold cursor-pointer transition-colors ${hostelOnly ? isDarkArena ? "bg-[#FF6B00]/15 border-[#FF6B00] text-[#FF8A33]" : "bg-orange-50 border-[#FF6B00]/60 text-[#EA580C]" : isDarkArena ? "bg-[#0F172A] border-white/15 text-slate-200 hover:border-white/25" : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"}`,
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: hostelOnly,
										onChange: (e) => setHostelOnly(e.target.checked),
										className: "accent-[#FF6B00] w-4 h-4 shrink-0"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BedDouble, { className: "w-4 h-4 text-slate-400 shrink-0" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "हॉस्टल उपलब्ध" : "Hostel Available" })
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: `min-h-[42px] px-3 py-2 rounded-xl border flex items-center gap-2 text-xs sm:text-sm font-semibold cursor-pointer transition-colors ${admissionOpenOnly ? isDarkArena ? "bg-[#FF6B00]/15 border-[#FF6B00] text-[#FF8A33]" : "bg-orange-50 border-[#FF6B00]/60 text-[#EA580C]" : isDarkArena ? "bg-[#0F172A] border-white/15 text-slate-200 hover:border-white/25" : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"}`,
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: admissionOpenOnly,
										onChange: (e) => setAdmissionOpenOnly(e.target.checked),
										className: "accent-[#FF6B00] w-4 h-4 shrink-0"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ClipboardList, { className: "w-4 h-4 text-slate-400 shrink-0" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "केवल प्रवेश खुले" : "Admissions Open Only" })
								]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-2 pt-1",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: `text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-1 mr-1 ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Funnel, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "सुविधाएं:" : "Facilities:" })]
							}),
							FACILITY_FILTERS.map((fac) => {
								const active = selectedFacilities.includes(fac.key);
								const Icon = fac.icon;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setSelectedFacilities((prev) => active ? prev.filter((k) => k !== fac.key) : [...prev, fac.key]),
									className: `min-h-[34px] px-3 py-1 rounded-full border text-xs font-semibold inline-flex items-center gap-1.5 transition-all active:scale-95 ${active ? isDarkArena ? "bg-[#FF6B00]/20 border-[#FF6B00] text-[#FF8A33]" : "bg-orange-50 border-[#FF6B00] text-[#EA580C]" : isDarkArena ? "bg-[#0F172A] border-white/15 text-slate-300 hover:border-white/30" : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "w-3.5 h-3.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? fac.labelHi : fac.label })]
								}, fac.key);
							}),
							customerUser && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								"aria-pressed": savedOnly,
								onClick: () => setSavedOnly((v) => !v),
								className: `min-h-[34px] px-3 py-1 rounded-full border text-xs font-semibold inline-flex items-center gap-1.5 transition-all active:scale-95 ${savedOnly ? isDarkArena ? "bg-amber-500/20 border-amber-400 text-amber-300" : "bg-amber-50 border-amber-400 text-amber-700" : isDarkArena ? "bg-[#0F172A] border-white/15 text-slate-300 hover:border-white/30" : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bookmark, { className: `w-3.5 h-3.5 ${savedOnly ? "fill-current" : ""}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? `सहेजी गईं (${bookmarkedIds.length})` : `Saved (${bookmarkedIds.length})` })]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => setShowFilters(false),
						className: "w-full min-h-[44px] rounded-full bg-[#FF6B00] hover:bg-[#EA580C] text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-md shadow-orange-600/25 transition-all active:scale-[0.99]",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "w-4 h-4 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "tabular-nums",
							children: isHi ? `परिणाम देखें (${displayedEntries.length})` : `Show Results (${displayedEntries.length})`
						})]
					})
				]
			}),
			compareIds.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "bg-gradient-to-r from-slate-900 to-slate-800 text-white rounded-2xl px-3.5 py-3 flex flex-wrap items-center justify-between gap-2.5 shadow-lg shadow-slate-950/20 border border-white/10",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 text-xs sm:text-sm",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(GitCompare, { className: "w-4 h-4 text-emerald-400 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
						"तुलना के लिए ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: compareIds.length }),
						" / 3 अकादमियां चुनी गईं"
					] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: compareIds.length }), " of 3 academies selected to compare side-by-side"] }) })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-1.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => setCompareIds([]),
						className: "px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-xs font-bold transition-all active:scale-[.97]",
						children: isHi ? "हटाएं" : "Clear"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						disabled: compareIds.length < 2,
						onClick: () => setCompareOpen(true),
						className: "px-3.5 py-1.5 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold disabled:opacity-50 transition-all active:scale-[.97]",
						children: isHi ? `तुलना करें (${compareIds.length})` : `Compare (${compareIds.length})`
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
				type: "error",
				message: error,
				onDismiss: () => setError(null)
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
				type: "success",
				message: trialNotice,
				onDismiss: () => setTrialNotice(null)
			}),
			loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardGridSkeleton, { count: 6 }) : !isOnline && displayedEntries.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(OfflineState, { onRetry: () => setPage((p) => p) }) : error && displayedEntries.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ErrorState, {
				message: error,
				onRetry: () => setPage((p) => p)
			}) : displayedEntries.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
				variant: "teams",
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Building2, { className: "w-6 h-6" }),
				title: isHi ? "कोई सत्यापित अकादमी नहीं मिली" : "No verified academies found",
				description: isHi ? "स्थान या खेल फ़िल्टर बदलकर देखें।" : "Try broadening your location or sport filters."
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "space-y-3.5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
							className: `font-display text-base sm:text-lg font-extrabold inline-flex items-center gap-2 ${isDarkArena ? "text-white" : "text-slate-900"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BadgeCheck, { className: "w-5 h-5 text-emerald-500 fill-emerald-500/15 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "tabular-nums",
								children: [
									isHi ? "सत्यापित अकादमियां" : "Verified Academies",
									" (",
									savedOnly ? displayedEntries.length : total,
									")"
								]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "inline-flex items-center gap-1.5 text-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: isDarkArena ? "text-slate-400" : "text-slate-500",
								children: isHi ? "क्रम:" : "Sort:"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: sort,
								onChange: (e) => setSort(e.target.value),
								"aria-label": isHi ? "क्रम चुनें" : "Sort academies",
								className: `bg-transparent font-bold focus:outline-none cursor-pointer pr-1 ${isDarkArena ? "text-white" : "text-slate-900"}`,
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "recent",
										className: "text-slate-900 bg-white",
										children: isHi ? "हाल ही में" : "Recently Added"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "alpha",
										className: "text-slate-900 bg-white",
										children: isHi ? "A–Z" : "A–Z"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "location",
										className: "text-slate-900 bg-white",
										children: isHi ? "स्थान" : "Location"
									})
								]
							})]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-1 lg:grid-cols-2 gap-3.5",
						children: displayedEntries.map(({ item: ac, distanceKm }) => {
							const coverSrc = resolveApiMediaUrl(ac.coverImageUrl || ac.images?.[0]?.url || ac.logoUrl || "");
							const isBookmarked = bookmarkedIds.includes(ac.id);
							const isCompared = compareIds.includes(ac.id);
							const distanceBadge = distanceKm !== null ? isHi ? `${formatDistanceKm(distanceKm)} दूर` : `${formatDistanceKm(distanceKm)} away` : nearMePref.city && matchesPreferredCity(`${ac.city || ""} ${ac.state || ""}`, nearMePref.city) ? isHi ? "आपके पास" : "Near You" : "";
							const activeFacilities = [...ac.facilities?.hostelAvailable ? [{
								key: "hostel",
								label: isHi ? "हॉस्टल" : "Hostel",
								icon: BedDouble
							}] : [], ...FACILITY_FILTERS.filter((f) => Boolean(ac.facilities?.[f.key])).map((f) => ({
								key: f.key,
								label: isHi ? f.labelHi : f.shortLabel || f.label,
								icon: f.icon
							}))];
							const visibleFacilities = activeFacilities.slice(0, 3);
							const extraFacilitiesCount = Math.max(0, activeFacilities.length - visibleFacilities.length);
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
								className: `group rounded-2xl border overflow-hidden transition-all duration-200 hover:-translate-y-0.5 ${isDarkArena ? "bg-[#111827] border-white/10 hover:border-[#FF6B00]/50 shadow-lg shadow-black/25" : "bg-white border-slate-200/90 hover:border-[#FF6B00]/45 shadow-sm hover:shadow-md"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-3 sm:p-3.5 flex items-start gap-3 sm:gap-3.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
										to: `/academies/${ac.id}`,
										className: `w-[88px] h-[88px] sm:w-[104px] sm:h-[104px] rounded-xl overflow-hidden border bg-[#0B1020] shrink-0 ${isDarkArena ? "border-white/10" : "border-slate-200/70"}`,
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ImagePlaceholder, {
											src: coverSrc,
											alt: ac.name,
											variant: "tournament",
											className: "w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
										})
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0 flex-1 space-y-2",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-start justify-between gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "min-w-0 space-y-0.5",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
														to: `/academies/${ac.id}`,
														className: "inline-flex items-center gap-1.5 min-w-0 max-w-full",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
															className: `font-display text-[15px] sm:text-base font-extrabold truncate group-hover:text-[#FF6B00] transition-colors ${isDarkArena ? "text-white" : "text-slate-900"}`,
															children: ac.name
														}), ac.approvalStatus === "APPROVED" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BadgeCheck, {
															"aria-label": isHi ? "सत्यापित अकादमी" : "Verified academy",
															className: "w-4 h-4 text-[#FF6B00] shrink-0 fill-[#FF6B00]/15"
														})]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
														href: buildAcademyMapUrl(ac),
														target: "_blank",
														rel: "noopener noreferrer",
														className: `inline-flex items-center gap-1 text-xs hover:text-[#FF6B00] hover:underline max-w-full truncate ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
														children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "w-3.5 h-3.5 text-slate-400 shrink-0" }),
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "truncate",
																children: [ac.city, ac.state].filter(Boolean).join(", ")
															}),
															distanceBadge && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																className: "text-emerald-600 font-bold tabular-nums shrink-0",
																children: ["· ", distanceBadge]
															})
														]
													})]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => void handleToggleBookmark(ac.id),
													"aria-pressed": isBookmarked,
													"aria-label": isBookmarked ? isHi ? "बुकमार्क हटाएं" : "Remove bookmark" : isHi ? "अकादमी बुकमार्क करें" : "Bookmark academy",
													className: `w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-all active:scale-95 ${isBookmarked ? isDarkArena ? "bg-[#FF6B00]/20 text-[#FF8A33]" : "bg-orange-50 text-[#FF6B00]" : isDarkArena ? "text-slate-400 hover:text-white hover:bg-white/10" : "text-slate-500 hover:text-slate-900 hover:bg-slate-100"}`,
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bookmark, { className: `w-[18px] h-[18px] ${isBookmarked ? "fill-current" : ""}` })
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "flex flex-wrap items-center gap-1.5",
												children: (ac.sports || []).length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [(ac.sports || []).slice(0, 3).map((sp, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: `inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10.5px] font-bold ${isDarkArena ? "bg-white/5 border-white/10 text-slate-200" : "bg-slate-50 border-slate-200 text-slate-700"}`,
													children: [renderCardSportGlyph(sp.sportName), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: sp.sportName })]
												}, `${sp.sportName}-${i}`)), (ac.sports || []).length > 3 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: `text-[10.5px] font-bold px-1.5 ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
													children: ["+", (ac.sports || []).length - 3]
												})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: `inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10.5px] font-semibold ${isDarkArena ? "bg-white/5 border-white/10 text-slate-300" : "bg-slate-50 border-slate-200 text-slate-600"}`,
													children: isHi ? "मल्टी-स्पोर्ट प्रशिक्षण" : "Multi-Sport"
												})
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center justify-between gap-2 pt-0.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: `flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-medium min-w-0 ${isDarkArena ? "text-slate-300" : "text-slate-600"}`,
													children: visibleFacilities.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [visibleFacilities.map((fac) => {
														const FacIcon = fac.icon;
														return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
															className: "inline-flex items-center gap-1",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FacIcon, { className: "w-3 h-3 text-slate-400 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: fac.label })]
														}, fac.key);
													}), extraFacilitiesCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: `px-1.5 py-0.5 rounded-full text-[10px] font-bold ${isDarkArena ? "bg-white/10 text-slate-200" : "bg-slate-100 text-slate-600"}`,
														children: [
															"+",
															extraFacilitiesCount,
															" ",
															isHi ? "अन्य" : "more"
														]
													})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: `text-[11px] font-semibold ${ac.admissionOpen ? "text-emerald-600" : "text-slate-400"}`,
														children: ac.admissionOpen ? isHi ? "प्रवेश खुले" : "Admissions Open" : isHi ? "प्रवेश बंद" : "Admissions Closed"
													})
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
													to: `/academies/${ac.id}`,
													className: `min-h-[34px] px-3 py-1 rounded-full border text-[11.5px] font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-all active:scale-95 ${isDarkArena ? "bg-[#FF6B00]/12 border-[#FF6B00]/50 text-[#FF8A33] hover:bg-[#FF6B00] hover:text-white" : "bg-orange-50/70 border-[#FF6B00]/55 text-[#EA580C] hover:bg-[#FF6B00] hover:text-white hover:border-[#FF6B00]"}`,
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "विवरण देखें" : "View Details" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "w-3 h-3" })]
												})]
											})
										]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: `px-3 sm:px-3.5 py-2 border-t flex flex-wrap items-center justify-between gap-2 text-[11px] ${isDarkArena ? "border-white/10 bg-white/[0.02] text-slate-300" : "border-slate-100 bg-slate-50/70 text-slate-600"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "inline-flex items-center gap-1 font-bold tabular-nums min-w-0 truncate",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(IndianRupee, { className: "w-3 h-3 text-emerald-500 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "truncate",
											children: formatAcademyFeeSummary(ac, isHi)
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2.5 shrink-0",
										children: [
											ac.approvalStatus === "APPROVED" && ac.admissionOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => setTrialAcademy(ac),
												className: "inline-flex items-center gap-1 font-bold text-[#FF6B00] hover:text-[#EA580C] transition-colors",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Calendar, { className: "w-3 h-3 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "ट्रायल बुक" : "Book Trial" })]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
												className: "inline-flex items-center gap-1 font-semibold cursor-pointer",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "checkbox",
													checked: isCompared,
													onChange: () => toggleCompare(ac.id),
													className: "accent-[#FF6B00] w-3.5 h-3.5"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "तुलना" : "Compare" })]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => {
													setCopiedLink(false);
													setShareAcademy(ac);
												},
												"aria-label": isHi ? "अकादमी शेयर करें" : "Share academy",
												className: `inline-flex items-center gap-1 font-semibold transition-colors ${isDarkArena ? "hover:text-white" : "hover:text-slate-900"}`,
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Share2, { className: "w-3 h-3 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "शेयर" : "Share" })]
											})
										]
									})]
								})]
							}, ac.id);
						})
					}),
					totalPages > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-center gap-3 pt-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: page <= 1,
								onClick: () => setPage((p) => Math.max(1, p - 1)),
								className: `min-h-[38px] px-4 py-1.5 rounded-full border text-xs font-bold disabled:opacity-40 active:scale-[.97] transition-all ${isDarkArena ? "bg-[#111827] border-white/15 text-white" : "bg-white border-slate-200 text-slate-800"}`,
								children: isHi ? "पिछला" : "Previous"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: `text-xs font-semibold tabular-nums ${isDarkArena ? "text-slate-300" : "text-slate-600"}`,
								children: isHi ? `पृष्ठ ${page} / ${totalPages}` : `Page ${page} of ${totalPages}`
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: page >= totalPages,
								onClick: () => setPage((p) => Math.min(totalPages, p + 1)),
								className: `min-h-[38px] px-4 py-1.5 rounded-full border text-xs font-bold disabled:opacity-40 active:scale-[.97] transition-all ${isDarkArena ? "bg-[#111827] border-white/15 text-white" : "bg-white border-slate-200 text-slate-800"}`,
								children: isHi ? "अगला" : "Next"
							})
						]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: compareOpen,
				onClose: () => setCompareOpen(false),
				title: isHi ? "स्पोर्ट्स अकादमियों की तुलना करें" : "Compare Sports Academies",
				subtitle: isHi ? "प्रोग्राम, फीस, हॉस्टल और सुविधाओं की साथ-साथ तुलना" : "Side-by-side overview of programs, fees, hostel & facilities",
				maxWidthClass: "max-w-4xl",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "overflow-x-auto",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
						className: "w-full text-sm border-collapse",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
							className: "border-b border-slate-200",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "text-left py-2 pr-4 text-xs font-bold uppercase text-slate-500",
								children: isHi ? "विवरण" : "Attribute"
							}), compareAcademies.map((ac) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "text-left py-2 px-3 font-bold text-slate-900 min-w-[180px]",
								children: ac.name
							}, ac.id))]
						}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tbody", {
							className: "divide-y divide-slate-100 text-xs",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "py-2.5 pr-4 font-semibold text-slate-600",
									children: isHi ? "स्थान" : "Location"
								}), compareAcademies.map((ac) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
									className: "py-2.5 px-3",
									children: [
										ac.city,
										", ",
										ac.state
									]
								}, ac.id))] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "py-2.5 pr-4 font-semibold text-slate-600",
									children: isHi ? "प्रवेश" : "Admissions"
								}), compareAcademies.map((ac) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "py-2.5 px-3 font-semibold",
									children: ac.admissionOpen ? isHi ? "खुले" : "Open" : isHi ? "बंद" : "Closed"
								}, ac.id))] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "py-2.5 pr-4 font-semibold text-slate-600",
									children: isHi ? "खेल" : "Sports"
								}), compareAcademies.map((ac) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "py-2.5 px-3",
									children: ac.sports?.map((s) => s.sportName).join(", ") || (isHi ? "सामान्य" : "General")
								}, ac.id))] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "py-2.5 pr-4 font-semibold text-slate-600",
									children: isHi ? "फीस सारांश" : "Fee Summary"
								}), compareAcademies.map((ac) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "py-2.5 px-3 font-bold",
									children: formatAcademyFeeSummary(ac, isHi)
								}, ac.id))] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "py-2.5 pr-4 font-semibold text-slate-600",
									children: isHi ? "हॉस्टल" : "Hostel"
								}), compareAcademies.map((ac) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "py-2.5 px-3",
									children: ac.facilities?.hostelAvailable ? `${isHi ? "हाँ" : "Yes"}${ac.hostelDetails?.hostelFee ? ` (₹${ac.hostelDetails.hostelFee})` : ""}` : isHi ? "नहीं" : "No"
								}, ac.id))] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "py-2.5 pr-4 font-semibold text-slate-600",
									children: isHi ? "कोच सूचीबद्ध" : "Coaches Listed"
								}), compareAcademies.map((ac) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "py-2.5 px-3 tabular-nums",
									children: ac.coaches?.length || 0
								}, ac.id))] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "py-2.5 pr-4 font-semibold text-slate-600",
									children: isHi ? "सुविधाएं" : "Facilities"
								}), compareAcademies.map((ac) => {
									const facs = FACILITY_FILTERS.filter((f) => ac.facilities?.[f.key]).map((f) => isHi ? f.labelHi : f.label);
									return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
										className: "py-2.5 px-3",
										children: facs.join(", ") || (isHi ? "मानक ग्राउंड" : "Standard Ground")
									}, ac.id);
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "py-3 pr-4 font-semibold text-slate-600",
									children: isHi ? "अगला कदम" : "Trial"
								}), compareAcademies.map((ac) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "py-3 px-3",
									children: ac.approvalStatus === "APPROVED" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => {
											setCompareOpen(false);
											setTrialAcademy(ac);
										},
										className: "min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FF6B00] hover:bg-[#EA580C] text-white text-xs font-bold active:scale-[.97] transition-all",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Calendar, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "ट्रायल बुक करें" : "Book Trial" })]
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-slate-400",
										children: "—"
									})
								}, ac.id))] })
							]
						})]
					})
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: Boolean(shareAcademy),
				onClose: () => setShareAcademy(null),
				title: shareAcademy ? isHi ? `${shareAcademy.name} शेयर करें` : `Share ${shareAcademy.name}` : isHi ? "अकादमी शेयर करें" : "Share Academy",
				subtitle: isHi ? "QR स्कैन करें या सत्यापित अकादमी लिंक शेयर करें" : "Scan QR or share direct verified academy listing",
				maxWidthClass: "max-w-md",
				children: shareAcademy && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4 text-center",
					children: [
						shareQrUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
							src: shareQrUrl,
							alt: "Academy QR Code",
							className: "w-48 h-48 mx-auto rounded-xl border border-slate-200"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-500 break-all",
							children: buildAcademyUrl(shareAcademy.id)
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: async () => {
									await navigator.clipboard.writeText(buildAcademyUrl(shareAcademy.id));
									setCopiedLink(true);
									setTimeout(() => setCopiedLink(false), 2e3);
								},
								className: "w-full min-h-[42px] px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold flex items-center justify-center gap-2 active:scale-[.97] transition-all",
								children: [copiedLink ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-4 h-4 text-emerald-400" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: copiedLink ? isHi ? "लिंक कॉपी हुआ!" : "Link Copied!" : isHi ? "अकादमी लिंक कॉपी करें" : "Copy Academy Link" })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
								href: `https://wa.me/?text=${encodeURIComponent(`Check out ${shareAcademy.name} (${shareAcademy.city}, ${shareAcademy.state}) on MaidanLive: ${buildAcademyUrl(shareAcademy.id)}`)}`,
								target: "_blank",
								rel: "noopener noreferrer",
								className: "w-full min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold inline-flex items-center justify-center active:scale-[.97] transition-all",
								children: isHi ? "WhatsApp पर शेयर करें" : "Share on WhatsApp"
							})]
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BookTrialModal, {
				open: Boolean(trialAcademy),
				academy: trialAcademy,
				onClose: () => setTrialAcademy(null),
				onBooked: (thread) => {
					setTrialNotice(isHi ? `${thread.academyName} को ट्रायल अनुरोध भेजा गया। उत्तर के लिए मेरा अकादमी इनबॉक्स देखें।` : `Trial request sent to ${thread.academyName}. Track confirmation inside My Academy > Enquiries.`);
					qc.invalidateQueries({ queryKey: queryKeys.myEnquiries(customerScope) });
				}
			})
		]
	});
}
export { AcademyDirectoryPage };
