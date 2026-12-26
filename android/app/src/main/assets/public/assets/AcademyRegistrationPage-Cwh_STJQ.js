import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, At as Plus, G as Star, O as TriangleAlert, Vn as ImagePlus, Wr as Clock, a as X, bn as Lock, hi as Calendar, j as Trash2, mi as Camera, ri as CircleCheck, vr as FileText, x as Upload, xi as Building2, zn as IndianRupee } from "./icons-vendor-BrH_wgPl.js";
import { d as useParams, r as Link, t as require_jsx_runtime, u as useNavigate } from "./react-vendor-jU9SdhP0.js";
import { t as Capacitor } from "./dist-CFkD9yQB.js";
import { Mt as academyService, O as pickNativeGalleryImagesAsFiles, dt as playerProfileService, jt as FeedbackBanner, k as pickNativeImageAsFile } from "./index-DPk2Ckn0.js";
import { p as extractApiError } from "./httpClient-DDeKIgOY.js";
import { t as useAuth } from "./useAuth-GOldhoGN.js";
import { n as SPORT_OPTIONS } from "./sports-lzkNNMOk.js";
import { n as useLanguage } from "./LanguageContext-Db6ZSFJJ.js";
import { i as normalizeImageFileForUpload } from "./mediaProcessing-BWzO9SPc.js";
import { t as AppImage } from "./AppImage-BqjOXrmq.js";
import { t as MapPinPicker } from "./MapPinPicker-B7wJGfhX.js";
import { t as useFormDraft } from "./useFormDraft-BOXDB8kO.js";
// src/utils/sportProgram.ts
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
function createEmptySportProgram() {
	return {
		id: `sp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
		sportName: "",
		skillLevels: [],
		ageGroups: [],
		genderBatches: [],
		coachingAvailable: false,
		trainingDays: "",
		trainingTimings: "",
		batchCapacity: null,
		coachCount: null,
		coachQualifications: "",
		feeMode: "",
		admissionFee: null,
		monthlyFee: null,
		quarterlyFee: null,
		annualFee: null,
		feeNotes: ""
	};
}
var WEEK_DAYS_LIST = [
	"Mon",
	"Tue",
	"Wed",
	"Thu",
	"Fri",
	"Sat",
	"Sun"
];
function parseSelectedTrainingDays(trainingDays) {
	const raw = String(trainingDays || "").trim();
	if (!raw) return [];
	const lower = raw.toLowerCase();
	if (lower.includes("all day") || lower === "daily" || lower.includes("mon – sun") || lower.includes("mon - sun")) return [...WEEK_DAYS_LIST];
	if (lower.includes("mon – sat") || lower.includes("mon - sat") || lower.includes("mon to sat")) return [
		"Mon",
		"Tue",
		"Wed",
		"Thu",
		"Fri",
		"Sat"
	];
	if (lower.includes("weekday") || lower.includes("mon – fri") || lower.includes("mon - fri")) return [
		"Mon",
		"Tue",
		"Wed",
		"Thu",
		"Fri"
	];
	if (lower.includes("weekend")) return ["Sat", "Sun"];
	return WEEK_DAYS_LIST.filter((d) => new RegExp(`\\b${d}\\b`, "i").test(raw));
}
// src/components/academies/SportProgramEditorCard.tsx
var import_jsx_runtime = require_jsx_runtime();
var WEEK_DAYS = [
	"Mon",
	"Tue",
	"Wed",
	"Thu",
	"Fri",
	"Sat",
	"Sun"
];
var WEEK_DAY_HI = {
	Mon: "सोम",
	Tue: "मंगल",
	Wed: "बुध",
	Thu: "गुरु",
	Fri: "शुक्र",
	Sat: "शनि",
	Sun: "रवि"
};
var DAY_PRESETS = [
	{
		label: "Mon – Sat",
		labelHi: "सोम – शनि",
		days: [
			"Mon",
			"Tue",
			"Wed",
			"Thu",
			"Fri",
			"Sat"
		],
		serialized: "Mon – Sat"
	},
	{
		label: "All Days",
		labelHi: "सभी दिन",
		days: [...WEEK_DAYS],
		serialized: "All Days"
	},
	{
		label: "Weekdays",
		labelHi: "कार्यदिवस",
		days: [
			"Mon",
			"Tue",
			"Wed",
			"Thu",
			"Fri"
		],
		serialized: "Weekdays (Mon – Fri)"
	},
	{
		label: "Weekends",
		labelHi: "सप्ताहांत",
		days: ["Sat", "Sun"],
		serialized: "Weekends (Sat – Sun)"
	}
];
var AGE_GROUP_PRESETS = [
	"U-10",
	"U-12",
	"U-14",
	"U-16",
	"U-19",
	"U-23",
	"Senior",
	"Open"
];
var POPULAR_TIME_SLOTS = [
	"5:30 AM – 7:30 AM",
	"6:00 AM – 8:30 AM",
	"7:00 AM – 9:00 AM",
	"2:00 PM – 4:00 PM",
	"4:00 PM – 6:30 PM",
	"6:30 PM – 8:30 PM"
];
function buildTimeOptions() {
	const options = [];
	for (let hour24 = 5; hour24 <= 22; hour24++) for (const min of [0, 30]) {
		if (hour24 === 22 && min === 30) continue;
		const period = hour24 >= 12 ? "PM" : "AM";
		const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
		const minStr = min === 0 ? "00" : "30";
		options.push(`${hour12}:${minStr} ${period}`);
	}
	return options;
}
var TIME_OPTIONS = buildTimeOptions();
var parseSelectedDays = parseSelectedTrainingDays;
function serializeDays(days) {
	const ordered = WEEK_DAYS.filter((d) => days.includes(d));
	if (ordered.length === 0) return "";
	if (ordered.length === 7) return "All Days";
	if (ordered.length === 6 && ordered.join(",") === "Mon,Tue,Wed,Thu,Fri,Sat") return "Mon – Sat";
	if (ordered.length === 5 && ordered.join(",") === "Mon,Tue,Wed,Thu,Fri") return "Weekdays (Mon – Fri)";
	if (ordered.length === 2 && ordered.join(",") === "Sat,Sun") return "Weekends (Sat – Sun)";
	return ordered.join(", ");
}
function parseTimeSlots(trainingTimings) {
	const raw = String(trainingTimings || "").trim();
	if (!raw) return [];
	return raw.split(/\s*(?:&|,|\n)\s*/).map((s) => s.trim()).filter(Boolean);
}
function normalizeGenderBatchList(batches) {
	const out = [];
	for (const b of Array.isArray(batches) ? batches : []) {
		const clean = String(b || "").trim().toLowerCase();
		if (clean === "mixed" || clean === "all") out.push("Boys", "Girls");
		else if (clean === "boys") out.push("Boys");
		else if (clean === "girls") out.push("Girls");
	}
	return Array.from(new Set(out));
}
function SportProgramEditorCard({ program, index, totalSports, onChange, onRemove }) {
	const { language } = useLanguage();
	const isHi = language === "hi";
	const [startTime, setStartTime] = (0, import_react.useState)("");
	const [endTime, setEndTime] = (0, import_react.useState)("");
	const [customAgeInput, setCustomAgeInput] = (0, import_react.useState)("");
	const selectedDays = (0, import_react.useMemo)(() => parseSelectedDays(program.trainingDays), [program.trainingDays]);
	const activeSlots = (0, import_react.useMemo)(() => parseTimeSlots(program.trainingTimings), [program.trainingTimings]);
	const normalizedBatches = (0, import_react.useMemo)(() => normalizeGenderBatchList(program.genderBatches), [program.genderBatches]);
	const feeMode = program.feeMode || "";
	const toggleDay = (day) => {
		const nextDays = selectedDays.includes(day) ? selectedDays.filter((d) => d !== day) : [...selectedDays, day];
		onChange({
			...program,
			trainingDays: serializeDays(nextDays)
		});
	};
	const toggleTimeSlot = (slot) => {
		const next = activeSlots.includes(slot) ? activeSlots.filter((s) => s !== slot) : [...activeSlots, slot];
		onChange({
			...program,
			trainingTimings: next.join(" & ")
		});
	};
	const handleAddCustomSlot = () => {
		if (!startTime || !endTime) return;
		const slot = `${startTime} – ${endTime}`;
		if (!activeSlots.includes(slot)) onChange({
			...program,
			trainingTimings: [...activeSlots, slot].join(" & ")
		});
		setStartTime("");
		setEndTime("");
	};
	const toggleAgeGroup = (ag) => {
		const current = Array.isArray(program.ageGroups) ? program.ageGroups : [];
		const next = current.includes(ag) ? current.filter((x) => x !== ag) : [...current, ag];
		onChange({
			...program,
			ageGroups: next
		});
	};
	const handleAddCustomAge = () => {
		const val = customAgeInput.trim();
		if (!val) return;
		const current = Array.isArray(program.ageGroups) ? program.ageGroups : [];
		if (!current.includes(val)) onChange({
			...program,
			ageGroups: [...current, val]
		});
		setCustomAgeInput("");
	};
	const toggleGenderBatch = (gb) => {
		const next = normalizedBatches.includes(gb) ? normalizedBatches.filter((x) => x !== gb) : [...normalizedBatches, gb];
		onChange({
			...program,
			genderBatches: next
		});
	};
	const toggleSkillLevel = (lv) => {
		const current = Array.isArray(program.skillLevels) ? program.skillLevels : [];
		const next = current.includes(lv) ? current.filter((x) => x !== lv) : [...current, lv];
		onChange({
			...program,
			skillLevels: next
		});
	};
	const extraCustomAges = (program.ageGroups || []).filter((ag) => !AGE_GROUP_PRESETS.includes(ag));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "bg-slate-50/90 border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between gap-2 pb-2 border-b border-slate-200/80",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "px-2.5 py-1 rounded-lg bg-slate-900 text-white text-xs font-bold tabular-nums",
						children: ["#", index + 1]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-display font-bold text-slate-900 text-sm sm:text-base truncate",
						children: program.sportName || (isHi ? "खेल चुनें" : "Select Sport")
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: onRemove,
					className: "min-h-[44px] px-3 inline-flex items-center gap-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold transition-colors",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "हटाएं" : "Remove" })]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 md:grid-cols-2 gap-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
					className: "block text-xs font-bold text-slate-700 mb-1.5",
					children: isHi ? "खेल *" : "Sport *"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
					value: program.sportName,
					onChange: (e) => onChange({
						...program,
						sportName: e.target.value
					}),
					className: "w-full min-h-[44px] px-3 py-2 text-sm font-medium bg-white border border-slate-300 rounded-xl",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "",
							children: isHi ? "खेल चुनें" : "Select Sport"
						}),
						SPORT_OPTIONS.map((opt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: opt,
							children: opt
						}, opt)),
						!SPORT_OPTIONS.includes("Athletics") && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "Athletics",
							children: "Athletics"
						}),
						!SPORT_OPTIONS.includes("Wrestling") && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "Wrestling",
							children: "Wrestling"
						})
					]
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
					className: "block text-xs font-bold text-slate-700 mb-1.5",
					children: isHi ? "बैच (चुनने के लिए टैप करें)" : "Batches (Tap to Select)"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-2 gap-2",
					children: ["Boys", "Girls"].map((gb) => {
						const active = normalizedBatches.includes(gb);
						return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							"aria-pressed": active,
							onClick: () => toggleGenderBatch(gb),
							className: `min-h-[44px] px-3 py-2 rounded-xl text-xs sm:text-sm font-bold border transition-all ${active ? "bg-[#EA580C] text-white border-[#EA580C] shadow-xs" : "bg-white text-slate-700 border-slate-300 hover:bg-slate-100"}`,
							children: gb === "Boys" ? isHi ? "लड़के (Boys)" : "Boys" : isHi ? "लड़कियां (Girls)" : "Girls"
						}, gb);
					})
				})] })]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
				className: "block text-xs font-bold text-slate-700 mb-1.5",
				children: isHi ? "कौशल स्तर" : "Skill Levels"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-3 gap-2",
				children: [
					{
						id: "Beginner",
						labelHi: "शुरुआती"
					},
					{
						id: "Intermediate",
						labelHi: "मध्यम"
					},
					{
						id: "Advanced",
						labelHi: "उन्नत"
					}
				].map((lv) => {
					const active = (program.skillLevels || []).includes(lv.id);
					return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						"aria-pressed": active,
						onClick: () => toggleSkillLevel(lv.id),
						className: `min-h-[44px] px-2.5 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition-all ${active ? "bg-[#EA580C] text-white border-[#EA580C] shadow-xs" : "bg-white text-slate-700 border-slate-300 hover:bg-slate-100"}`,
						children: isHi ? lv.labelHi : lv.id
					}, lv.id);
				})
			})] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-xs font-bold text-slate-700",
						children: isHi ? "आयु वर्ग (चुनने के लिए टैप करें)" : "Age Groups (Tap to Toggle)"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap gap-2",
						children: [AGE_GROUP_PRESETS.map((ag) => {
							const active = (program.ageGroups || []).includes(ag);
							return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								"aria-pressed": active,
								onClick: () => toggleAgeGroup(ag),
								className: `min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors ${active ? "bg-emerald-600 text-white border-emerald-600 shadow-xs" : "bg-white text-slate-700 border-slate-300 hover:bg-slate-100"}`,
								children: ag
							}, ag);
						}), extraCustomAges.map((ag) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => toggleAgeGroup(ag),
							className: "min-h-[44px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white border border-emerald-600",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: ag }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-3.5 h-3.5" })]
						}, ag))]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2 max-w-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							value: customAgeInput,
							onChange: (e) => setCustomAgeInput(e.target.value),
							onKeyDown: (e) => {
								if (e.key === "Enter") {
									e.preventDefault();
									handleAddCustomAge();
								}
							},
							placeholder: isHi ? "वैकल्पिक कस्टम (उदा. 25+)" : "Optional custom (e.g., 25+)",
							className: "flex-1 min-h-[44px] px-3 py-2 text-xs bg-white border border-slate-300 rounded-xl"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: handleAddCustomAge,
							className: "min-h-[44px] px-3.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold",
							children: isHi ? "जोड़ें" : "Add"
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "bg-white border border-slate-200 rounded-xl p-3.5 space-y-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-1.5 text-xs font-bold text-slate-800",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Calendar, { className: "w-4 h-4 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "प्रशिक्षण के दिन (टैप करके चुनें)" : "Training Days (Tap Days — No Typing Needed)" })]
						}), program.trainingDays && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md",
							children: program.trainingDays
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex flex-wrap gap-1.5",
						children: DAY_PRESETS.map((preset) => {
							const isPresetMatch = selectedDays.length === preset.days.length && preset.days.every((d) => selectedDays.includes(d));
							return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								"aria-pressed": isPresetMatch,
								onClick: () => onChange({
									...program,
									trainingDays: preset.serialized
								}),
								className: `min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${isPresetMatch ? "bg-[#EA580C] text-white border-[#EA580C] shadow-xs" : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"}`,
								children: isHi ? preset.labelHi : preset.label
							}, preset.label);
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-4 sm:grid-cols-7 gap-2",
						children: WEEK_DAYS.map((day) => {
							const active = selectedDays.includes(day);
							return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								"aria-pressed": active,
								onClick: () => toggleDay(day),
								className: `min-h-[44px] rounded-xl text-xs font-bold border transition-all ${active ? "bg-[#EA580C] text-white border-[#EA580C] shadow-xs" : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"}`,
								children: isHi ? WEEK_DAY_HI[day] : day
							}, day);
						})
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "bg-white border border-slate-200 rounded-xl p-3.5 space-y-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-1.5 text-xs font-bold text-slate-800",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "w-4 h-4 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "प्रशिक्षण समय (बैच चुनें)" : "Training Timings (Select Batches — No Typing Needed)" })]
						}), activeSlots.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[11px] font-semibold text-slate-600 tabular-nums",
							children: isHi ? `${activeSlots.length} बैच चयनित` : `${activeSlots.length} ${activeSlots.length === 1 ? "batch" : "batches"} selected`
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex flex-wrap gap-2",
						children: POPULAR_TIME_SLOTS.map((slot) => {
							const active = activeSlots.includes(slot);
							return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								"aria-pressed": active,
								onClick: () => toggleTimeSlot(slot),
								className: `min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold border transition-all ${active ? "bg-emerald-600 text-white border-emerald-600 shadow-xs" : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"}`,
								children: slot
							}, slot);
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "pt-2 border-t border-slate-100 space-y-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[11px] font-semibold text-slate-500",
							children: isHi ? "दूसरा समय चाहिए? प्रारंभ और समाप्ति समय चुनें:" : "Need another timing? Pick Start & End time:"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									"aria-label": isHi ? "प्रारंभ समय" : "Start time",
									value: startTime,
									onChange: (e) => setStartTime(e.target.value),
									className: "min-h-[44px] px-3 py-2 text-xs sm:text-sm font-medium bg-slate-50 border border-slate-300 rounded-xl",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "",
										children: isHi ? "से: समय चुनें" : "From: Select time"
									}), TIME_OPTIONS.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: t,
										children: isHi ? `से: ${t}` : `From: ${t}`
									}, `start-${t}`))]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									"aria-label": isHi ? "समाप्ति समय" : "End time",
									value: endTime,
									onChange: (e) => setEndTime(e.target.value),
									className: "min-h-[44px] px-3 py-2 text-xs sm:text-sm font-medium bg-slate-50 border border-slate-300 rounded-xl",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "",
										children: isHi ? "तक: समय चुनें" : "To: Select time"
									}), TIME_OPTIONS.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: t,
										children: isHi ? `तक: ${t}` : `To: ${t}`
									}, `end-${t}`))]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: handleAddCustomSlot,
									disabled: !startTime || !endTime,
									className: "min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "स्लॉट जोड़ें" : "Add Slot" })]
								})
							]
						})]
					}),
					activeSlots.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex flex-wrap gap-2 pt-1",
						children: activeSlots.map((slot) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1 rounded-xl bg-orange-50 border border-orange-200 text-orange-950 text-xs font-bold",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: slot }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => toggleTimeSlot(slot),
								"aria-label": isHi ? `स्लॉट हटाएं ${slot}` : `Remove slot ${slot}`,
								className: "w-7 h-7 rounded-lg hover:bg-orange-200/70 inline-flex items-center justify-center text-orange-800",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-3.5 h-3.5" })
							})]
						}, slot))
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "bg-white border border-slate-200 rounded-xl p-3.5 space-y-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col sm:flex-row sm:items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-1.5 text-xs font-bold text-slate-800",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(IndianRupee, { className: "w-4 h-4 text-emerald-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? `${program.sportName || "इस खेल"} के लिए शुल्क विवरण` : `Fee Details for ${program.sportName || "This Game"}` })]
						}), totalSports > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg",
							children: isHi ? "एकाधिक खेल सक्रिय — यहाँ खेल-वार शुल्क सेट करें" : "Multiple sports active — set game-specific fee here"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-2 sm:grid-cols-4 gap-2",
						children: [
							{
								id: "inherit",
								label: isHi ? "अकादमी शुल्क उपयोग करें" : "Use Academy Fee"
							},
							{
								id: "exact",
								label: isHi ? "सटीक शुल्क" : "Exact Fee"
							},
							{
								id: "starting",
								label: isHi ? "शुरुआती शुल्क" : "Starting From"
							},
							{
								id: "contact",
								label: isHi ? "शुल्क हेतु संपर्क करें" : "Contact for Fee"
							}
						].map((opt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							"aria-pressed": feeMode === opt.id,
							onClick: () => onChange({
								...program,
								feeMode: opt.id
							}),
							className: `min-h-[44px] px-2.5 py-2 rounded-xl text-xs font-bold border transition-colors ${feeMode === opt.id ? "bg-[#EA580C] text-white border-[#EA580C] shadow-xs" : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"}`,
							children: opt.label
						}, opt.id))
					}),
					(feeMode === "exact" || feeMode === "starting") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-3 pt-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 sm:grid-cols-4 gap-2.5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-[11px] font-semibold text-slate-600 mb-1",
									children: isHi ? "प्रवेश शुल्क (₹)" : "Admission (₹)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									inputMode: "numeric",
									min: 0,
									value: program.admissionFee ?? "",
									onChange: (e) => onChange({
										...program,
										admissionFee: e.target.value === "" ? null : Number(e.target.value)
									}),
									placeholder: isHi ? "उदा. 1000" : "e.g., 1000",
									className: "w-full min-h-[44px] px-3 py-2 text-sm border border-slate-300 rounded-xl"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-[11px] font-semibold text-slate-600 mb-1",
									children: isHi ? "मासिक (₹)" : "Monthly (₹)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									inputMode: "numeric",
									min: 0,
									value: program.monthlyFee ?? "",
									onChange: (e) => onChange({
										...program,
										monthlyFee: e.target.value === "" ? null : Number(e.target.value)
									}),
									placeholder: isHi ? "उदा. 2500" : "e.g., 2500",
									className: "w-full min-h-[44px] px-3 py-2 text-sm border border-slate-300 rounded-xl"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-[11px] font-semibold text-slate-600 mb-1",
									children: isHi ? "तिमाही (₹)" : "Quarterly (₹)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									inputMode: "numeric",
									min: 0,
									value: program.quarterlyFee ?? "",
									onChange: (e) => onChange({
										...program,
										quarterlyFee: e.target.value === "" ? null : Number(e.target.value)
									}),
									placeholder: isHi ? "उदा. 6500" : "e.g., 6500",
									className: "w-full min-h-[44px] px-3 py-2 text-sm border border-slate-300 rounded-xl"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-[11px] font-semibold text-slate-600 mb-1",
									children: isHi ? "वार्षिक (₹)" : "Annual (₹)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									inputMode: "numeric",
									min: 0,
									value: program.annualFee ?? "",
									onChange: (e) => onChange({
										...program,
										annualFee: e.target.value === "" ? null : Number(e.target.value)
									}),
									placeholder: isHi ? "उदा. 24000" : "e.g., 24000",
									className: "w-full min-h-[44px] px-3 py-2 text-sm border border-slate-300 rounded-xl"
								})] })
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							value: program.feeNotes || "",
							onChange: (e) => onChange({
								...program,
								feeNotes: e.target.value
							}),
							placeholder: isHi ? `वैकल्पिक ${program.sportName || "खेल"} शुल्क नोट (उदा. किट और टर्फ शामिल)` : `Optional ${program.sportName || "game"} fee note (e.g., includes kit & turf access)`,
							className: "w-full min-h-[44px] px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-xl"
						})]
					})
				]
			})
		]
	});
}
// src/pages/customer/AcademyRegistrationPage.tsx
var DEFAULT_FACILITIES = {
	hostelAvailable: false,
	separateBoysGirlsHostel: false,
	foodAvailable: false,
	transportAvailable: false,
	gymFitnessArea: false,
	indoorTrainingArea: false,
	outdoorGround: true,
	swimmingPool: false,
	medicalFirstAid: true,
	equipmentProvided: false,
	changingRooms: true,
	washrooms: true,
	parkingAvailable: false
};
var FACILITY_OPTIONS = [
	{
		key: "hostelAvailable",
		label: "Hostel Available",
		labelHi: "हॉस्टल उपलब्ध"
	},
	{
		key: "foodAvailable",
		label: "Food / Mess Available",
		labelHi: "भोजन / मेस उपलब्ध"
	},
	{
		key: "transportAvailable",
		label: "Transport Available",
		labelHi: "परिवहन उपलब्ध"
	},
	{
		key: "gymFitnessArea",
		label: "Gym & Fitness Area",
		labelHi: "जिम व फिटनेस क्षेत्र"
	},
	{
		key: "indoorTrainingArea",
		label: "Indoor Training Hall",
		labelHi: "इनडोर ट्रेनिंग हॉल"
	},
	{
		key: "outdoorGround",
		label: "Outdoor Ground",
		labelHi: "आउटडोर मैदान"
	},
	{
		key: "swimmingPool",
		label: "Swimming Pool",
		labelHi: "स्विमिंग पूल"
	},
	{
		key: "medicalFirstAid",
		label: "Medical & First Aid",
		labelHi: "मेडिकल व प्राथमिक उपचार"
	},
	{
		key: "equipmentProvided",
		label: "Training Equipment Provided",
		labelHi: "ट्रेनिंग उपकरण उपलब्ध"
	},
	{
		key: "changingRooms",
		label: "Changing Rooms",
		labelHi: "चेंजिंग रूम"
	},
	{
		key: "washrooms",
		label: "Clean Washrooms",
		labelHi: "स्वच्छ वॉशरूम"
	},
	{
		key: "parkingAvailable",
		label: "Parking Area",
		labelHi: "पार्किंग क्षेत्र"
	}
];
function AcademyRegistrationPage() {
	const { customerUser } = useAuth();
	const { language } = useLanguage();
	const isHi = language === "hi";
	const navigate = useNavigate();
	const { id: editAcademyId } = useParams();
	const isEditMode = Boolean(editAcademyId);
	const [loadingExisting, setLoadingExisting] = (0, import_react.useState)(isEditMode);
	const [existingAcademy, setExistingAcademy] = (0, import_react.useState)(null);
	const [submitting, setSubmitting] = (0, import_react.useState)(false);
	const [uploadingImages, setUploadingImages] = (0, import_react.useState)(false);
	const [uploadingCoachPhotoIdx, setUploadingCoachPhotoIdx] = (0, import_react.useState)(null);
	const [uploadingIdDoc, setUploadingIdDoc] = (0, import_react.useState)(false);
	const [error, setError] = (0, import_react.useState)(null);
	const [success, setSuccess] = (0, import_react.useState)(null);
	const [name, setName] = (0, import_react.useState)("");
	const [description, setDescription] = (0, import_react.useState)("");
	const [ownerManagerName, setOwnerManagerName] = (0, import_react.useState)(customerUser?.name || "");
	const [contactMobile, setContactMobile] = (0, import_react.useState)("");
	const [contactEmail, setContactEmail] = (0, import_react.useState)(customerUser?.email || "");
	const [city, setCity] = (0, import_react.useState)("");
	const [stateName, setStateName] = (0, import_react.useState)("");
	const [country, setCountry] = (0, import_react.useState)("India");
	const [fullAddress, setFullAddress] = (0, import_react.useState)("");
	const [googleMapsUrl, setGoogleMapsUrl] = (0, import_react.useState)("");
	const [latitude, setLatitude] = (0, import_react.useState)(null);
	const [longitude, setLongitude] = (0, import_react.useState)(null);
	const [websiteUrl, setWebsiteUrl] = (0, import_react.useState)("");
	const [establishmentYear, setEstablishmentYear] = (0, import_react.useState)("");
	const [admissionOpen, setAdmissionOpen] = (0, import_react.useState)(true);
	const [instagram, setInstagram] = (0, import_react.useState)("");
	const [youtube, setYoutube] = (0, import_react.useState)("");
	const [images, setImages] = (0, import_react.useState)([]);
	const [sports, setSports] = (0, import_react.useState)([]);
	const [feeDisplayMode, setFeeDisplayMode] = (0, import_react.useState)("exact");
	const [admissionFee, setAdmissionFee] = (0, import_react.useState)("");
	const [monthlyFee, setMonthlyFee] = (0, import_react.useState)("");
	const [quarterlyFee, setQuarterlyFee] = (0, import_react.useState)("");
	const [annualFee, setAnnualFee] = (0, import_react.useState)("");
	const [trialClassAvailable, setTrialClassAvailable] = (0, import_react.useState)(false);
	const [freeTrialAvailable, setFreeTrialAvailable] = (0, import_react.useState)(false);
	const [scholarshipInfo, setScholarshipInfo] = (0, import_react.useState)("");
	const [feeNotes, setFeeNotes] = (0, import_react.useState)("");
	const [facilities, setFacilities] = (0, import_react.useState)(DEFAULT_FACILITIES);
	const [separateBoysGirls, setSeparateBoysGirls] = (0, import_react.useState)(false);
	const [hostelFee, setHostelFee] = (0, import_react.useState)("");
	const [foodCharges, setFoodCharges] = (0, import_react.useState)("");
	const [roomSharingInfo, setRoomSharingInfo] = (0, import_react.useState)("");
	const [hostelDetailsText, setHostelDetailsText] = (0, import_react.useState)("");
	const [coaches, setCoaches] = (0, import_react.useState)([]);
	const [verificationMethod, setVerificationMethod] = (0, import_react.useState)("AADHAAR");
	const [aadhaarNumber, setAadhaarNumber] = (0, import_react.useState)("");
	const [alternativeIdType, setAlternativeIdType] = (0, import_react.useState)("Passport");
	const [alternativeIdMasked, setAlternativeIdMasked] = (0, import_react.useState)("");
	const [identityDocFileId, setIdentityDocFileId] = (0, import_react.useState)("");
	const [identityDocName, setIdentityDocName] = (0, import_react.useState)("");
	const [identityDocMimeType, setIdentityDocMimeType] = (0, import_react.useState)("");
	const [hasExistingIdentityDoc, setHasExistingIdentityDoc] = (0, import_react.useState)(false);
	const [consentAccepted, setConsentAccepted] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		if (!isEditMode || !editAcademyId || !customerUser) {
			setLoadingExisting(false);
			return;
		}
		let cancelled = false;
		setLoadingExisting(true);
		setError(null);
		academyService.getOwnerAcademyDetail(editAcademyId).then((ac) => {
			if (cancelled) return;
			setExistingAcademy(ac);
			const pending = ac.hasPendingReverification && ac.pendingUpdates && typeof ac.pendingUpdates === "object" ? ac.pendingUpdates : null;
			const draft = pending ? {
				...ac,
				...pending
			} : ac;
			setName(draft.name || "");
			setDescription(draft.description || "");
			setOwnerManagerName(draft.ownerManagerName || customerUser.name || "");
			setContactMobile(draft.contactMobile || "");
			setContactEmail(draft.contactEmail || "");
			setCity(draft.city || "");
			setStateName(draft.state || "");
			setCountry(draft.country || "India");
			setFullAddress(draft.fullAddress || "");
			setGoogleMapsUrl(draft.googleMapsUrl || "");
			setLatitude(typeof draft.latitude === "number" ? draft.latitude : null);
			setLongitude(typeof draft.longitude === "number" ? draft.longitude : null);
			setWebsiteUrl(draft.websiteUrl || "");
			setEstablishmentYear(draft.establishmentYear !== null && draft.establishmentYear !== void 0 ? String(draft.establishmentYear) : "");
			setAdmissionOpen(draft.admissionOpen !== false);
			setInstagram(draft.socialLinks?.instagram || "");
			setYoutube(draft.socialLinks?.youtube || "");
			setImages(Array.isArray(draft.images) ? draft.images : []);
			setSports(Array.isArray(draft.sports) ? draft.sports.map((sp, idx) => ({
				...sp,
				id: sp?.id || sp?._id || `sp_existing_${idx}`,
				genderBatches: normalizeGenderBatchList(sp?.genderBatches),
				feeMode: sp?.feeMode || "inherit"
			})) : []);
			setCoaches(Array.isArray(draft.coaches) ? draft.coaches : []);
			const fd = draft.feeDetails || {};
			setFeeDisplayMode(fd.feeDisplayMode === "exact" || fd.feeDisplayMode === "starting" || fd.feeDisplayMode === "contact" ? fd.feeDisplayMode : "exact");
			setAdmissionFee(fd.admissionFee !== null && fd.admissionFee !== void 0 ? String(fd.admissionFee) : "");
			setMonthlyFee(fd.monthlyFee !== null && fd.monthlyFee !== void 0 ? String(fd.monthlyFee) : "");
			setQuarterlyFee(fd.quarterlyFee !== null && fd.quarterlyFee !== void 0 ? String(fd.quarterlyFee) : "");
			setAnnualFee(fd.annualFee !== null && fd.annualFee !== void 0 ? String(fd.annualFee) : "");
			setTrialClassAvailable(Boolean(fd.trialClassAvailable));
			setFreeTrialAvailable(Boolean(fd.freeTrialAvailable));
			setScholarshipInfo(fd.scholarshipInfo || "");
			setFeeNotes(fd.notes || "");
			const fac = {
				...DEFAULT_FACILITIES,
				...draft.facilities || {}
			};
			setFacilities(fac);
			const hd = draft.hostelDetails || {};
			setSeparateBoysGirls(Boolean(hd.separateBoysGirls ?? fac.separateBoysGirlsHostel));
			setHostelFee(hd.hostelFee !== null && hd.hostelFee !== void 0 ? String(hd.hostelFee) : "");
			setFoodCharges(hd.foodCharges !== null && hd.foodCharges !== void 0 ? String(hd.foodCharges) : "");
			setRoomSharingInfo(hd.roomSharingInfo || "");
			setHostelDetailsText(hd.detailsText || "");
			const pendingId = pending?.identityVerificationUpdate;
			const effectiveMethod = pendingId?.verificationMethod || ac.identityVerification?.verificationMethod || "AADHAAR";
			setVerificationMethod(effectiveMethod === "ALTERNATIVE_GOV_ID" ? "ALTERNATIVE_GOV_ID" : "AADHAAR");
			setAlternativeIdType(pendingId?.alternativeIdType || ac.identityVerification?.alternativeIdType || "Passport");
			setAlternativeIdMasked(pendingId?.alternativeIdMasked || ac.identityVerification?.alternativeIdMasked || "");
			if (pendingId?.identityDocFileId) setIdentityDocFileId(pendingId.identityDocFileId);
			setIdentityDocName(pendingId?.identityDocName || ac.identityVerification?.identityDocName || "");
			setIdentityDocMimeType(pendingId?.identityDocMimeType || ac.identityVerification?.identityDocMimeType || "");
			setHasExistingIdentityDoc(Boolean(pendingId?.identityDocFileId || ac.identityVerification?.hasIdentityDoc));
			setConsentAccepted(true);
		}).catch((err) => {
			if (!cancelled) setError(extractApiError(err, isHi ? "संपादन के लिए अकादमी विवरण लोड करने में असमर्थ।" : "Unable to load academy details for editing."));
		}).finally(() => {
			if (!cancelled) setLoadingExisting(false);
		});
		return () => {
			cancelled = true;
		};
	}, [
		isEditMode,
		editAcademyId,
		customerUser?.id
	]);
	const academyDraftSnapshot = {
		name,
		description,
		ownerManagerName,
		contactMobile,
		contactEmail,
		city,
		stateName,
		country,
		fullAddress,
		googleMapsUrl,
		latitude,
		longitude,
		websiteUrl,
		establishmentYear,
		admissionOpen,
		instagram,
		youtube,
		sports,
		feeDisplayMode,
		admissionFee,
		monthlyFee,
		quarterlyFee,
		annualFee,
		trialClassAvailable,
		freeTrialAvailable,
		scholarshipInfo,
		feeNotes,
		facilities,
		separateBoysGirls,
		hostelFee,
		foodCharges,
		roomSharingInfo,
		hostelDetailsText,
		coaches
	};
	const { hasRestoredDraft: hasRestoredAcademyDraft, clearDraft: clearAcademyDraft, dismissRestoredNotice: dismissAcademyDraftNotice } = useFormDraft({
		storageKey: !isEditMode && customerUser?.id ? `maidanlive:draft:academy:${customerUser.id}` : null,
		value: academyDraftSnapshot,
		enabled: !isEditMode && Boolean(customerUser?.id),
		onRestore: (d) => {
			if (!d) return;
			if (d.name) setName(d.name);
			if (d.description) setDescription(d.description);
			if (d.ownerManagerName) setOwnerManagerName(d.ownerManagerName);
			if (d.contactMobile) setContactMobile(d.contactMobile);
			if (d.contactEmail) setContactEmail(d.contactEmail);
			if (d.city) setCity(d.city);
			if (d.stateName) setStateName(d.stateName);
			if (d.country) setCountry(d.country);
			if (d.fullAddress) setFullAddress(d.fullAddress);
			if (d.googleMapsUrl) setGoogleMapsUrl(d.googleMapsUrl);
			if (typeof d.latitude === "number") setLatitude(d.latitude);
			if (typeof d.longitude === "number") setLongitude(d.longitude);
			if (d.websiteUrl) setWebsiteUrl(d.websiteUrl);
			if (d.establishmentYear) setEstablishmentYear(d.establishmentYear);
			if (typeof d.admissionOpen === "boolean") setAdmissionOpen(d.admissionOpen);
			if (d.instagram) setInstagram(d.instagram);
			if (d.youtube) setYoutube(d.youtube);
			if (Array.isArray(d.sports)) setSports(d.sports);
			if (d.feeDisplayMode) setFeeDisplayMode(d.feeDisplayMode);
			if (d.admissionFee) setAdmissionFee(d.admissionFee);
			if (d.monthlyFee) setMonthlyFee(d.monthlyFee);
			if (d.quarterlyFee) setQuarterlyFee(d.quarterlyFee);
			if (d.annualFee) setAnnualFee(d.annualFee);
			if (typeof d.trialClassAvailable === "boolean") setTrialClassAvailable(d.trialClassAvailable);
			if (typeof d.freeTrialAvailable === "boolean") setFreeTrialAvailable(d.freeTrialAvailable);
			if (d.scholarshipInfo) setScholarshipInfo(d.scholarshipInfo);
			if (d.feeNotes) setFeeNotes(d.feeNotes);
			if (d.facilities) setFacilities(d.facilities);
			if (typeof d.separateBoysGirls === "boolean") setSeparateBoysGirls(d.separateBoysGirls);
			if (d.hostelFee) setHostelFee(d.hostelFee);
			if (d.foodCharges) setFoodCharges(d.foodCharges);
			if (d.roomSharingInfo) setRoomSharingInfo(d.roomSharingInfo);
			if (d.hostelDetailsText) setHostelDetailsText(d.hostelDetailsText);
			if (Array.isArray(d.coaches)) setCoaches(d.coaches);
		}
	});
	if (!customerUser) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "max-w-2xl mx-auto px-4 sm:px-6 py-12",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-4",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Building2, { className: "w-10 h-10 text-[#EA580C] mx-auto" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "font-display text-2xl font-bold text-slate-900",
					children: isHi ? "अपनी स्पोर्ट्स अकादमी पंजीकृत करने के लिए साइन इन करें" : "Sign in to Register Your Sports Academy"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-slate-600",
					children: isHi ? "अपनी अकादमी सूचीबद्ध करने, प्रवेश प्रबंधित करने और छात्रों की पूछताछ का जवाब देने के लिए MaidanLive खाता बनाएं या साइन इन करें।" : "Create or sign in to a MaidanLive account to list your academy, manage admissions, and reply to live student enquiries."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex justify-center gap-3 pt-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/login",
						className: "px-5 py-2.5 rounded-lg bg-[#EA580C] text-white text-sm font-semibold",
						children: isHi ? "साइन इन" : "Sign In"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
						to: "/register",
						className: "px-5 py-2.5 rounded-lg bg-slate-100 text-slate-800 text-sm font-semibold",
						children: isHi ? "खाता बनाएं" : "Create Account"
					})]
				})
			]
		})
	});
	const handleGalleryFiles = async (chosenFiles) => {
		if (chosenFiles.length === 0) return;
		const remaining = 5 - images.length;
		if (remaining <= 0) {
			setError(isHi ? "अधिकतम 5 अकादमी फोटो की अनुमति है।" : "Maximum 5 academy images are allowed.");
			return;
		}
		const chosen = chosenFiles.slice(0, remaining);
		setUploadingImages(true);
		setError(null);
		try {
			const uploaded = [];
			for (const file of chosen) {
				const preparedFile = await normalizeImageFileForUpload(file, 1600, .88);
				const res = await playerProfileService.uploadPublicImage(preparedFile, "ACADEMY_IMAGE");
				uploaded.push({
					url: res.url,
					fileId: res.fileId,
					isPrimary: images.length === 0 && uploaded.length === 0,
					caption: ""
				});
			}
			setImages((prev) => [...prev, ...uploaded]);
		} catch (err) {
			setError(extractApiError(err, isHi ? "अकादमी फोटो अपलोड करने में विफल।" : "Failed to upload academy image."));
		} finally {
			setUploadingImages(false);
		}
	};
	const handleGalleryUpload = async (files) => {
		if (!files || files.length === 0) return;
		await handleGalleryFiles(Array.from(files));
	};
	const setPrimaryImage = (idx) => {
		setImages((prev) => prev.map((img, i) => ({
			...img,
			isPrimary: i === idx
		})));
	};
	const removeImage = (idx) => {
		setImages((prev) => {
			const next = prev.filter((_, i) => i !== idx);
			if (next.length > 0 && !next.some((i) => i.isPrimary)) next[0] = {
				...next[0],
				isPrimary: true
			};
			return next;
		});
	};
	const handleIdentityDocUpload = async (file) => {
		if (!file) return;
		setUploadingIdDoc(true);
		setError(null);
		try {
			const res = await playerProfileService.uploadRestrictedDoc(file, "ACADEMY_IDENTITY_DOC");
			setIdentityDocFileId(res.fileId);
			setIdentityDocName(res.fileName);
			setIdentityDocMimeType(res.mimeType || file.type || "");
			setHasExistingIdentityDoc(true);
		} catch (err) {
			setError(extractApiError(err, isHi ? "मालिक का पहचान दस्तावेज़ अपलोड करने में विफल।" : "Failed to upload owner identity document."));
		} finally {
			setUploadingIdDoc(false);
		}
	};
	const addSportProgram = () => {
		setSports((prev) => [createEmptySportProgram(), ...prev]);
	};
	const handleCoachPhotoUpload = async (idx, file) => {
		if (!file) return;
		setUploadingCoachPhotoIdx(idx);
		setError(null);
		try {
			const preparedFile = await normalizeImageFileForUpload(file, 1e3, .88);
			const res = await playerProfileService.uploadPublicImage(preparedFile, "ACADEMY_IMAGE");
			setCoaches((prev) => prev.map((c, i) => i === idx ? {
				...c,
				photoUrl: res.url
			} : c));
		} catch (err) {
			setError(extractApiError(err, isHi ? "कोच फोटो अपलोड करने में विफल।" : "Failed to upload coach photo."));
		} finally {
			setUploadingCoachPhotoIdx(null);
		}
	};
	const addCoach = () => {
		setCoaches((prev) => [...prev, {
			name: "",
			photoUrl: "",
			sportName: "",
			role: "",
			experienceYears: null,
			qualifications: "",
			achievements: ""
		}]);
	};
	const handleSubmit = async (e) => {
		e.preventDefault();
		setError(null);
		setSuccess(null);
		if (!name.trim() || !description.trim() || !ownerManagerName.trim() || !contactMobile.trim() || !city.trim() || !stateName.trim() || !fullAddress.trim()) {
			setError(isHi ? "कृपया सभी आवश्यक अकादमी बुनियादी, विवरण, संपर्क और पता फ़ील्ड भरें।" : "Please complete all required academy basic, description, contact, and address fields.");
			return;
		}
		if (images.length < 1 || images.length > 5) {
			setError(isHi ? "सबमिट करने से पहले कम से कम 1 और अधिकतम 5 अकादमी फ़ोटो आवश्यक हैं।" : "Between 1 and 5 academy images are required before submission.");
			return;
		}
		const cleanedAadhaar = aadhaarNumber.replace(/[\s-]/g, "");
		const keepingExistingAadhaar = isEditMode && hasExistingIdentityDoc && cleanedAadhaar.length === 0;
		if (verificationMethod === "AADHAAR" && !keepingExistingAadhaar && !/^\d{12}$/.test(cleanedAadhaar)) {
			setError(isHi ? "कृपया मालिक सत्यापन के लिए वैध 12-अंकीय आधार संख्या दर्ज करें।" : "Please enter a valid 12-digit Aadhaar number for Owner Verification.");
			return;
		}
		if (verificationMethod === "ALTERNATIVE_GOV_ID" && (!alternativeIdType.trim() || !alternativeIdMasked.trim())) {
			setError(isHi ? "कृपया वैकल्पिक सरकारी आईडी विवरण दर्ज करें।" : "Please enter alternative government ID details.");
			return;
		}
		if (!identityDocFileId && !(isEditMode && hasExistingIdentityDoc)) {
			setError(isHi ? "कृपया मालिक / प्रबंधक पहचान दस्तावेज़ (PDF या छवि) अपलोड करें।" : "Please upload your Owner/Manager Identity Document (PDF or Image).");
			return;
		}
		if (!consentAccepted) {
			setError(isHi ? "कृपया पहचान सत्यापन और डेटा सहमति चेकबॉक्स को स्वीकार करें।" : "Please confirm the identity verification & data consent checkbox.");
			return;
		}
		setSubmitting(true);
		try {
			const primaryImg = images.find((i) => i.isPrimary) || images[0];
			const payload = {
				name: name.trim(),
				description: description.trim(),
				ownerManagerName: ownerManagerName.trim(),
				contactMobile: contactMobile.trim(),
				contactEmail: contactEmail.trim(),
				city: city.trim(),
				state: stateName.trim(),
				country: country.trim() || "India",
				fullAddress: fullAddress.trim(),
				googleMapsUrl: googleMapsUrl.trim(),
				...typeof latitude === "number" && typeof longitude === "number" ? {
					latitude,
					longitude
				} : {
					latitude: null,
					longitude: null
				},
				websiteUrl: websiteUrl.trim(),
				socialLinks: {
					instagram: instagram.trim(),
					youtube: youtube.trim()
				},
				establishmentYear: establishmentYear.trim() ? Number(establishmentYear) : null,
				admissionOpen,
				coverImageUrl: primaryImg?.url || "",
				logoUrl: primaryImg?.url || "",
				images,
				sports: sports.filter((s) => s.sportName.trim()).map(({ id: _clientKey, ...s }) => ({
					...s,
					genderBatches: normalizeGenderBatchList(s.genderBatches),
					feeMode: s.feeMode || "inherit",
					admissionFee: s.feeMode === "exact" || s.feeMode === "starting" ? s.admissionFee ?? null : null,
					monthlyFee: s.feeMode === "exact" || s.feeMode === "starting" ? s.monthlyFee ?? null : null,
					quarterlyFee: s.feeMode === "exact" || s.feeMode === "starting" ? s.quarterlyFee ?? null : null,
					annualFee: s.feeMode === "exact" || s.feeMode === "starting" ? s.annualFee ?? null : null,
					feeNotes: (s.feeNotes || "").trim()
				})),
				coaches: coaches.filter((c) => c.name.trim()),
				facilities: {
					...facilities,
					separateBoysGirlsHostel: facilities.hostelAvailable ? separateBoysGirls : false
				},
				hostelDetails: facilities.hostelAvailable ? {
					available: true,
					separateBoysGirls,
					hostelFee: hostelFee ? Number(hostelFee) : null,
					foodCharges: foodCharges ? Number(foodCharges) : null,
					roomSharingInfo: roomSharingInfo.trim(),
					detailsText: hostelDetailsText.trim()
				} : { available: false },
				feeDetails: {
					feeDisplayMode,
					currency: "INR",
					admissionFee: admissionFee ? Number(admissionFee) : null,
					monthlyFee: monthlyFee ? Number(monthlyFee) : null,
					quarterlyFee: quarterlyFee ? Number(quarterlyFee) : null,
					annualFee: annualFee ? Number(annualFee) : null,
					trialClassAvailable,
					freeTrialAvailable,
					scholarshipInfo: scholarshipInfo.trim(),
					notes: feeNotes.trim()
				}
			};
			if (!isEditMode || Boolean(identityDocFileId) || cleanedAadhaar.length > 0 || verificationMethod !== (existingAcademy?.identityVerification?.verificationMethod || "AADHAAR")) payload.identityVerification = {
				verificationMethod,
				...verificationMethod === "AADHAAR" && cleanedAadhaar ? { aadhaarNumber: cleanedAadhaar } : verificationMethod === "ALTERNATIVE_GOV_ID" ? {
					alternativeIdType: alternativeIdType.trim(),
					alternativeIdMasked: alternativeIdMasked.trim()
				} : {},
				...identityDocFileId ? { identityDocFileId } : {},
				consentAccepted
			};
			if (isEditMode && editAcademyId) {
				const res = await academyService.updateAcademy(editAcademyId, payload);
				window.dispatchEvent(new CustomEvent("maidanlive:profile-summary-changed"));
				setSuccess(res.pendingReverificationTriggered ? isHi ? "अकादमी संपादन सबमिट किया गया! आपका अपडेट लाइव होने से पहले एडमिन की स्वीकृति आवश्यक है।" : "Academy edits submitted! Admin approval is required before your updated details publish live." : isHi ? "अकादमी विवरण अपडेट कर समीक्षा के लिए सबमिट किए गए।" : "Academy details updated and submitted for review.");
				setTimeout(() => navigate("/my-academy"), 1100);
			} else {
				await academyService.createAcademy(payload);
				clearAcademyDraft();
				window.dispatchEvent(new CustomEvent("maidanlive:profile-summary-changed"));
				setSuccess(isHi ? "अकादमी सत्यापन के लिए सबमिट हो गई! मेरी अकादमी डैशबोर्ड पर जा रहे हैं..." : "Academy submitted for verification! Redirecting to My Academy dashboard...");
				setTimeout(() => navigate("/my-academy"), 900);
			}
		} catch (err) {
			setError(extractApiError(err, isEditMode ? isHi ? "अकादमी संपादन सबमिट करने में विफल।" : "Failed to submit academy edits." : isHi ? "अकादमी पंजीकरण सबमिट करने में विफल।" : "Failed to submit academy registration."));
		} finally {
			setSubmitting(false);
		}
	};
	if (loadingExisting) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "w-full mx-auto px-4 sm:px-6 lg:px-[2em] py-10 space-y-4",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-10 w-64 rounded-xl bg-slate-200 animate-pulse" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-72 rounded-2xl bg-slate-100 animate-pulse" })]
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "w-full mx-auto px-4 sm:px-6 lg:px-[2em] py-6 sm:py-8 space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-start justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "font-display text-2xl sm:text-3xl font-bold text-slate-900",
					children: isEditMode ? isHi ? `अकादमी संपादित करें · ${existingAcademy?.name || ""}` : `Edit Academy · ${existingAcademy?.name || ""}` : isHi ? "अपनी स्पोर्ट्स अकादमी पंजीकृत करें" : "Register Your Sports Academy"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-slate-500 mt-1",
					children: isEditMode ? isHi ? "नीचे कोई भी विवरण, फ़ोटो, कार्यक्रम, शुल्क या सत्यापन दस्तावेज़ अपडेट करें।" : "Update any details, photos, programs, fees, or verification documents below." : isHi ? "अपनी अकादमी का विवरण, 1–5 फ़ोटो, वैकल्पिक खेल कार्यक्रम/शुल्क और मालिक की आईडी सबमिट करें। एडमिन अनुमोदन के बाद ही यह सार्वजनिक निर्देशिका में प्रकाशित होगी।" : "Submit your academy details, 1–5 photos, optional sports programs/fees, and owner ID. Your academy publishes publicly once verified and approved by Admin."
				})] }), isEditMode && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
					to: "/my-academy",
					className: "px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold",
					children: isHi ? "मेरी अकादमी पर लौटें" : "Back to My Academy"
				})]
			}),
			isEditMode && existingAcademy?.approvalStatus === "APPROVED" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "bg-sky-50 border border-sky-200 rounded-xl p-4 flex items-start gap-3 text-xs text-sky-950",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "w-4 h-4 text-sky-700 shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: isHi ? "अपडेट प्रकाशित करने के लिए एडमिन पुनः-स्वीकृति आवश्यक:" : "Admin Re-Approval Required for Publishing Updates:" }),
					" ",
					isHi ? "एडमिन द्वारा आपके संपादित विवरण की समीक्षा तक आपकी वर्तमान स्वीकृत लिस्टिंग लाइव रहेगी। स्वीकृत होते ही नए बदलाव स्वतः प्रकाशित हो जाएंगे।" : "Your current approved listing remains live while your edited details are reviewed by Admin. Once approved, all new changes will publish automatically."
				] })]
			}),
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
			hasRestoredAcademyDraft && !isEditMode && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "p-3 rounded-xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-950",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "font-semibold",
					children: isHi ? "सहेजा गया अकादमी पंजीकरण ड्राफ़्ट स्वतः पुनर्स्थापित हो गया।" : "Saved academy registration draft restored automatically."
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: dismissAcademyDraftNotice,
						className: "px-2.5 py-1 rounded bg-white border border-amber-300 text-amber-900 font-semibold hover:bg-amber-100",
						children: isHi ? "रखें" : "Keep"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => {
							clearAcademyDraft();
							setName("");
							setDescription("");
							setFullAddress("");
							setGoogleMapsUrl("");
							setLatitude(null);
							setLongitude(null);
						},
						className: "px-2.5 py-1 rounded bg-red-50 border border-red-200 text-red-700 font-semibold hover:bg-red-100",
						children: isHi ? "ड्राफ़्ट हटाएं" : "Discard Draft"
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				onSubmit: handleSubmit,
				className: "space-y-6",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-display text-lg font-bold text-slate-900",
							children: isHi ? "1. अकादमी की बुनियादी व संपर्क जानकारी" : "1. Academy Basic & Contact Info"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 sm:grid-cols-2 gap-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "sm:col-span-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-semibold text-slate-700 mb-1",
										children: isHi ? "अकादमी का नाम *" : "Academy Name *"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										required: true,
										value: name,
										onChange: (e) => setName(e.target.value),
										placeholder: isHi ? "जैसे, चैंपियंस एलीट क्रिकेट एवं कबड्डी अकादमी" : "e.g., Champions Elite Cricket & Kabaddi Academy",
										className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-semibold text-slate-700 mb-1",
									children: isHi ? "मालिक / प्रबंधक का नाम *" : "Owner / Manager Name *"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									required: true,
									value: ownerManagerName,
									onChange: (e) => setOwnerManagerName(e.target.value),
									placeholder: isHi ? "जैसे, राजेश शर्मा" : "e.g., Rajesh Sharma",
									className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-semibold text-slate-700 mb-1",
									children: isHi ? "संपर्क मोबाइल *" : "Contact Mobile *"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "tel",
									required: true,
									value: contactMobile,
									onChange: (e) => setContactMobile(e.target.value),
									placeholder: "e.g., +91 98765 43210",
									className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-semibold text-slate-700 mb-1",
									children: isHi ? "संपर्क ईमेल" : "Contact Email"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "email",
									value: contactEmail,
									onChange: (e) => setContactEmail(e.target.value),
									placeholder: "e.g., contact@youracademy.in",
									className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-semibold text-slate-700 mb-1",
									children: isHi ? "स्थापना वर्ष" : "Establishment Year"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									inputMode: "numeric",
									value: establishmentYear,
									onChange: (e) => setEstablishmentYear(e.target.value),
									placeholder: isHi ? "जैसे, 2016" : "e.g., 2016",
									className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-semibold text-slate-700 mb-1",
									children: isHi ? "शहर *" : "City *"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									required: true,
									value: city,
									onChange: (e) => setCity(e.target.value),
									placeholder: isHi ? "जैसे, जयपुर" : "e.g., Jaipur",
									className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-semibold text-slate-700 mb-1",
									children: isHi ? "राज्य *" : "State *"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									required: true,
									value: stateName,
									onChange: (e) => setStateName(e.target.value),
									placeholder: isHi ? "जैसे, राजस्थान" : "e.g., Rajasthan",
									className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-semibold text-slate-700 mb-1",
									children: isHi ? "देश *" : "Country *"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									required: true,
									value: country,
									onChange: (e) => setCountry(e.target.value),
									placeholder: isHi ? "जैसे, भारत" : "e.g., India",
									className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "sm:col-span-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-semibold text-slate-700 mb-1",
										children: isHi ? "पूरा पता *" : "Full Address *"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										required: true,
										value: fullAddress,
										onChange: (e) => setFullAddress(e.target.value),
										placeholder: isHi ? "जैसे, प्लॉट 14, स्टेडियम रोड, सेक्टर 4" : "e.g., Plot 14, Stadium Road, Sector 4",
										className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-semibold text-slate-700 mb-1",
									children: isHi ? "Google मैप्स लिंक (वैकल्पिक)" : "Google Maps Link (Optional)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "url",
									value: googleMapsUrl,
									onChange: (e) => setGoogleMapsUrl(e.target.value),
									placeholder: "https://maps.google.com/...",
									className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "sm:col-span-2",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPinPicker, {
										latitude,
										longitude,
										locationLabel: [
											fullAddress,
											city,
											stateName
										].filter(Boolean).join(", "),
										onChange: (pin) => {
											setLatitude(pin.latitude);
											setLongitude(pin.longitude);
											if (!city.trim() && pin.city) setCity(pin.city);
											if (!stateName.trim() && pin.state) setStateName(pin.state);
											if (!fullAddress.trim() && pin.addressLabel) setFullAddress(pin.addressLabel);
											if (!googleMapsUrl.trim() && pin.googleMapsUrl) setGoogleMapsUrl(pin.googleMapsUrl);
										},
										onClear: () => {
											setLatitude(null);
											setLongitude(null);
										}
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-semibold text-slate-700 mb-1",
									children: isHi ? "वेबसाइट URL (वैकल्पिक)" : "Website URL (Optional)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "url",
									value: websiteUrl,
									onChange: (e) => setWebsiteUrl(e.target.value),
									placeholder: "https://www.youracademy.com",
									className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-semibold text-slate-700 mb-1",
									children: isHi ? "इंस्टाग्राम लिंक (वैकल्पिक)" : "Instagram Link (Optional)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: instagram,
									onChange: (e) => setInstagram(e.target.value),
									placeholder: "https://instagram.com/youracademy",
									className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs font-semibold text-slate-700 mb-1",
									children: isHi ? "यूट्यूब चैनल (वैकल्पिक)" : "YouTube Channel (Optional)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: youtube,
									onChange: (e) => setYoutube(e.target.value),
									placeholder: "https://youtube.com/@youracademy",
									className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "sm:col-span-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-semibold text-slate-700 mb-1",
										children: isHi ? "अकादमी के बारे में *" : "About Academy *"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
										rows: 3,
										required: true,
										value: description,
										onChange: (e) => setDescription(e.target.value),
										placeholder: isHi ? "प्रशिक्षण दृष्टिकोण, मैदान, सुरक्षा और खिलाड़ी सहायता के बारे में बताएं..." : "Describe training philosophy, grounds, safety, and athlete support...",
										className: "w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "flex items-center gap-2 text-sm font-semibold text-slate-800 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: admissionOpen,
										onChange: (e) => setAdmissionOpen(e.target.checked)
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "प्रवेश अभी खुले हैं" : "Admissions Currently Open" })]
								})
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "font-display text-lg font-bold text-slate-900",
								children: isHi ? `2. अकादमी फ़ोटो (${images.length}/5 आवश्यक) *` : `2. Academy Photos (${images.length}/5 Required) *`
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500",
								children: isHi ? "अपने प्रशिक्षण मैदान, इनडोर हॉल या टर्फ की कम से कम 1 और अधिकतम 5 वास्तविक फ़ोटो अपलोड करें।" : "Upload at least 1 and up to 5 real photos of your training ground, indoor hall, or turf."
							})] }), images.length < 5 && (Capacitor.isNativePlatform() ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: uploadingImages,
									onClick: () => {
										pickNativeImageAsFile({
											source: "CAMERA",
											quality: 86,
											fileNamePrefix: "academy"
										}).then((f) => f && handleGalleryFiles([f])).catch((err) => setError(err instanceof Error ? err.message : "Camera error."));
									},
									className: "inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold disabled:opacity-50",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "कैमरा" : "Camera" })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: uploadingImages,
									onClick: () => {
										pickNativeGalleryImagesAsFiles({
											limit: Math.max(1, 5 - images.length),
											quality: 86,
											fileNamePrefix: "academy"
										}).then((fs) => {
											if (fs.length > 0) handleGalleryFiles(fs);
										}).catch((err) => setError(err instanceof Error ? err.message : "Gallery error."));
									},
									className: "inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold disabled:opacity-50",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ImagePlus, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: uploadingImages ? isHi ? "अपलोड हो रहा है..." : "Uploading..." : isHi ? "फ़ोटो अपलोड करें" : "Upload Photos" })]
								})]
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ImagePlus, { className: "w-4 h-4" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: uploadingImages ? isHi ? "अपलोड हो रहा है..." : "Uploading..." : isHi ? "फ़ोटो अपलोड करें" : "Upload Photos" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "file",
										accept: "image/*",
										multiple: true,
										className: "hidden",
										disabled: uploadingImages,
										onChange: (e) => handleGalleryUpload(e.target.files)
									})
								]
							}))]
						}), images.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "border border-dashed border-amber-300 bg-amber-50/60 rounded-xl p-6 text-center text-xs text-amber-900 flex flex-col items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "w-5 h-5 text-amber-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "पंजीकरण सबमिट करने के लिए कम से कम 1 अकादमी फ़ोटो अनिवार्य है।" : "At least 1 academy photo is mandatory to submit registration." })]
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3",
							children: images.map((img, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "relative rounded-xl overflow-hidden border border-slate-200 bg-slate-100 aspect-video group",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppImage, {
									src: img.url,
									alt: `Academy upload ${idx + 1}`,
									variant: "academy",
									maxWidth: 360,
									showRetryButton: true,
									className: "w-full h-full"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "absolute inset-x-0 bottom-0 p-1.5 bg-slate-950/75 flex items-center justify-between text-[11px] text-white",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => setPrimaryImage(idx),
										className: `inline-flex items-center gap-1 font-semibold ${img.isPrimary ? "text-amber-300" : "text-slate-300 hover:text-white"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Star, { className: `w-3 h-3 ${img.isPrimary ? "fill-current" : ""}` }), img.isPrimary ? isHi ? "कवर" : "Cover" : isHi ? "कवर सेट करें" : "Set Cover"]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => removeImage(idx),
										"aria-label": isHi ? "फ़ोटो हटाएं" : "Remove image",
										className: "text-red-300 hover:text-red-200",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" })
									})]
								})]
							}, `${img.fileId || img.url}-${idx}`))
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col sm:flex-row sm:items-center justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "font-display text-lg font-bold text-slate-900",
								children: isHi ? "3. खेल कार्यक्रम व खेल-वार शुल्क (वैकल्पिक)" : "3. Sports Programs & Game-Wise Fees (Optional)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500",
								children: isHi ? "प्रशिक्षण दिन चुनें, बैच समय सेट करें, आयु वर्ग चुनें और आवश्यकतानुसार प्रत्येक खेल के लिए अलग शुल्क तय करें।" : "Tap training days, select batch timings, pick age groups, and set separate fees per sport if needed."
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: addSportProgram,
								className: "w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-xs",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-4 h-4" }), isHi ? "खेल कार्यक्रम जोड़ें" : "Add Sport Program"]
							})]
						}), sports.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-center space-y-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-600",
								children: isHi ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
									"अभी कोई खेल नहीं जोड़ा गया है। अलग शुल्क और समय के साथ क्रिकेट, फ़ुटबॉल, वॉलीबॉल या कई खेल जोड़ने के लिए",
									" ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "खेल कार्यक्रम जोड़ें" }),
									" दबाएं।"
								] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
									"No sports added yet. Tap ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Add Sport Program" }),
									" to add Cricket, Football, Volleyball, or multiple sports with separate fees and schedules."
								] })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: addSportProgram,
								className: "min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-xs font-bold text-slate-800",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-4 h-4" }), isHi ? "पहला खेल कार्यक्रम जोड़ें" : "Add First Sport Program"]
							})]
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "space-y-4",
							children: sports.map((sp, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SportProgramEditorCard, {
								program: sp,
								index: idx,
								totalSports: sports.length,
								onChange: (updated) => setSports((prev) => prev.map((item, i) => i === idx ? updated : item)),
								onRemove: () => setSports((prev) => prev.filter((_, i) => i !== idx))
							}, sp.id || `sport-${idx}`))
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "font-display text-lg font-bold text-slate-900",
								children: isHi ? "4. सामान्य शुल्क संरचना (वैकल्पिक)" : "4. General Fee Structure (Optional)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500 mt-0.5",
								children: isHi ? "सभी खेलों पर लागू डिफ़ॉल्ट अकादमी शुल्क (जब तक ऊपर किसी खेल का अलग कस्टम शुल्क न हो)।" : "Default academy fee applied across games (unless a sport above has its own custom fee)."
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-1 sm:grid-cols-3 gap-2",
								children: [
									{
										id: "exact",
										label: isHi ? "सटीक शुल्क दिखाएं" : "Show Exact Fees"
									},
									{
										id: "starting",
										label: isHi ? "न्यूनतम शुल्क से शुरू" : "Starting From Fees"
									},
									{
										id: "contact",
										label: isHi ? "शुल्क के लिए अकादमी से संपर्क करें" : "Contact Academy for Fees"
									}
								].map((mode) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									"aria-pressed": feeDisplayMode === mode.id,
									onClick: () => setFeeDisplayMode(mode.id),
									className: `min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors ${feeDisplayMode === mode.id ? "bg-[#EA580C] text-white border-[#EA580C] shadow-xs" : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"}`,
									children: mode.label
								}, mode.id))
							}),
							feeDisplayMode !== "contact" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-2 sm:grid-cols-4 gap-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-semibold text-slate-700 mb-1",
										children: isHi ? "प्रवेश शुल्क (₹)" : "Admission Fee (₹)"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "number",
										inputMode: "numeric",
										min: 0,
										value: admissionFee,
										onChange: (e) => setAdmissionFee(e.target.value),
										placeholder: "e.g., 1500",
										className: "w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-semibold text-slate-700 mb-1",
										children: isHi ? "मासिक शुल्क (₹)" : "Monthly Fee (₹)"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "number",
										inputMode: "numeric",
										min: 0,
										value: monthlyFee,
										onChange: (e) => setMonthlyFee(e.target.value),
										placeholder: "e.g., 2500",
										className: "w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-semibold text-slate-700 mb-1",
										children: isHi ? "तिमाही शुल्क (₹)" : "Quarterly Fee (₹)"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "number",
										inputMode: "numeric",
										min: 0,
										value: quarterlyFee,
										onChange: (e) => setQuarterlyFee(e.target.value),
										placeholder: "e.g., 7000",
										className: "w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-semibold text-slate-700 mb-1",
										children: isHi ? "वार्षिक शुल्क (₹)" : "Annual Fee (₹)"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "number",
										inputMode: "numeric",
										min: 0,
										value: annualFee,
										onChange: (e) => setAnnualFee(e.target.value),
										placeholder: "e.g., 24000",
										className: "w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
									})] })
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap gap-5 text-xs",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "inline-flex items-center gap-2 font-medium text-slate-700",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: trialClassAvailable,
										onChange: (e) => setTrialClassAvailable(e.target.checked)
									}), isHi ? "ट्रायल सत्र उपलब्ध" : "Trial Sessions Available"]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "inline-flex items-center gap-2 font-medium text-slate-700",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: freeTrialAvailable,
										onChange: (e) => setFreeTrialAvailable(e.target.checked)
									}), isHi ? "निःशुल्क ट्रायल उपलब्ध" : "Free Trial Available"]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: scholarshipInfo,
									onChange: (e) => setScholarshipInfo(e.target.value),
									placeholder: isHi ? "छात्रवृत्ति / शुल्क रियायत जानकारी (वैकल्पिक)" : "Scholarship / Fee concession info (optional)",
									className: "w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: feeNotes,
									onChange: (e) => setFeeNotes(e.target.value),
									placeholder: isHi ? "अतिरिक्त शुल्क नोट्स (वैकल्पिक)" : "Additional fee notes (optional)",
									className: "w-full min-h-[40px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
								})]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "font-display text-lg font-bold text-slate-900",
								children: isHi ? "5. सुविधाएं एवं हॉस्टल" : "5. Facilities & Hostel"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs",
								children: FACILITY_OPTIONS.map((opt) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 bg-slate-50 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: Boolean(facilities[opt.key]),
										onChange: (e) => setFacilities((prev) => ({
											...prev,
											[opt.key]: e.target.checked
										}))
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-medium text-slate-800",
										children: isHi ? opt.labelHi : opt.label
									})]
								}, opt.key))
							}),
							facilities.hostelAvailable && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "bg-sky-50 border border-sky-200 rounded-xl p-4 space-y-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "text-sm font-bold text-sky-950",
										children: isHi ? "हॉस्टल विवरण" : "Hostel Details"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "inline-flex items-center gap-2 text-xs font-medium text-sky-950 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "checkbox",
											checked: separateBoysGirls,
											onChange: (e) => setSeparateBoysGirls(e.target.checked)
										}), isHi ? "लड़कों व लड़कियों के लिए अलग हॉस्टल उपलब्ध" : "Separate Boys & Girls Hostel Available"]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid grid-cols-1 sm:grid-cols-3 gap-3",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "block text-xs font-semibold text-sky-900 mb-1",
												children: isHi ? "हॉस्टल शुल्क (₹/माह)" : "Hostel Fee (₹/mo)"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "number",
												inputMode: "numeric",
												min: 0,
												value: hostelFee,
												onChange: (e) => setHostelFee(e.target.value),
												placeholder: "e.g., 5500",
												className: "w-full min-h-[40px] px-3 py-1.5 text-sm bg-white border border-sky-300 rounded-lg"
											})] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "block text-xs font-semibold text-sky-900 mb-1",
												children: isHi ? "भोजन / मेस शुल्क (₹/माह)" : "Food / Mess Charges (₹/mo)"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "number",
												inputMode: "numeric",
												min: 0,
												value: foodCharges,
												onChange: (e) => setFoodCharges(e.target.value),
												placeholder: "e.g., 3000",
												className: "w-full min-h-[40px] px-3 py-1.5 text-sm bg-white border border-sky-300 rounded-lg"
											})] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "block text-xs font-semibold text-sky-900 mb-1",
												children: isHi ? "रूम शेयरिंग" : "Room Sharing"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												value: roomSharingInfo,
												onChange: (e) => setRoomSharingInfo(e.target.value),
												placeholder: isHi ? "जैसे, 2 / 3 शेयरिंग" : "e.g., 2 / 3 sharing",
												className: "w-full min-h-[40px] px-3 py-1.5 text-sm bg-white border border-sky-300 rounded-lg"
											})] })
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
										rows: 2,
										value: hostelDetailsText,
										onChange: (e) => setHostelDetailsText(e.target.value),
										placeholder: isHi ? "हॉस्टल नियम, वार्डन देखरेख और भोजन समय..." : "Hostel rules, warden supervision, and meal schedule...",
										className: "w-full px-3 py-2 text-sm bg-white border border-sky-300 rounded-lg"
									})
								]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "font-display text-lg font-bold text-slate-900",
								children: isHi ? "6. कोच (वैकल्पिक)" : "6. Coaches (Optional)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500",
								children: isHi ? "प्रमाणित कोच और पूर्व खिलाड़ियों का विवरण दिखाएं।" : "Highlight certified coaches and former athletes."
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: addCoach,
								className: "inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-4 h-4" }), isHi ? "कोच जोड़ें" : "Add Coach"]
							})]
						}), coaches.map((c, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-3",
									children: [c.photoUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppImage, {
										src: c.photoUrl,
										alt: c.name || `Coach ${idx + 1}`,
										name: c.name || `Coach ${idx + 1}`,
										variant: "player",
										maxWidth: 160,
										className: "w-14 h-14 rounded-xl border border-slate-300 shrink-0"
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "w-14 h-14 rounded-xl bg-slate-200 text-slate-600 flex items-center justify-center text-sm font-bold shrink-0",
										children: (c.name || "C").trim().charAt(0).toUpperCase() || "C"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ImagePlus, { className: "w-3.5 h-3.5" }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: uploadingCoachPhotoIdx === idx ? isHi ? "अपलोड हो रहा है..." : "Uploading..." : c.photoUrl ? isHi ? "फ़ोटो बदलें" : "Change Photo" : isHi ? "कोच फ़ोटो अपलोड करें" : "Upload Coach Photo" }),
												Capacitor.isNativePlatform() && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													disabled: uploadingCoachPhotoIdx === idx,
													onClick: (e) => {
														e.preventDefault();
														pickNativeImageAsFile({
															source: "PROMPT",
															quality: 86,
															fileNamePrefix: "coach"
														}).then((f) => f && handleCoachPhotoUpload(idx, f)).catch((err) => setError(err instanceof Error ? err.message : "Camera/Gallery error."));
													},
													className: "sr-only",
													"aria-hidden": "true"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "file",
													accept: "image/*",
													className: "hidden",
													disabled: uploadingCoachPhotoIdx === idx,
													onClick: (e) => {
														if (Capacitor.isNativePlatform()) {
															e.preventDefault();
															pickNativeImageAsFile({
																source: "PROMPT",
																quality: 86,
																fileNamePrefix: "coach"
															}).then((f) => f && handleCoachPhotoUpload(idx, f)).catch((err) => setError(err instanceof Error ? err.message : "Camera/Gallery error."));
														}
													},
													onChange: (e) => handleCoachPhotoUpload(idx, e.target.files?.[0] || null)
												})
											]
										}), c.photoUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => setCoaches((prev) => prev.map((x, i) => i === idx ? {
												...x,
												photoUrl: ""
											} : x)),
											className: "min-h-[38px] px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-slate-600 hover:text-red-600",
											children: isHi ? "फ़ोटो हटाएं" : "Remove Photo"
										})]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setCoaches((prev) => prev.filter((_, i) => i !== idx)),
									className: "min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-xs font-semibold text-red-700",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "कोच हटाएं" : "Remove Coach" })]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-[11px] font-semibold text-slate-600 mb-1",
										children: isHi ? "कोच का नाम *" : "Coach Name *"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										value: c.name,
										onChange: (e) => setCoaches((prev) => prev.map((x, i) => i === idx ? {
											...x,
											name: e.target.value
										} : x)),
										placeholder: isHi ? "जैसे, विक्रम राठौड़" : "e.g., Vikram Rathore",
										className: "w-full min-h-[42px] px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-[11px] font-semibold text-slate-600 mb-1",
										children: isHi ? "भूमिका / पद" : "Role / Designation"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										value: c.role || "",
										onChange: (e) => setCoaches((prev) => prev.map((x, i) => i === idx ? {
											...x,
											role: e.target.value
										} : x)),
										placeholder: isHi ? "जैसे, मुख्य कोच / बॉलिंग कोच" : "e.g., Head Coach / Bowling Coach",
										className: "w-full min-h-[42px] px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-[11px] font-semibold text-slate-600 mb-1",
										children: isHi ? "खेल" : "Sport"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										value: c.sportName || "",
										onChange: (e) => setCoaches((prev) => prev.map((x, i) => i === idx ? {
											...x,
											sportName: e.target.value
										} : x)),
										placeholder: isHi ? "जैसे, क्रिकेट / कबड्डी" : "e.g., Cricket / Kabaddi",
										className: "w-full min-h-[42px] px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-[11px] font-semibold text-slate-600 mb-1",
										children: isHi ? "अनुभव (वर्ष)" : "Experience (Years)"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "number",
										inputMode: "numeric",
										min: 0,
										max: 80,
										value: c.experienceYears ?? "",
										onChange: (e) => setCoaches((prev) => prev.map((x, i) => i === idx ? {
											...x,
											experienceYears: e.target.value === "" ? null : Number(e.target.value)
										} : x)),
										placeholder: "e.g., 8",
										className: "w-full min-h-[42px] px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "sm:col-span-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-[11px] font-semibold text-slate-600 mb-1",
											children: isHi ? "योग्यता व प्रमाणपत्र" : "Qualifications & Certifications"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											value: c.qualifications || "",
											onChange: (e) => setCoaches((prev) => prev.map((x, i) => i === idx ? {
												...x,
												qualifications: e.target.value
											} : x)),
											placeholder: "e.g., NIS Diploma / BCCI Level-1 / AFC C-License",
											className: "w-full min-h-[42px] px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "sm:col-span-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-[11px] font-semibold text-slate-600 mb-1",
											children: isHi ? "कोच की उपलब्धियाँ व मुख्य बिंदु" : "Coach Achievements & Highlights"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											value: c.achievements || "",
											onChange: (e) => setCoaches((prev) => prev.map((x, i) => i === idx ? {
												...x,
												achievements: e.target.value
											} : x)),
											placeholder: isHi ? "जैसे, पूर्व रणजी खिलाड़ी · 15+ राज्य व राष्ट्रीय खिलाड़ियों को प्रशिक्षण" : "e.g., Ex-Ranji Player · Trained 15+ State & National athletes",
											className: "w-full min-h-[42px] px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg"
										})]
									})
								]
							})]
						}, idx))]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-start gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "w-5 h-5 text-emerald-700 shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "font-display text-lg font-bold text-slate-900",
									children: isHi ? "7. मालिक / प्रबंधक पहचान सत्यापन *" : "7. Owner / Manager Identity Verification *"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-600 mt-0.5",
									children: isHi ? "आधार संख्या AES-256-GCM द्वारा एन्क्रिप्टेड और मास्क की जाती है। दस्तावेज़ केवल अधिकृत MaidanLive सत्यापन एडमिन को ही दिखाई देते हैं।" : "Aadhaar numbers are AES-256-GCM encrypted and strictly masked. Documents are accessible only to authorized MaidanLive verification admins."
								})] })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									"aria-pressed": verificationMethod === "AADHAAR",
									onClick: () => setVerificationMethod("AADHAAR"),
									className: `min-h-[40px] px-4 py-2 rounded-lg text-xs font-semibold border transition-colors ${verificationMethod === "AADHAAR" ? "bg-[#EA580C] text-white border-[#EA580C] shadow-xs" : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"}`,
									children: isHi ? "आधार सत्यापन" : "Aadhaar Verification"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									"aria-pressed": verificationMethod === "ALTERNATIVE_GOV_ID",
									onClick: () => setVerificationMethod("ALTERNATIVE_GOV_ID"),
									className: `min-h-[40px] px-4 py-2 rounded-lg text-xs font-semibold border transition-colors ${verificationMethod === "ALTERNATIVE_GOV_ID" ? "bg-[#EA580C] text-white border-[#EA580C] shadow-xs" : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"}`,
									children: isHi ? "वैकल्पिक सरकारी आईडी" : "Alternative Government ID"
								})]
							}),
							verificationMethod === "AADHAAR" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "max-w-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "block text-xs font-semibold text-slate-700 mb-1",
									children: [
										isHi ? "12-अंकीय आधार संख्या" : "12-Digit Aadhaar Number",
										" ",
										isEditMode && hasExistingIdentityDoc ? isHi ? "(मौजूदा रखने के लिए खाली छोड़ें)" : "(Leave blank to keep existing)" : "*"
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									inputMode: "numeric",
									maxLength: 14,
									value: aadhaarNumber,
									onChange: (e) => setAadhaarNumber(e.target.value),
									placeholder: existingAcademy?.identityVerification?.aadhaarMasked || "XXXX XXXX 1234",
									className: "w-full min-h-[42px] px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
								})]
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: alternativeIdType,
									onChange: (e) => setAlternativeIdType(e.target.value),
									placeholder: isHi ? "आईडी प्रकार (पासपोर्ट / पैन / ड्राइविंग लाइसेंस)" : "ID Type (Passport / PAN / Driving License)",
									className: "min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: alternativeIdMasked,
									onChange: (e) => setAlternativeIdMasked(e.target.value),
									placeholder: isHi ? "आईडी संदर्भ संख्या" : "ID Reference Number",
									className: "min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex items-center gap-2 text-xs",
									children: identityDocFileId || isEditMode && hasExistingIdentityDoc ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-4 h-4 text-emerald-600 shrink-0" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-semibold text-emerald-800",
											children: [isHi ? "संलग्न: " : "Attached: ", identityDocName || (isHi ? "मौजूदा सत्यापित दस्तावेज़" : "Existing Verified Document")]
										}),
										(identityDocMimeType === "application/pdf" || identityDocName.toLowerCase().endsWith(".pdf")) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "px-1.5 py-0.5 rounded bg-red-100 text-red-700 text-[10px] font-bold",
											children: "PDF"
										}),
										(identityDocMimeType.startsWith("image/") || /\.(jpg|jpeg|png|webp)$/i.test(identityDocName)) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 text-[10px] font-bold",
											children: "IMAGE"
										})
									] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, { className: "w-4 h-4 text-slate-500 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-semibold text-slate-700",
										children: isHi ? "आधार / मालिक पहचान दस्तावेज़ अपलोड करें (PDF, JPG, PNG, WebP — अधिकतम 10 MB) *" : "Upload Aadhaar / Owner Identity Document (PDF, JPG, PNG, WebP — max 10 MB) *"
									})] })
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Upload, { className: "w-3.5 h-3.5" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: uploadingIdDoc ? isHi ? "अपलोड हो रहा है..." : "Uploading..." : identityDocFileId || isEditMode && hasExistingIdentityDoc ? isHi ? "दस्तावेज़ बदलें (PDF / छवि)" : "Replace Document (PDF / Image)" : isHi ? "PDF या छवि अपलोड करें" : "Upload PDF or Image" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "file",
											accept: ".pdf,.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp,application/pdf",
											className: "hidden",
											disabled: uploadingIdDoc,
											onChange: (e) => handleIdentityDocUpload(e.target.files?.[0] || null)
										})
									]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer pt-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "checkbox",
									checked: consentAccepted,
									onChange: (e) => setConsentAccepted(e.target.checked),
									className: "mt-0.5"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isHi ? "मैं पुष्टि करता हूँ कि मैं इस स्पोर्ट्स अकादमी को पंजीकृत करने के लिए अधिकृत हूँ और MaidanLive द्वारा एन्क्रिप्टेड पहचान सत्यापन के लिए सहमति देता हूँ।" : "I confirm that I am authorized to register this sports academy and consent to encrypted identity verification by MaidanLive." })]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
							to: isEditMode ? "/my-academy" : "/academies",
							className: "min-h-[48px] px-5 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-bold text-center inline-flex items-center justify-center",
							children: isHi ? "रद्द करें" : "Cancel"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "submit",
							disabled: submitting,
							className: "min-h-[48px] px-6 py-3 rounded-xl bg-[#EA580C] hover:bg-[#DC4C04] text-white text-sm font-bold shadow-sm disabled:opacity-50",
							children: submitting ? isHi ? "सबमिट हो रहा है..." : "Submitting..." : isEditMode ? existingAcademy?.approvalStatus === "APPROVED" ? isHi ? "एडमिन स्वीकृति के लिए संपादन सबमिट करें" : "Submit Edits for Admin Approval" : isHi ? "अकादमी सहेजें व पुनः सबमिट करें" : "Save & Resubmit Academy" : isHi ? "सत्यापन के लिए अकादमी सबमिट करें" : "Submit Academy for Verification"
						})]
					})
				]
			})
		]
	});
}
export { AcademyRegistrationPage };
