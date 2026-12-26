import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, Cn as LoaderCircle, J as Sparkles, Wr as Clock, hi as Calendar, ri as CircleCheck } from "./icons-vendor-BrH_wgPl.js";
import { r as Link, t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
import { Mt as academyService, d as Modal, jt as FeedbackBanner } from "./index-DPk2Ckn0.js";
import { t as useAuth } from "./useAuth-GOldhoGN.js";
import { p as extractApiError } from "./httpClient-DDeKIgOY.js";
// src/components/academies/BookTrialModal.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var TIME_SLOTS = [
	"Morning Session (6:00 – 9:00 AM)",
	"Afternoon Batch (3:00 – 5:00 PM)",
	"Evening Lights (5:30 – 8:00 PM)",
	"Weekend Trial Batch"
];
var EXPERIENCE_LEVELS = [
	"Beginner",
	"Intermediate / Club",
	"District / State Level"
];
function getDefaultTomorrowIso() {
	const d = /* @__PURE__ */ new Date();
	d.setDate(d.getDate() + 1);
	return d.toISOString().slice(0, 10);
}
function BookTrialModal({ open, academy, defaultSportName, onClose, onBooked }) {
	const { customerUser } = useAuth();
	const sports = academy?.sports || [];
	const [selectedSport, setSelectedSport] = (0, import_react.useState)("");
	const [preferredDate, setPreferredDate] = (0, import_react.useState)(getDefaultTomorrowIso);
	const [preferredSlot, setPreferredSlot] = (0, import_react.useState)(TIME_SLOTS[0]);
	const [experienceLevel, setExperienceLevel] = (0, import_react.useState)(EXPERIENCE_LEVELS[0]);
	const [ageGroup, setAgeGroup] = (0, import_react.useState)("");
	const [notes, setNotes] = (0, import_react.useState)("");
	const [submitting, setSubmitting] = (0, import_react.useState)(false);
	const [error, setError] = (0, import_react.useState)(null);
	const [bookedThread, setBookedThread] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		if (!open) {
			setError(null);
			setBookedThread(null);
			setSubmitting(false);
			return;
		}
		setBookedThread(null);
		setError(null);
		setPreferredDate(getDefaultTomorrowIso());
		setSelectedSport(defaultSportName || sports[0]?.sportName || "General Training");
	}, [
		open,
		defaultSportName,
		academy?.id
	]);
	const activeProgram = (0, import_react.useMemo)(() => sports.find((s) => s.sportName === selectedSport) || null, [sports, selectedSport]);
	if (!academy) return null;
	const trialFeeLabel = Boolean(academy.feeDetails?.freeTrialAvailable) ? "Free Demo Trial" : academy.feeDetails?.trialFee ? `Trial Fee ₹${academy.feeDetails.trialFee}` : "Trial / Assessment Session";
	async function handleSubmit(e) {
		e.preventDefault();
		if (!academy) return;
		try {
			setSubmitting(true);
			setError(null);
			const summaryLines = [
				`Trial Session Request — ${selectedSport}`,
				`Date: ${preferredDate || "Flexible"} · ${preferredSlot}`,
				`Level: ${experienceLevel}${ageGroup.trim() ? ` · Age Group: ${ageGroup.trim()}` : ""}`
			];
			if (notes.trim()) summaryLines.push(`Note: ${notes.trim()}`);
			const res = await academyService.startEnquiry(academy.id, {
				enquiryKind: "TRIAL_BOOKING",
				sportInterest: selectedSport,
				ageGroup: ageGroup.trim() || void 0,
				message: summaryLines.join("\n"),
				trialBooking: {
					sportProgramId: activeProgram?.id || "",
					sportName: selectedSport,
					preferredDate,
					preferredSlot,
					experienceLevel
				}
			});
			setBookedThread(res.thread);
			onBooked?.(res.thread);
		} catch (err) {
			setError(extractApiError(err, "Unable to submit trial request right now."));
		} finally {
			setSubmitting(false);
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
		open,
		onClose,
		title: "Book a Trial Session",
		subtitle: `${academy.name} · ${[academy.city, academy.state].filter(Boolean).join(", ")}`,
		maxWidthClass: "max-w-lg",
		children: !customerUser ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "p-4 rounded-xl bg-slate-50 border border-slate-200 text-center space-y-3",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "text-sm text-slate-700 font-medium",
				children: [
					"Sign in to book your trial slot and receive instant confirmation from ",
					academy.name,
					"."
				]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
				to: "/login",
				onClick: onClose,
				className: "inline-flex items-center justify-center min-h-[44px] px-5 rounded-lg bg-[#EA580C] hover:bg-orange-700 text-white text-sm font-bold",
				children: "Sign In to Book Trial"
			})]
		}) : bookedThread ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "p-5 rounded-xl bg-emerald-50 border border-emerald-200 text-center space-y-4",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-9 h-9 text-emerald-600 mx-auto" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
						className: "text-base font-bold text-slate-900",
						children: "Trial Request Sent"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-xs text-slate-600",
						children: [
							academy.name,
							" received your ",
							selectedSport,
							" trial request for",
							" ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-semibold tabular-nums",
								children: preferredDate
							}),
							" (",
							preferredSlot,
							")."
						]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex flex-wrap items-center justify-center gap-2",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: onClose,
						className: "min-h-[44px] px-5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold",
						children: "Done"
					})
				})
			]
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
			onSubmit: handleSubmit,
			className: "space-y-4",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FeedbackBanner, {
					type: "error",
					message: error,
					onDismiss: () => setError(null)
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "inline-flex items-center gap-1.5 font-semibold text-slate-800",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "w-3.5 h-3.5 text-[#EA580C]" }), trialFeeLabel]
					}), activeProgram?.trainingTimings ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "truncate max-w-[200px] text-slate-500",
						children: activeProgram.trainingTimings
					}) : null]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
					htmlFor: "trial-sport-select",
					className: "block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5",
					children: "Sport Program"
				}), sports.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
					id: "trial-sport-select",
					value: selectedSport,
					onChange: (e) => setSelectedSport(e.target.value),
					className: "w-full min-h-[44px] px-3 rounded-lg border border-slate-300 bg-white text-sm text-slate-900",
					children: sports.map((sp) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
						value: sp.sportName,
						children: [sp.sportName, sp.category ? ` (${sp.category})` : ""]
					}, sp.id || sp.sportName))
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					id: "trial-sport-select",
					type: "text",
					value: selectedSport,
					onChange: (e) => setSelectedSport(e.target.value),
					placeholder: "e.g. Cricket, Kabaddi, Football",
					required: true,
					className: "w-full min-h-[44px] px-3 rounded-lg border border-slate-300 bg-white text-sm text-slate-900"
				})] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						htmlFor: "trial-date-input",
						className: "block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "inline-flex items-center gap-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Calendar, { className: "w-3.5 h-3.5" }), " Preferred Date"]
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						id: "trial-date-input",
						type: "date",
						required: true,
						min: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10),
						value: preferredDate,
						onChange: (e) => setPreferredDate(e.target.value),
						className: "w-full min-h-[44px] px-3 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 tabular-nums"
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						htmlFor: "trial-slot-select",
						className: "block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "inline-flex items-center gap-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "w-3.5 h-3.5" }), " Preferred Batch"]
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
						id: "trial-slot-select",
						value: preferredSlot,
						onChange: (e) => setPreferredSlot(e.target.value),
						className: "w-full min-h-[44px] px-3 rounded-lg border border-slate-300 bg-white text-sm text-slate-900",
						children: TIME_SLOTS.map((slot) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: slot,
							children: slot
						}, slot))
					})] })]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						htmlFor: "trial-level-select",
						className: "block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5",
						children: "Skill Level"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
						id: "trial-level-select",
						value: experienceLevel,
						onChange: (e) => setExperienceLevel(e.target.value),
						className: "w-full min-h-[44px] px-3 rounded-lg border border-slate-300 bg-white text-sm text-slate-900",
						children: EXPERIENCE_LEVELS.map((lvl) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: lvl,
							children: lvl
						}, lvl))
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						htmlFor: "trial-age-input",
						className: "block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5",
						children: "Age Group (Optional)"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						id: "trial-age-input",
						type: "text",
						value: ageGroup,
						onChange: (e) => setAgeGroup(e.target.value),
						placeholder: "e.g. U-16, U-19, Senior",
						maxLength: 40,
						className: "w-full min-h-[44px] px-3 rounded-lg border border-slate-300 bg-white text-sm text-slate-900"
					})] })]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
					htmlFor: "trial-notes-input",
					className: "block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5",
					children: "Playing Position / Note (Optional)"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
					id: "trial-notes-input",
					rows: 2,
					value: notes,
					onChange: (e) => setNotes(e.target.value),
					maxLength: 350,
					placeholder: "e.g. Right-arm medium pacer looking for morning academy batch.",
					className: "w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-900"
				})] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-end gap-2 pt-2 border-t border-slate-100",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: onClose,
						className: "min-h-[44px] px-4 rounded-lg border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50",
						children: "Cancel"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "submit",
						disabled: submitting,
						className: "min-h-[44px] inline-flex items-center gap-2 px-5 rounded-lg bg-[#EA580C] hover:bg-orange-700 disabled:opacity-50 text-white text-sm font-bold",
						children: [submitting ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-4 h-4 animate-spin" }) : null, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: submitting ? "Booking…" : "Confirm Trial Request" })]
					})]
				})
			]
		})
	});
}
export { BookTrialModal as t };
