import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, At as Plus, Cn as LoaderCircle, Cr as ExternalLink, D as Trophy, Fi as Award, It as Phone, Jr as ClipboardCheck, Q as SlidersHorizontal, Ti as BookmarkPlus, Vi as ArrowLeft, Wr as Clock, Xr as CircleX, fn as Medal, ir as GitBranch, j as Trash2, li as Check, mn as MapPin, ri as CircleCheck, wt as RefreshCw, xr as Eye, zi as ArrowRight, zt as PenLine } from "./icons-vendor-BrH_wgPl.js";
import { f as useSearchParams, r as Link, t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
import { n as useQueryClient } from "./QueryClientProvider-DWxwSZOq.js";
import { T as axios, p as extractApiError } from "./httpClient-DDeKIgOY.js";
import { t as entityService } from "./entityService-C8057SqB.js";
import { t as platformOpsService } from "./platformOpsService-YNQKld8F.js";
import { c as useScrollRestoration, t as useAuth } from "./useAuth-GOldhoGN.js";
import { r as queryKeys, t as CACHE_POLICIES } from "./queryKeys-soaF7rxF.js";
import { t as useViewerScope } from "./useAuthScope-DJGmB7Di.js";
import { A as EmptyState, P as TableSkeleton, St as useVenuesListQuery, Tt as useTournamentsListQuery, d as Modal, it as useTeamsListQuery, jt as FeedbackBanner } from "./index-qbwMYAnc.js";
import { c as useAdminTournamentApplicationsQuery, l as useAdminTournamentTemplatesQuery } from "./useAdminQueries-opNF4hvK.js";
import { n as computeDateDrivenTournamentStatus, r as safeExternalUrl, t as TournamentGalleryUploadField } from "./TournamentGalleryUploadField-C9Jj1bqA.js";
import { t as ConfirmDialog } from "./ConfirmDialog-CE4nGXKF.js";
import { t as PaymentProofViewerModal } from "./PaymentProofViewerModal-C6mtbJcF.js";
import { t as UpdatedFieldsDiffPanel } from "./UpdatedFieldsDiffPanel-DSJjn3aN.js";
import { n as SPORT_OPTIONS } from "./sports-lzkNNMOk.js";
import { t as MapPinPicker } from "./MapPinPicker-DB_oqz8x.js";
// src/components/admin/TournamentSetupWizardModal.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var WIZARD_STEPS = [
	{
		id: 0,
		title: "Basics & Sport",
		subtitle: "Name, edition, logo & templates"
	},
	{
		id: 1,
		title: "Format & Venues",
		subtitle: "Bracket, schedule & ground location"
	},
	{
		id: 2,
		title: "Teams & Fees",
		subtitle: "Participating squads & entry mode"
	},
	{
		id: 3,
		title: "Prizes & Publish",
		subtitle: "Podium awards, rules & launch"
	}
];
function TournamentSetupWizardModal({ open, editing, canEditStatus = true, form, setForm, venues, teams, templates, selectedTemplateId, templateName, setTemplateName, savingTemplate, saving, onApplyTemplate, onSaveAsTemplate, onDeleteTemplate, onClose, onSubmit, onValidationError }) {
	const [step, setStep] = (0, import_react.useState)(0);
	(0, import_react.useEffect)(() => {
		if (open) setStep(0);
	}, [open, editing?.id]);
	function update(key, value) {
		setForm((prev) => ({
			...prev,
			[key]: value
		}));
	}
	function toggleTeamId(id) {
		setForm((prev) => ({
			...prev,
			teamIds: prev.teamIds.includes(id) ? prev.teamIds.filter((item) => item !== id) : [...prev.teamIds, id]
		}));
	}
	function validateStep(targetStep) {
		if (targetStep === 0 && !form.name.trim()) {
			onValidationError("Please enter a Tournament Name before continuing.");
			return false;
		}
		if (targetStep === 0 && form.statusOverrideMode === "MANUAL" && form.statusOverrideReason.trim().length < 3) {
			onValidationError("Please enter a clear reason (at least 3 characters) when using Manual Status override.");
			return false;
		}
		if (targetStep === 1 && form.googleMapsUrl.trim()) try {
			const u = new URL(form.googleMapsUrl.trim());
			if (!["http:", "https:"].includes(u.protocol)) {
				onValidationError("Google Maps link must start with https:// or http://.");
				return false;
			}
		} catch {
			onValidationError("Please enter a valid Google Maps URL.");
			return false;
		}
		if (targetStep === 2) {
			const entryAmt = Math.max(0, Number(form.registrationFee) || 0);
			const depositAmt = Math.max(0, Number(form.securityDepositAmount) || 0);
			if (form.paymentMode === "ENTRY_FEE" && entryAmt <= 0) {
				onValidationError("Enter an Entry Fee amount greater than 0, or choose Free.");
				return false;
			}
			if (form.paymentMode === "SECURITY_DEPOSIT" && depositAmt <= 0) {
				onValidationError("Enter a Refundable Security Deposit amount greater than 0, or choose Free.");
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
		if (nextStep > step && !editing) {
			for (let s = step; s < nextStep; s += 1) if (!validateStep(s)) return;
		}
		setStep(nextStep);
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
		open,
		onClose,
		title: editing ? "Edit Tournament Setup" : "Create Tournament",
		subtitle: `Step ${step + 1} of 4 · ${WIZARD_STEPS[step].subtitle}`,
		maxWidthClass: "max-w-3xl",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
			onSubmit: (e) => {
				e.preventDefault();
				if (!validateStep(0) || !validateStep(1) || !validateStep(2)) return;
				onSubmit(e);
			},
			className: "space-y-5",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-2 sm:grid-cols-4 gap-2",
					children: WIZARD_STEPS.map((s) => {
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
					className: "space-y-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "text-xs font-bold text-slate-700 inline-flex items-center gap-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BookmarkPlus, { className: "w-3.5 h-3.5 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Quick Start from Preset Template" })]
							}), templates.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									value: selectedTemplateId,
									onChange: (e) => onApplyTemplate(e.target.value),
									className: "min-h-[34px] px-2.5 text-xs border border-slate-300 rounded-lg bg-white",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "",
										children: "Apply saved template..."
									}), templates.map((tpl) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
										value: tpl.id,
										children: [
											tpl.name,
											" (",
											tpl.sportType,
											")"
										]
									}, tpl.id))]
								}), selectedTemplateId && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => onDeleteTemplate(selectedTemplateId),
									title: "Delete selected template",
									className: "min-h-[34px] px-2 rounded-lg border border-red-200 text-red-600 hover:bg-red-50",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" })
								})]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								value: templateName,
								onChange: (e) => setTemplateName(e.target.value),
								placeholder: "Save current settings as template (optional)...",
								className: "flex-1 min-w-[180px] min-h-[36px] px-2.5 text-xs bg-white border border-slate-300 rounded-lg"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: savingTemplate,
								onClick: onSaveAsTemplate,
								className: "min-h-[36px] px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap",
								children: savingTemplate ? "Saving..." : "Save as Template"
							})]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 sm:grid-cols-2 gap-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "sm:col-span-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-sm font-medium text-slate-700 mb-1",
									children: "Tournament Name *"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									required: true,
									value: form.name,
									onChange: (e) => update("name", e.target.value),
									placeholder: "e.g. Haryana Premier Kabaddi Cup 2026",
									className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-sm font-medium text-slate-700 mb-1",
								children: "Sport"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
								value: form.sportType,
								onChange: (e) => update("sportType", e.target.value),
								className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white",
								children: SPORT_OPTIONS.map((sp) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: sp,
									children: sp
								}, sp))
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-sm font-medium text-slate-700 mb-1",
								children: "Status Mode"
							}), canEditStatus ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-2 gap-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									"aria-pressed": form.statusOverrideMode === "AUTO",
									onClick: () => {
										const suggested = computeDateDrivenTournamentStatus(form.startDate, form.endDate) ?? form.status;
										setForm((prev) => ({
											...prev,
											statusOverrideMode: "AUTO",
											status: suggested
										}));
									},
									className: `min-h-[42px] px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${form.statusOverrideMode === "AUTO" ? "bg-[#EA580C] text-white border-[#EA580C]" : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"}`,
									children: "Auto (By Dates)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									"aria-pressed": form.statusOverrideMode === "MANUAL",
									onClick: () => update("statusOverrideMode", "MANUAL"),
									className: `min-h-[42px] px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${form.statusOverrideMode === "MANUAL" ? "bg-[#EA580C] text-white border-[#EA580C]" : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"}`,
									children: "Manual Override"
								})]
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-h-[42px] px-3 py-2 text-xs rounded-lg border border-slate-200 bg-slate-50 text-slate-600 flex items-center justify-between",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-semibold text-slate-800",
									children: form.status
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Publisher-only lock" })]
							})] }),
							!canEditStatus ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "sm:col-span-2 p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900",
								children: "Only the tournament publisher can change tournament status."
							}) : form.statusOverrideMode === "MANUAL" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-sm font-medium text-slate-700 mb-1",
								children: "Manual Status *"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: form.status,
								onChange: (e) => update("status", e.target.value),
								className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "UPCOMING",
										children: "UPCOMING"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "ONGOING",
										children: "ONGOING"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "COMPLETED",
										children: "COMPLETED"
									})
								]
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-sm font-medium text-slate-700 mb-1",
								children: "Reason for Manual Change *"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								value: form.statusOverrideReason,
								onChange: (e) => update("statusOverrideReason", e.target.value),
								placeholder: "e.g. Delayed by rain or finals rescheduled",
								className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
							})] })] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "sm:col-span-2 p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700",
								children: [
									"Date-driven status:",
									" ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
										className: "text-slate-900",
										children: computeDateDrivenTournamentStatus(form.startDate, form.endDate) ?? form.status
									}),
									" ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-slate-500",
										children: "(Automatically updates when tournament start/end dates arrive)"
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-sm font-medium text-slate-700 mb-1",
								children: "Season / Edition"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								value: form.season,
								onChange: (e) => update("season", e.target.value),
								placeholder: "e.g. Season 2026",
								className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-sm font-medium text-slate-700 mb-1",
								children: "Organizer Name"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								value: form.organizerName,
								onChange: (e) => update("organizerName", e.target.value),
								placeholder: "Club or association name",
								className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "sm:col-span-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-sm font-medium text-slate-700 mb-1",
									children: "Tournament Logo URL (Optional)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "url",
									value: form.logoUrl,
									onChange: (e) => update("logoUrl", e.target.value),
									placeholder: "https://...",
									className: "w-full min-h-[40px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "sm:col-span-2",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TournamentGalleryUploadField, {
									images: form.galleryImages || [],
									onChange: (next) => update("galleryImages", next),
									portal: "admin",
									maxCount: 3
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "sm:col-span-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-sm font-medium text-slate-700 mb-1",
									children: "Description"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
									rows: 2,
									value: form.description,
									onChange: (e) => update("description", e.target.value),
									placeholder: "Short public overview of the competition...",
									className: "w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
								})]
							})
						]
					})]
				}),
				step === 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-1 sm:grid-cols-2 gap-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-sm font-medium text-slate-700 mb-1",
							children: "Format"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							value: form.format,
							onChange: (e) => update("format", e.target.value),
							className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "KNOCKOUT",
									children: "Knockout Bracket"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "LEAGUE",
									children: "League / Round-Robin"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "GROUP_STAGE",
									children: "Group Stage"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "GROUP_KNOCKOUT",
									children: "Group Stage + Knockout"
								})
							]
						})] }),
						(form.format === "GROUP_STAGE" || form.format === "GROUP_KNOCKOUT") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-sm font-medium text-slate-700 mb-1",
							children: "Group Count"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "number",
							min: 1,
							max: 8,
							value: form.groupCount,
							onChange: (e) => update("groupCount", e.target.value),
							placeholder: "e.g., 2",
							className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-sm font-medium text-slate-700 mb-1",
							children: "Start Date"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "date",
							value: form.startDate,
							onChange: (e) => update("startDate", e.target.value),
							className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-sm font-medium text-slate-700 mb-1",
							children: "End Date"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "date",
							value: form.endDate,
							onChange: (e) => update("endDate", e.target.value),
							className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-sm font-medium text-slate-700 mb-1",
							children: "Saved Venue (Optional)"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							value: form.venueId,
							onChange: (e) => {
								const id = e.target.value;
								const found = venues.find((v) => v.id === id);
								setForm((prev) => ({
									...prev,
									venueId: id,
									location: found && !prev.location.trim() ? [found.name, found.city].filter(Boolean).join(", ") : prev.location
								}));
							},
							className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
								value: "",
								children: "Manual location / None"
							}), venues.map((v) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
								value: v.id,
								children: [
									v.name,
									" ",
									v.city ? `(${v.city})` : ""
								]
							}, v.id))]
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-sm font-medium text-slate-700 mb-1",
							children: "Location Name"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							value: form.location,
							onChange: (e) => update("location", e.target.value),
							placeholder: "e.g. Azad Maidan Ground, Delhi",
							className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "sm:col-span-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2 mb-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-sm font-medium text-slate-700",
									children: "Google Maps Location Link (Optional)"
								}), form.googleMapsUrl.trim() && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
									href: form.googleMapsUrl.trim(),
									target: "_blank",
									rel: "noreferrer",
									className: "inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Test Map Link" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { className: "w-3 h-3" })]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "url",
								value: form.googleMapsUrl,
								onChange: (e) => update("googleMapsUrl", e.target.value),
								placeholder: "https://maps.google.com/?q=...",
								className: "w-full min-h-[40px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "sm:col-span-2",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPinPicker, {
								latitude: form.latitude,
								longitude: form.longitude,
								locationLabel: form.location,
								onChange: (pin) => {
									setForm((prev) => ({
										...prev,
										latitude: pin.latitude,
										longitude: pin.longitude,
										location: prev.location.trim() ? prev.location : pin.addressLabel || prev.location,
										googleMapsUrl: prev.googleMapsUrl.trim() ? prev.googleMapsUrl : pin.googleMapsUrl || prev.googleMapsUrl
									}));
								},
								onClear: () => setForm((prev) => ({
									...prev,
									latitude: null,
									longitude: null
								}))
							})
						})
					]
				}),
				step === 2 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "text-xs font-bold text-slate-800",
										children: "Team Payment Requirement"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[11px] text-slate-500",
										children: "Free, Entry Fee, or Refundable Security Deposit"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "grid grid-cols-1 sm:grid-cols-3 gap-2",
									children: [
										{
											id: "NONE",
											label: "No Payment (Free)"
										},
										{
											id: "ENTRY_FEE",
											label: "Entry Fee"
										},
										{
											id: "SECURITY_DEPOSIT",
											label: "Refundable Deposit"
										}
									].map((opt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										"aria-pressed": form.paymentMode === opt.id,
										onClick: () => update("paymentMode", opt.id),
										className: `min-h-[38px] px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${form.paymentMode === opt.id ? "bg-[#EA580C] text-white border-[#EA580C]" : "bg-white text-slate-700 border-slate-300 hover:bg-slate-100"}`,
										children: opt.label
									}, opt.id))
								}),
								form.paymentMode === "ENTRY_FEE" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-semibold text-slate-700 mb-1",
										children: "Entry Registration Fee (₹) *"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "number",
										min: 1,
										value: form.registrationFee,
										onChange: (e) => update("registrationFee", e.target.value),
										placeholder: "e.g., 1500",
										className: "w-full min-h-[38px] px-3 py-1.5 text-sm font-mono border border-slate-300 rounded-lg bg-white"
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-semibold text-slate-700 mb-1",
										children: "Payment / UPI Instructions"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										value: form.paymentInstructions,
										onChange: (e) => update("paymentInstructions", e.target.value),
										placeholder: "e.g. UPI ID: club@upi — upload screenshot",
										className: "w-full min-h-[38px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white"
									})] })]
								}),
								form.paymentMode === "SECURITY_DEPOSIT" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-xs font-semibold text-slate-700 mb-1",
											children: "Refundable Security Deposit (₹) *"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "number",
											min: 1,
											value: form.securityDepositAmount,
											onChange: (e) => update("securityDepositAmount", e.target.value),
											placeholder: "e.g., 2000",
											className: "w-full min-h-[38px] px-3 py-1.5 text-sm font-mono border border-slate-300 rounded-lg bg-white"
										})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-xs font-semibold text-slate-700 mb-1",
											children: "Payment / UPI Instructions"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											value: form.paymentInstructions,
											onChange: (e) => update("paymentInstructions", e.target.value),
											placeholder: "e.g. UPI ID: club@upi — upload receipt",
											className: "w-full min-h-[38px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white"
										})] })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-semibold text-slate-700 mb-1",
										children: "Refundable Deposit Policy"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
										rows: 2,
										value: form.refundPolicy,
										onChange: (e) => update("refundPolicy", e.target.value),
										placeholder: "e.g. 100% refundable after completion of group matches.",
										className: "w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
									})] })]
								})
							]
						}),
						teams.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block text-sm font-medium text-slate-700 mb-1.5",
							children: [
								"Participating Teams (",
								form.teamIds.length,
								" selected)"
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-44 overflow-y-auto p-2.5 border border-slate-200 rounded-lg bg-slate-50",
							children: teams.map((tm) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "inline-flex items-center gap-2 text-xs text-slate-700",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "checkbox",
									checked: form.teamIds.includes(tm.id),
									onChange: () => toggleTeamId(tm.id),
									className: "w-3.5 h-3.5 rounded border-slate-300"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "truncate",
									children: tm.name
								})]
							}, tm.id))
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "checkbox",
								checked: form.registrationOpen,
								onChange: (e) => update("registrationOpen", e.target.checked),
								className: "w-4 h-4 rounded border-slate-300 text-[#EA580C]"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Open Captain Team Registration on Player Portal" })]
						})
					]
				}),
				step === 3 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-sm font-medium text-slate-700 mb-1",
							children: "Prize Pool Summary (Optional)"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							value: form.prizeMoney,
							onChange: (e) => update("prizeMoney", e.target.value),
							placeholder: "e.g. ₹50,000 + Trophy",
							className: "w-full min-h-[40px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-3.5 rounded-xl bg-amber-50/60 border border-amber-200/80 space-y-2.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-xs font-bold text-slate-800 inline-flex items-center gap-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-3.5 h-3.5 text-amber-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Podium Prize Breakdown (Optional)" })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[11px] text-slate-500",
									children: "Leave blank if not awarded"
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 sm:grid-cols-3 gap-2.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "p-2.5 rounded-lg bg-white border border-amber-200 space-y-1.5",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] font-bold text-amber-800 uppercase tracking-wider",
												children: "1st Prize"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												value: form.firstPrizeAmount,
												onChange: (e) => update("firstPrizeAmount", e.target.value),
												placeholder: "Amount (e.g. ₹25,000)",
												className: "w-full min-h-[34px] px-2.5 text-xs border border-slate-300 rounded-md"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												value: form.firstPrizeLabel,
												onChange: (e) => update("firstPrizeLabel", e.target.value),
												placeholder: "Label (e.g. Champion)",
												className: "w-full min-h-[34px] px-2.5 text-xs border border-slate-300 rounded-md"
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "p-2.5 rounded-lg bg-white border border-slate-200 space-y-1.5",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] font-bold text-slate-600 uppercase tracking-wider",
												children: "2nd Prize"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												value: form.secondPrizeAmount,
												onChange: (e) => update("secondPrizeAmount", e.target.value),
												placeholder: "Amount (e.g. ₹15,000)",
												className: "w-full min-h-[34px] px-2.5 text-xs border border-slate-300 rounded-md"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												value: form.secondPrizeLabel,
												onChange: (e) => update("secondPrizeLabel", e.target.value),
												placeholder: "Label (e.g. Runner-Up)",
												className: "w-full min-h-[34px] px-2.5 text-xs border border-slate-300 rounded-md"
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "p-2.5 rounded-lg bg-white border border-orange-200/80 space-y-1.5",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-[11px] font-bold text-orange-800 uppercase tracking-wider",
												children: "3rd Prize"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												value: form.thirdPrizeAmount,
												onChange: (e) => update("thirdPrizeAmount", e.target.value),
												placeholder: "Amount (e.g. ₹5,000)",
												className: "w-full min-h-[34px] px-2.5 text-xs border border-slate-300 rounded-md"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												value: form.thirdPrizeLabel,
												onChange: (e) => update("thirdPrizeLabel", e.target.value),
												placeholder: "Label (e.g. 3rd Place)",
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
										children: "Special Awards & Custom Labels (Optional)"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] text-slate-500",
										children: "Add awards like Best Player, Best Raider, Best Batsman, Best Bowler, etc."
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => update("customAwardFields", [...form.customAwardFields || [], {
											id: `award-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
											label: "",
											value: ""
										}]),
										className: "min-h-[32px] inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Add Label & Input" })]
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
										onClick: () => setForm((prev) => {
											const list = prev.customAwardFields || [];
											if (list.some((x) => x.label.trim().toLowerCase() === preset.toLowerCase())) return prev;
											return {
												...prev,
												customAwardFields: [...list, {
													id: `award-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
													label: preset,
													value: ""
												}]
											};
										}),
										className: "px-2 py-1 text-[11px] font-medium rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-orange-50 hover:border-orange-300 hover:text-orange-800 transition-colors",
										children: ["+ ", preset]
									}, preset))
								}),
								(form.customAwardFields || []).length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "space-y-2 pt-1",
									children: form.customAwardFields.map((field, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid grid-cols-1 sm:grid-cols-12 gap-2 items-center",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												value: field.label,
												onChange: (e) => update("customAwardFields", form.customAwardFields.map((item, i) => i === idx ? {
													...item,
													label: e.target.value
												} : item)),
												placeholder: "Label (e.g. Best Raider)",
												className: "sm:col-span-5 min-h-[36px] px-2.5 py-1 text-xs border border-slate-300 rounded-md bg-white"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												value: field.value,
												onChange: (e) => update("customAwardFields", form.customAwardFields.map((item, i) => i === idx ? {
													...item,
													value: e.target.value
												} : item)),
												placeholder: "Prize / Reward / Recipient",
												className: "sm:col-span-6 min-h-[36px] px-2.5 py-1 text-xs border border-slate-300 rounded-md bg-white"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "sm:col-span-1 flex justify-end",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => update("customAwardFields", form.customAwardFields.filter((_, i) => i !== idx)),
													"aria-label": "Remove custom award",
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
							className: "grid grid-cols-1 sm:grid-cols-2 gap-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-sm font-medium text-slate-700 mb-1",
								children: "Tournament Rules"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
								rows: 2,
								value: form.rules,
								onChange: (e) => update("rules", e.target.value),
								placeholder: "Match overs, half durations, tie-breakers...",
								className: "w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-sm font-medium text-slate-700 mb-1",
								children: "Qualification Criteria"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
								rows: 2,
								value: form.qualificationRules,
								onChange: (e) => update("qualificationRules", e.target.value),
								placeholder: "Top 2 per group advance to Semi-Finals...",
								className: "w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
							})] })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs font-bold uppercase tracking-wider text-slate-500",
									children: "Setup Summary"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-xs text-slate-700",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
											className: "text-slate-900",
											children: form.name || "Untitled Tournament"
										}),
										" ·",
										" ",
										form.sportType,
										" · ",
										form.format.replace("_", " "),
										" ·",
										" ",
										form.teamIds.length,
										" teams ·",
										" ",
										form.paymentMode === "ENTRY_FEE" ? `Entry Fee ₹${form.registrationFee}` : form.paymentMode === "SECURITY_DEPOSIT" ? `Security Deposit ₹${form.securityDepositAmount}` : "Free Entry"
									]
								}),
								editing?.approvalStatus && editing.approvalStatus !== "APPROVED" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-xs font-semibold text-amber-800 pt-1",
									children: [
										"Verification Status: ",
										editing.approvalStatus.replace(/_/g, " "),
										" — remains unpublished until approved in Verification Requests."
									]
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "inline-flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer pt-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: form.isPublished,
										onChange: (e) => update("isPublished", e.target.checked),
										className: "w-4 h-4 rounded border-slate-300 text-emerald-600"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Publish tournament publicly on Player Portal" })]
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
							className: "min-h-[38px] px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50",
							children: "Cancel"
						}), step > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => setStep((prev) => prev - 1),
							className: "min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Back" })]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2",
						children: [editing && step < 3 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "submit",
							disabled: saving,
							className: "min-h-[38px] px-3.5 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50",
							children: saving ? "Saving..." : "Save Changes"
						}), step < 3 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: handleNext,
							className: "min-h-[38px] inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Next: ", WIZARD_STEPS[step + 1].title] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "w-3.5 h-3.5" })]
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "submit",
							disabled: saving,
							className: "min-h-[38px] inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-[#EA580C] rounded-lg hover:bg-orange-600 disabled:opacity-50",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: saving ? "Saving..." : editing ? "Save Tournament" : form.isPublished ? "Create & Publish Tournament" : "Save Tournament Draft" })]
						})]
					})]
				})
			]
		})
	});
}
// src/pages/admin/AdminTournamentsPage.tsx
function createInitialWizardForm() {
	return {
		name: "",
		sportType: "Cricket",
		format: "KNOCKOUT",
		season: "",
		prizeMoney: "",
		firstPrizeAmount: "",
		firstPrizeLabel: "",
		secondPrizeAmount: "",
		secondPrizeLabel: "",
		thirdPrizeAmount: "",
		thirdPrizeLabel: "",
		customAwardFields: [],
		registrationOpen: false,
		paymentMode: "NONE",
		registrationFee: "0",
		securityDepositAmount: "0",
		refundPolicy: "",
		paymentInstructions: "",
		logoUrl: "",
		galleryImages: [],
		venueId: "",
		location: "",
		googleMapsUrl: "",
		latitude: null,
		longitude: null,
		organizerName: "",
		status: "UPCOMING",
		statusOverrideMode: "AUTO",
		statusOverrideReason: "",
		startDate: "",
		endDate: "",
		groupCount: "2",
		rules: "",
		qualificationRules: "",
		description: "",
		isPublished: true,
		teamIds: []
	};
}
function AdminTournamentsPage() {
	const { adminUser } = useAuth();
	const { adminId, scope } = useViewerScope();
	const queryClient = useQueryClient();
	const isPublisherUser = (0, import_react.useCallback)((t) => {
		if (!t || !adminUser?.id) return false;
		const uid = String(adminUser.id);
		const extractRefId = (val) => {
			if (!val) return "";
			if (typeof val === "object") {
				const obj = val;
				return obj._id ? String(obj._id) : obj.id ? String(obj.id) : "";
			}
			return String(val);
		};
		return [
			t.publisherUserId,
			t.applicantUserId,
			t.createdBy
		].map(extractRefId).filter(Boolean).includes(uid);
	}, [adminUser?.id]);
	const [searchParams, setSearchParams] = useSearchParams();
	const tournamentsQuery = useTournamentsListQuery({ adminView: true });
	const venuesQuery = useVenuesListQuery();
	const teamsQuery = useTeamsListQuery();
	const templatesQuery = useAdminTournamentTemplatesQuery(adminId);
	const applicationsQuery = useAdminTournamentApplicationsQuery(adminId);
	const tournaments = tournamentsQuery.data ?? [];
	const venues = venuesQuery.data ?? [];
	const teams = teamsQuery.data ?? [];
	const templates = templatesQuery.data ?? [];
	const [selectedTemplateId, setSelectedTemplateId] = (0, import_react.useState)("");
	const [templateName, setTemplateName] = (0, import_react.useState)("");
	const [savingTemplate, setSavingTemplate] = (0, import_react.useState)(false);
	const loading = tournamentsQuery.isLoading && !tournamentsQuery.data;
	const [mutationError, setMutationError] = (0, import_react.useState)(null);
	const error = mutationError || (tournamentsQuery.isError ? extractApiError(tournamentsQuery.error, "Failed to load tournaments.") : null);
	const setError = (0, import_react.useCallback)((val) => setMutationError(val), []);
	const [success, setSuccess] = (0, import_react.useState)(null);
	const [modalOpen, setModalOpen] = (0, import_react.useState)(false);
	const [editing, setEditing] = (0, import_react.useState)(null);
	const [wizardForm, setWizardForm] = (0, import_react.useState)(() => createInitialWizardForm());
	const [saving, setSaving] = (0, import_react.useState)(false);
	const [awardsTarget, setAwardsTarget] = (0, import_react.useState)(null);
	const [awardsTeams, setAwardsTeams] = (0, import_react.useState)([]);
	const [awardsPlayers, setAwardsPlayers] = (0, import_react.useState)([]);
	const [awardsStatus, setAwardsStatus] = (0, import_react.useState)("COMPLETED");
	const [positions, setPositions] = (0, import_react.useState)([]);
	const [bestPlayer, setBestPlayer] = (0, import_react.useState)({
		mode: "NONE",
		playerId: null,
		playerName: "",
		teamId: null,
		teamName: "",
		title: "Player of the Tournament",
		performanceNote: ""
	});
	const [customAwardFields, setCustomAwardFields] = (0, import_react.useState)([]);
	const [savingAwards, setSavingAwards] = (0, import_react.useState)(false);
	const applications = applicationsQuery.data ?? [];
	const [adminTab, setAdminTab] = (0, import_react.useState)(() => searchParams.get("tab") === "applications" ? "applications" : "directory");
	const [appStatusFilter, setAppStatusFilter] = (0, import_react.useState)("PENDING_VERIFICATION");
	const [reviewingAppId, setReviewingAppId] = (0, import_react.useState)(null);
	const [reviewingAction, setReviewingAction] = (0, import_react.useState)(null);
	const [rejectModalApp, setRejectModalApp] = (0, import_react.useState)(null);
	const [rejectReason, setRejectReason] = (0, import_react.useState)("");
	const [rejectPostEditModalApp, setRejectPostEditModalApp] = (0, import_react.useState)(null);
	const [rejectPostEditReason, setRejectPostEditReason] = (0, import_react.useState)("");
	const [underReviewModalApp, setUnderReviewModalApp] = (0, import_react.useState)(null);
	const [underReviewNotes, setUnderReviewNotes] = (0, import_react.useState)("");
	const [statusModalTarget, setStatusModalTarget] = (0, import_react.useState)(null);
	const [statusMode, setStatusMode] = (0, import_react.useState)("AUTO");
	const [statusValue, setStatusValue] = (0, import_react.useState)("UPCOMING");
	const [statusReason, setStatusReason] = (0, import_react.useState)("");
	const [savingStatus, setSavingStatus] = (0, import_react.useState)(false);
	const [docPreview, setDocPreview] = (0, import_react.useState)(null);
	const [deleteTarget, setDeleteTarget] = (0, import_react.useState)(null);
	const [deleting, setDeleting] = (0, import_react.useState)(false);
	const highlightAppId = searchParams.get("highlight") || "";
	const loadTournaments = (0, import_react.useCallback)(async () => {
		await Promise.all([
			queryClient.invalidateQueries({ queryKey: queryKeys.tournamentsRoot }),
			queryClient.invalidateQueries({ queryKey: queryKeys.venues() }),
			queryClient.invalidateQueries({ queryKey: queryKeys.teamsRoot }),
			...adminId ? [
				queryClient.invalidateQueries({ queryKey: queryKeys.adminTournamentTemplates(adminId) }),
				queryClient.invalidateQueries({ queryKey: queryKeys.adminTournamentApplications(adminId) }),
				queryClient.invalidateQueries({ queryKey: queryKeys.adminDashboard(adminId) })
			] : []
		]);
		window.dispatchEvent(new CustomEvent("maidanlive:admin-pending-changed"));
	}, [adminId, queryClient]);
	useScrollRestoration(`admin-tournaments-${adminTab}`, { ready: !loading });
	(0, import_react.useEffect)(() => {
		const onRealtimeAdminNotif = (ev) => {
			const detail = ev.detail;
			if (detail?.portal !== "admin" || !detail.notification) return;
			if (detail.notification.type === "TOURNAMENT_APPLICATION_SUBMITTED") loadTournaments();
		};
		window.addEventListener("maidanlive:notification", onRealtimeAdminNotif);
		return () => window.removeEventListener("maidanlive:notification", onRealtimeAdminNotif);
	}, [loadTournaments]);
	const openCreate = (0, import_react.useCallback)(() => {
		setEditing(null);
		setSelectedTemplateId("");
		setTemplateName("");
		setWizardForm(createInitialWizardForm());
		setModalOpen(true);
	}, []);
	(0, import_react.useEffect)(() => {
		if (searchParams.get("tab") === "applications") {
			setAdminTab("applications");
			setAppStatusFilter("");
		}
		if (searchParams.get("create") === "1") {
			openCreate();
			const next = new URLSearchParams(searchParams);
			next.delete("create");
			setSearchParams(next, { replace: true });
		}
	}, [
		searchParams,
		setSearchParams,
		openCreate
	]);
	function openEdit(t) {
		setEditing(t);
		setSelectedTemplateId("");
		setTemplateName("");
		const derivedMode = t.paymentMode || ((t.registrationFee || 0) > 0 ? "ENTRY_FEE" : "NONE");
		setWizardForm({
			name: t.name,
			sportType: t.sportType,
			format: t.format || "KNOCKOUT",
			season: t.season || "",
			prizeMoney: t.prizeMoney || "",
			firstPrizeAmount: t.prizes?.first?.amount || "",
			firstPrizeLabel: t.prizes?.first?.label || "",
			secondPrizeAmount: t.prizes?.second?.amount || "",
			secondPrizeLabel: t.prizes?.second?.label || "",
			thirdPrizeAmount: t.prizes?.third?.amount || "",
			thirdPrizeLabel: t.prizes?.third?.label || "",
			customAwardFields: Array.isArray(t.customAwardFields) ? t.customAwardFields.map((f) => ({ ...f })) : [],
			registrationOpen: Boolean(t.registrationOpen),
			paymentMode: derivedMode,
			registrationFee: String(t.registrationFee ?? 0),
			securityDepositAmount: String(t.securityDepositAmount ?? 0),
			refundPolicy: t.refundPolicy || "",
			paymentInstructions: t.paymentInstructions || "",
			logoUrl: t.logoUrl || "",
			galleryImages: Array.isArray(t.galleryImages) ? t.galleryImages.slice(0, 3) : [],
			venueId: typeof t.venueId === "object" && t.venueId ? t.venueId.id || t.venueId._id || "" : t.venueId || "",
			location: t.location || "",
			googleMapsUrl: t.googleMapsUrl || "",
			latitude: typeof t.latitude === "number" ? t.latitude : null,
			longitude: typeof t.longitude === "number" ? t.longitude : null,
			organizerName: t.organizerName || "",
			status: t.status,
			statusOverrideMode: t.statusOverrideMode || "AUTO",
			statusOverrideReason: t.statusOverrideReason || "",
			startDate: t.startDate ? t.startDate.slice(0, 10) : "",
			endDate: t.endDate ? t.endDate.slice(0, 10) : "",
			groupCount: String(t.groupCount || 2),
			rules: t.rules || "",
			qualificationRules: t.qualificationRules || "",
			description: t.description || "",
			isPublished: t.approvalStatus && t.approvalStatus !== "APPROVED" ? false : t.isPublished ?? true,
			teamIds: (t.teamIds || []).map((id) => String(id))
		});
		setModalOpen(true);
	}
	function openStatusOverrideModal(t) {
		setStatusModalTarget(t);
		setStatusMode(t.statusOverrideMode || "AUTO");
		setStatusValue(t.status);
		setStatusReason(t.statusOverrideReason || "");
	}
	function defaultRankLabel(rank) {
		if (rank === 1) return "1st Position (Champion)";
		if (rank === 2) return "2nd Position (Runner-Up)";
		if (rank === 3) return "3rd Position";
		return `${rank}th Position`;
	}
	async function openAwardsModal(t) {
		setAwardsTarget(t);
		setAwardsStatus(t.status);
		const existingPositions = Array.isArray(t.positions) && t.positions.length > 0 ? t.positions : [
			{
				rank: 1,
				label: "1st Position (Champion)",
				teamId: null,
				teamName: "",
				prizeNote: ""
			},
			{
				rank: 2,
				label: "2nd Position (Runner-Up)",
				teamId: null,
				teamName: "",
				prizeNote: ""
			},
			{
				rank: 3,
				label: "3rd Position",
				teamId: null,
				teamName: "",
				prizeNote: ""
			}
		];
		setPositions(existingPositions);
		setBestPlayer(t.bestPlayer || {
			mode: "NONE",
			playerId: null,
			playerName: "",
			teamId: null,
			teamName: "",
			title: "Player of the Tournament",
			performanceNote: ""
		});
		setCustomAwardFields(Array.isArray(t.customAwardFields) ? t.customAwardFields : []);
		try {
			const detail = await queryClient.fetchQuery({
				queryKey: queryKeys.tournamentDetail(t.id, scope),
				queryFn: () => entityService.getTournamentDetail(t.id),
				staleTime: CACHE_POLICIES.tournaments.staleTime
			});
			setAwardsTeams(detail.teams || []);
			setAwardsPlayers(detail.players || []);
		} catch {
			setAwardsTeams(teams.filter((tm) => (t.teamIds || []).includes(tm.id)));
			setAwardsPlayers([]);
		}
	}
	async function handleSaveAwards(e) {
		e.preventDefault();
		if (!awardsTarget) return;
		try {
			setSavingAwards(true);
			setError(null);
			const cleanedPositions = positions.filter((p) => p.teamName.trim() || p.teamId).map((p, idx) => ({
				...p,
				rank: Number(p.rank) || idx + 1,
				label: p.label.trim() || defaultRankLabel(Number(p.rank) || idx + 1),
				teamName: p.teamName.trim(),
				prizeNote: (p.prizeNote || "").trim()
			}));
			const cleanedBestPlayer = bestPlayer.mode === "NONE" || !bestPlayer.playerName.trim() ? {
				mode: "NONE",
				playerId: null,
				playerName: "",
				teamId: null,
				teamName: "",
				title: "",
				performanceNote: ""
			} : {
				...bestPlayer,
				playerName: bestPlayer.playerName.trim(),
				teamName: (bestPlayer.teamName || "").trim(),
				title: (bestPlayer.title || "Player of the Tournament").trim(),
				performanceNote: (bestPlayer.performanceNote || "").trim()
			};
			const cleanedCustom = customAwardFields.filter((f) => f.label.trim()).map((f) => ({
				id: f.id || `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
				label: f.label.trim(),
				value: f.value.trim()
			}));
			await entityService.updateTournamentResultsAwards(awardsTarget.id, {
				positions: cleanedPositions,
				bestPlayer: cleanedBestPlayer,
				customAwardFields: cleanedCustom,
				...isPublisherUser(awardsTarget) ? { status: awardsStatus } : {}
			});
			setAwardsTarget(null);
			setSuccess(`Saved results & awards for "${awardsTarget.name}".`);
			await loadTournaments();
		} catch (err) {
			setError(extractApiError(err, "Failed to save tournament results & awards."));
		} finally {
			setSavingAwards(false);
		}
	}
	function buildPrizesPayload(form = wizardForm) {
		const out = {};
		if (form.firstPrizeAmount.trim() || form.firstPrizeLabel.trim()) out.first = {
			amount: form.firstPrizeAmount.trim(),
			label: form.firstPrizeLabel.trim()
		};
		if (form.secondPrizeAmount.trim() || form.secondPrizeLabel.trim()) out.second = {
			amount: form.secondPrizeAmount.trim(),
			label: form.secondPrizeLabel.trim()
		};
		if (form.thirdPrizeAmount.trim() || form.thirdPrizeLabel.trim()) out.third = {
			amount: form.thirdPrizeAmount.trim(),
			label: form.thirdPrizeLabel.trim()
		};
		return out;
	}
	function handleApplyTemplate(tplId) {
		setSelectedTemplateId(tplId);
		const tpl = templates.find((item) => item.id === tplId);
		if (!tpl) return;
		setWizardForm((prev) => ({
			...prev,
			sportType: tpl.sportType,
			format: tpl.format,
			groupCount: String(tpl.groupCount || 2),
			location: tpl.location || prev.location,
			prizeMoney: tpl.prizeMoney || prev.prizeMoney,
			firstPrizeAmount: tpl.prizes?.first?.amount || "",
			firstPrizeLabel: tpl.prizes?.first?.label || "",
			secondPrizeAmount: tpl.prizes?.second?.amount || "",
			secondPrizeLabel: tpl.prizes?.second?.label || "",
			thirdPrizeAmount: tpl.prizes?.third?.amount || "",
			thirdPrizeLabel: tpl.prizes?.third?.label || "",
			registrationFee: String(tpl.registrationFee ?? 0),
			paymentMode: (tpl.registrationFee ?? 0) > 0 ? "ENTRY_FEE" : prev.paymentMode,
			rules: tpl.rules || "",
			qualificationRules: tpl.qualificationRules || "",
			description: tpl.description || ""
		}));
	}
	async function handleSaveAsTemplate() {
		const label = templateName.trim() || `${wizardForm.sportType} ${wizardForm.format.replace("_", " ")} Preset`;
		try {
			setSavingTemplate(true);
			setError(null);
			const created = await entityService.createTournamentTemplate({
				name: label,
				sportType: wizardForm.sportType,
				format: wizardForm.format,
				groupCount: Math.max(1, Number(wizardForm.groupCount) || 2),
				location: wizardForm.location.trim(),
				prizeMoney: wizardForm.prizeMoney.trim(),
				prizes: buildPrizesPayload(wizardForm),
				registrationFee: Math.max(0, Number(wizardForm.registrationFee) || 0),
				rules: wizardForm.rules.trim(),
				qualificationRules: wizardForm.qualificationRules.trim(),
				description: wizardForm.description.trim()
			});
			if (adminId) queryClient.setQueryData(queryKeys.adminTournamentTemplates(adminId), (prev) => [created, ...prev || []]);
			setSelectedTemplateId(created.id);
			setTemplateName("");
			setSuccess(`Template "${created.name}" saved.`);
		} catch (err) {
			setError(extractApiError(err, "Failed to save tournament template."));
		} finally {
			setSavingTemplate(false);
		}
	}
	async function handleDeleteTemplate(tplId) {
		try {
			await entityService.deleteTournamentTemplate(tplId);
			if (adminId) queryClient.setQueryData(queryKeys.adminTournamentTemplates(adminId), (prev) => (prev || []).filter((item) => item.id !== tplId));
			if (selectedTemplateId === tplId) setSelectedTemplateId("");
		} catch (err) {
			setError(extractApiError(err, "Unable to delete template."));
		}
	}
	async function handleSave(e) {
		e?.preventDefault();
		const cleanMaps = wizardForm.googleMapsUrl.trim();
		if (cleanMaps) try {
			const u = new URL(cleanMaps);
			if (!["http:", "https:"].includes(u.protocol)) {
				setError("Google Maps link must start with https:// or http://.");
				return;
			}
		} catch {
			setError("Please enter a valid Google Maps URL.");
			return;
		}
		const entryAmt = Math.max(0, Number(wizardForm.registrationFee) || 0);
		const depositAmt = Math.max(0, Number(wizardForm.securityDepositAmount) || 0);
		if (wizardForm.paymentMode === "ENTRY_FEE" && entryAmt <= 0) {
			setError("Enter an Entry Fee amount greater than 0, or choose No Payment Required.");
			return;
		}
		if (wizardForm.paymentMode === "SECURITY_DEPOSIT" && depositAmt <= 0) {
			setError("Enter a Refundable Security Deposit amount greater than 0, or choose No Payment Required.");
			return;
		}
		if (wizardForm.statusOverrideMode === "MANUAL" && wizardForm.statusOverrideReason.trim().length < 3) {
			setError("Please enter a reason (at least 3 characters) when overriding tournament status manually.");
			return;
		}
		try {
			setSaving(true);
			setError(null);
			const keepUnpublishedSubmission = Boolean(editing?.approvalStatus && editing.approvalStatus !== "APPROVED");
			const canEditTargetStatus = !editing || isPublisherUser(editing);
			const payload = {
				name: wizardForm.name.trim(),
				sportType: wizardForm.sportType,
				format: wizardForm.format,
				season: wizardForm.season.trim(),
				prizeMoney: wizardForm.prizeMoney.trim(),
				prizes: buildPrizesPayload(wizardForm),
				customAwardFields: (wizardForm.customAwardFields || []).filter((f) => f.label.trim()).map((f, idx) => ({
					id: f.id || `custom-${Date.now()}-${idx}`,
					label: f.label.trim(),
					value: f.value.trim()
				})),
				registrationOpen: wizardForm.registrationOpen,
				paymentMode: wizardForm.paymentMode,
				registrationFee: wizardForm.paymentMode === "ENTRY_FEE" ? entryAmt : 0,
				securityDepositAmount: wizardForm.paymentMode === "SECURITY_DEPOSIT" ? depositAmt : 0,
				refundPolicy: wizardForm.paymentMode === "SECURITY_DEPOSIT" ? wizardForm.refundPolicy.trim() : "",
				paymentInstructions: wizardForm.paymentMode !== "NONE" ? wizardForm.paymentInstructions.trim() : "",
				logoUrl: wizardForm.logoUrl.trim(),
				galleryImages: (wizardForm.galleryImages || []).slice(0, 3),
				venueId: wizardForm.venueId || null,
				location: wizardForm.location.trim(),
				googleMapsUrl: cleanMaps,
				...typeof wizardForm.latitude === "number" && typeof wizardForm.longitude === "number" ? {
					latitude: wizardForm.latitude,
					longitude: wizardForm.longitude
				} : {
					latitude: null,
					longitude: null
				},
				organizerName: wizardForm.organizerName.trim(),
				...canEditTargetStatus ? {
					status: wizardForm.status,
					statusOverrideMode: wizardForm.statusOverrideMode,
					statusOverrideReason: wizardForm.statusOverrideMode === "MANUAL" ? wizardForm.statusOverrideReason.trim() : ""
				} : {},
				startDate: wizardForm.startDate || null,
				endDate: wizardForm.endDate || null,
				groupCount: Math.max(1, Number(wizardForm.groupCount) || 2),
				rules: wizardForm.rules.trim(),
				qualificationRules: wizardForm.qualificationRules.trim(),
				description: wizardForm.description.trim(),
				isPublished: keepUnpublishedSubmission ? false : wizardForm.isPublished,
				teamIds: wizardForm.teamIds
			};
			if (editing) {
				await entityService.updateTournament(editing.id, payload);
				setSuccess(keepUnpublishedSubmission ? "Tournament application details updated. Use Review actions when ready to publish." : "Tournament updated.");
			} else {
				await entityService.createTournament(payload);
				setSuccess("Tournament created.");
			}
			setModalOpen(false);
			await loadTournaments();
		} catch (err) {
			setError(extractApiError(err, "Failed to save tournament."));
		} finally {
			setSaving(false);
		}
	}
	async function handleDelete() {
		if (!deleteTarget) return;
		try {
			setDeleting(true);
			setError(null);
			await entityService.deleteTournament(deleteTarget.id);
			setDeleteTarget(null);
			setSuccess("Tournament deleted.");
			await loadTournaments();
		} catch (err) {
			setDeleteTarget(null);
			if (axios.isAxiosError(err) && err.response?.status === 404) {
				setSuccess("Tournament was already removed. List refreshed.");
				await loadTournaments();
			} else setError(extractApiError(err, "Failed to delete tournament."));
		} finally {
			setDeleting(false);
		}
	}
	async function handleApproveApplication(app) {
		try {
			setReviewingAppId(app.id);
			setReviewingAction(`${app.id}:APPROVE`);
			setError(null);
			const res = await platformOpsService.reviewTournamentApplication(app.id, { decision: "APPROVE" });
			setSuccess(res.message || `Approved "${app.name}".`);
			await loadTournaments();
		} catch (err) {
			setError(extractApiError(err, "Failed to approve tournament application."));
		} finally {
			setReviewingAppId(null);
			setReviewingAction(null);
		}
	}
	async function handleConfirmReject(e) {
		e.preventDefault();
		if (!rejectModalApp) return;
		const trimmedReason = rejectReason.trim();
		if (!trimmedReason) {
			setError("Please enter a rejection reason.");
			return;
		}
		try {
			setReviewingAppId(rejectModalApp.id);
			setReviewingAction(`${rejectModalApp.id}:REJECT`);
			setError(null);
			const res = await platformOpsService.reviewTournamentApplication(rejectModalApp.id, {
				decision: "REJECT",
				rejectionReason: trimmedReason
			});
			setRejectModalApp(null);
			setRejectReason("");
			setSuccess(res.message || "Application rejected.");
			await loadTournaments();
		} catch (err) {
			setError(extractApiError(err, "Failed to reject tournament application."));
		} finally {
			setReviewingAppId(null);
			setReviewingAction(null);
		}
	}
	async function handleConfirmUnderReview(e) {
		e.preventDefault();
		if (!underReviewModalApp) return;
		try {
			setReviewingAppId(underReviewModalApp.id);
			setReviewingAction(`${underReviewModalApp.id}:UNDER_REVIEW`);
			setError(null);
			const res = await platformOpsService.reviewTournamentApplication(underReviewModalApp.id, {
				decision: "UNDER_REVIEW",
				notes: underReviewNotes.trim() || void 0
			});
			setUnderReviewModalApp(null);
			setUnderReviewNotes("");
			setSuccess(res.message || `Moved "${underReviewModalApp.name}" to Under Review.`);
			await loadTournaments();
		} catch (err) {
			setError(extractApiError(err, "Failed to move tournament application to Under Review."));
		} finally {
			setReviewingAppId(null);
			setReviewingAction(null);
		}
	}
	async function handleApprovePostApprovalEdit(app) {
		try {
			setReviewingAppId(app.id);
			setReviewingAction(`${app.id}:APPROVE_EDIT`);
			setError(null);
			const res = await platformOpsService.reviewPostApprovalTournamentEdit(app.id, { decision: "APPROVE" });
			setSuccess(res.message || `Approved & published edits for "${app.name}".`);
			await loadTournaments();
		} catch (err) {
			setError(extractApiError(err, "Failed to approve post-approval edit."));
		} finally {
			setReviewingAppId(null);
			setReviewingAction(null);
		}
	}
	async function handleConfirmRejectPostApprovalEdit(e) {
		e.preventDefault();
		if (!rejectPostEditModalApp) return;
		const reason = rejectPostEditReason.trim();
		if (!reason) {
			setError("Please enter a reason for rejecting this tournament edit.");
			return;
		}
		try {
			setReviewingAppId(rejectPostEditModalApp.id);
			setReviewingAction(`${rejectPostEditModalApp.id}:REJECT_EDIT`);
			setError(null);
			const res = await platformOpsService.reviewPostApprovalTournamentEdit(rejectPostEditModalApp.id, {
				decision: "REJECT",
				rejectionReason: reason
			});
			setRejectPostEditModalApp(null);
			setRejectPostEditReason("");
			setSuccess(res.message || "Post-approval edit rejected.");
			await loadTournaments();
		} catch (err) {
			setError(extractApiError(err, "Failed to reject post-approval edit."));
		} finally {
			setReviewingAppId(null);
			setReviewingAction(null);
		}
	}
	async function handleSaveStatusOverride(e) {
		e.preventDefault();
		if (!statusModalTarget) return;
		if (statusMode === "MANUAL" && statusReason.trim().length < 3) {
			setError("Please enter a clear reason (at least 3 characters) for changing tournament status.");
			return;
		}
		try {
			setSavingStatus(true);
			setError(null);
			const updated = await entityService.updateTournamentStatus(statusModalTarget.id, {
				mode: statusMode,
				status: statusMode === "MANUAL" ? statusValue : void 0,
				reason: statusReason.trim() || (statusMode === "AUTO" ? "Restored automatic date-based schedule" : "")
			}, "admin");
			setStatusModalTarget(null);
			setSuccess(`Updated status for "${updated.name}" to ${updated.status} (${updated.statusOverrideMode || statusMode}).`);
			await loadTournaments();
		} catch (err) {
			setError(extractApiError(err, "Failed to update tournament status."));
		} finally {
			setSavingStatus(false);
		}
	}
	async function handleUpdateAppRefund(appId, refundStatus) {
		try {
			setReviewingAppId(appId);
			setError(null);
			const res = await platformOpsService.updateTournamentApplicationRefund(appId, { refundStatus });
			setSuccess(res.message || "Refund status updated.");
			await loadTournaments();
		} catch (err) {
			setError(extractApiError(err, "Failed to update refund status."));
		} finally {
			setReviewingAppId(null);
		}
	}
	const switchAdminTab = (nextTab) => {
		setAdminTab(nextTab);
		const next = new URLSearchParams(searchParams);
		if (nextTab === "applications") next.set("tab", "applications");
		else {
			next.delete("tab");
			next.delete("highlight");
		}
		setSearchParams(next, { replace: true });
	};
	const pendingAppsCount = applications.filter((a) => (a.approvalStatus || "PENDING_VERIFICATION") === "PENDING_VERIFICATION").length;
	const underReviewCount = applications.filter((a) => (a.approvalStatus || "PENDING_VERIFICATION") === "UNDER_REVIEW").length;
	const pendingEditsCount = applications.filter((a) => Boolean(a.hasPendingPostApprovalEdit)).length;
	const filteredApplications = applications.filter((a) => {
		if (appStatusFilter === "PENDING_EDITS") return Boolean(a.hasPendingPostApprovalEdit);
		if (!appStatusFilter) return true;
		return (a.approvalStatus || "PENDING_VERIFICATION") === appStatusFilter;
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col sm:flex-row sm:items-center justify-between gap-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "font-display text-2xl sm:text-3xl font-bold text-slate-900",
					children: "Tournaments"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-slate-500 mt-1",
					children: "Manage leagues, cups, brackets, and verify user-submitted tournament requests."
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: openCreate,
					className: "min-h-[36px] inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 whitespace-nowrap",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "New Tournament" })]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center gap-2 border-b border-slate-200 pb-1",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => switchAdminTab("directory"),
					className: `min-h-[38px] inline-flex items-center gap-2 px-3.5 py-1.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors ${adminTab === "directory" ? "border-[#EA580C] text-slate-900" : "border-transparent text-slate-500 hover:text-slate-800"}`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
						"Tournaments Directory (",
						tournaments.length,
						")"
					] })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => switchAdminTab("applications"),
					className: `min-h-[38px] inline-flex items-center gap-2 px-3.5 py-1.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors ${adminTab === "applications" ? "border-[#EA580C] text-slate-900" : "border-transparent text-slate-500 hover:text-slate-800"}`,
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ClipboardCheck, { className: "w-4 h-4" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Verification Requests" }),
						pendingAppsCount + underReviewCount + pendingEditsCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-[#EA580C] text-white font-mono text-[11px] font-bold",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "w-1.5 h-1.5 rounded-full bg-white animate-pulse" }), pendingAppsCount + underReviewCount + pendingEditsCount]
						})
					]
				})]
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
			loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableSkeleton, { rows: 4 }) : adminTab === "applications" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex flex-wrap items-center gap-2",
					children: [
						{
							id: "PENDING_VERIFICATION",
							label: `Pending (${pendingAppsCount})`,
							hasPendingDot: pendingAppsCount > 0
						},
						{
							id: "PENDING_EDITS",
							label: `Pending Post-Approval Edits (${pendingEditsCount})`,
							hasPendingDot: pendingEditsCount > 0
						},
						{
							id: "UNDER_REVIEW",
							label: `Under Review (${underReviewCount})`,
							hasPendingDot: underReviewCount > 0
						},
						{
							id: "",
							label: `All (${applications.length})`,
							hasPendingDot: false
						},
						{
							id: "APPROVED",
							label: "Approved",
							hasPendingDot: false
						},
						{
							id: "REJECTED",
							label: "Rejected",
							hasPendingDot: false
						}
					].map((opt) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => setAppStatusFilter(opt.id),
						className: `min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold border transition-colors ${appStatusFilter === opt.id ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"}`,
						children: [opt.hasPendingDot && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "w-2 h-2 rounded-full bg-[#EA580C] shrink-0",
							"aria-hidden": "true"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: opt.label })]
					}, opt.id || "all"))
				}), filteredApplications.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ClipboardCheck, { className: "w-6 h-6" }),
					title: "No matching tournament requests",
					description: "User-submitted tournament requests with Aadhaar verification will appear here in real time."
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "space-y-3",
					children: filteredApplications.map((app) => {
						const status = app.approvalStatus || "PENDING_VERIFICATION";
						const isBusy = reviewingAppId === app.id;
						const isHighlighted = highlightAppId === app.id;
						const aadhaarFileId = app.aadhaarDocFileId || app.aadhaarDocMeta?.fileId;
						const safeAadhaarDrive = safeExternalUrl(app.aadhaarDriveLink);
						const feeProofFileId = app.creationFeeProofFileId || app.creationFeeProofMeta?.fileId;
						const safeFeeProofLink = safeExternalUrl(app.creationFeeProofLink);
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: `bg-white rounded-xl border p-4 sm:p-5 space-y-4 ${isHighlighted ? "border-[#EA580C] ring-2 ring-orange-200" : "border-slate-200"}`,
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-col lg:flex-row lg:items-start justify-between gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-1 min-w-0",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center gap-2 text-xs text-slate-500",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-bold uppercase text-[#EA580C]",
														children: app.sportType
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														"aria-hidden": "true",
														children: "·"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: (app.format || "KNOCKOUT").replace(/_/g, " ") }),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														"aria-hidden": "true",
														children: "·"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: app.location }),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														"aria-hidden": "true",
														children: "·"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "tabular-nums",
														children: new Date(app.createdAt).toLocaleString()
													})
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
												className: "font-display text-lg font-bold text-slate-900",
												children: app.name
											}),
											app.description && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs text-slate-600 line-clamp-2",
												children: app.description
											})
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-2 shrink-0",
										children: [
											(app.lastUpdatedFields?.length || 0) > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-orange-100 border border-orange-200 text-orange-950 text-xs font-bold",
												children: [
													"Updated (",
													app.lastUpdatedFields.length,
													")"
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-semibold",
												children: [
													app.status,
													" · ",
													app.statusOverrideMode === "MANUAL" ? "Manual" : "Auto"
												]
											}),
											status === "PENDING_VERIFICATION" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Pending Verification" })]
											}),
											status === "UNDER_REVIEW" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-indigo-50 border border-indigo-200 text-indigo-800 text-xs font-bold",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Under Review" })]
											}),
											status === "APPROVED" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Approved & Live" })]
											}),
											status === "REJECTED" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-red-50 border border-red-200 text-red-800 text-xs font-bold",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleX, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Rejected" })]
											})
										]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-1 md:grid-cols-3 gap-3 bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-xs",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "space-y-1",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-slate-500 font-semibold uppercase tracking-wide text-[11px]",
													children: "Applicant Contact"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "font-bold text-slate-900",
													children: app.applicantName || "Member"
												}),
												app.applicantEmail && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-slate-600 truncate",
													children: app.applicantEmail
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "inline-flex items-center gap-1 font-semibold text-slate-800 tabular-nums",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Phone, { className: "w-3 h-3 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: app.applicantPhone || "—" })]
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "space-y-1.5",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-slate-500 font-semibold uppercase tracking-wide text-[11px]",
													children: "Aadhaar Verification"
												}),
												aadhaarFileId && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													onClick: () => setDocPreview({
														title: `Aadhaar Card · ${app.applicantName || app.name}`,
														fileUrlPath: `/v1/documents/${aadhaarFileId}`,
														fileName: app.aadhaarDocMeta?.fileName || "aadhaar-card",
														mimeTypeHint: app.aadhaarDocMeta?.mimeType || ""
													}),
													className: "min-h-[30px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white border border-slate-300 text-blue-700 font-semibold hover:bg-blue-50",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "View Uploaded Aadhaar" })]
												}) }),
												safeAadhaarDrive && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
													href: safeAadhaarDrive,
													target: "_blank",
													rel: "noopener noreferrer",
													className: "inline-flex items-center gap-1 text-blue-700 font-semibold hover:underline",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Open Aadhaar Drive Link" })]
												}) }),
												!aadhaarFileId && !safeAadhaarDrive && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-slate-500",
													children: "Not attached"
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "space-y-1.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-slate-500 font-semibold uppercase tracking-wide text-[11px]",
												children: "Creation Fee & Refund"
											}), (app.creationFeeAmount || 0) > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "font-bold text-slate-900 tabular-nums",
													children: [
														app.creationFeeCurrency || "INR",
														" ",
														app.creationFeeAmount,
														" ·",
														" ",
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "text-emerald-700",
															children: "100% Refundable"
														})
													]
												}),
												app.creationFeePaymentRef && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "text-slate-600 font-mono text-[11px]",
													children: ["Ref: ", app.creationFeePaymentRef]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex flex-wrap items-center gap-2",
													children: [feeProofFileId && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
														type: "button",
														onClick: () => setDocPreview({
															title: `Payment Proof · ${app.name}`,
															fileUrlPath: `/v1/documents/${feeProofFileId}`,
															fileName: app.creationFeeProofMeta?.fileName || "payment-proof",
															mimeTypeHint: app.creationFeeProofMeta?.mimeType || ""
														}),
														className: "inline-flex items-center gap-1 text-blue-700 font-semibold hover:underline",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "View Proof" })]
													}), safeFeeProofLink && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
														href: safeFeeProofLink,
														target: "_blank",
														rel: "noopener noreferrer",
														className: "inline-flex items-center gap-1 text-blue-700 font-semibold hover:underline",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Proof Link" })]
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex flex-wrap items-center gap-1.5 pt-1",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-[11px] text-slate-500",
														children: "Refund:"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
														disabled: isBusy,
														value: app.creationFeeRefundStatus || "HELD",
														onChange: (e) => handleUpdateAppRefund(app.id, e.target.value),
														className: "min-h-[28px] px-2 py-0.5 text-[11px] font-semibold border border-slate-300 rounded bg-white",
														children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
																value: "HELD",
																children: "Held"
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
																value: "REFUND_INITIATED",
																children: "Refund Initiated"
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
																value: "REFUNDED",
																children: "Refunded"
															})
														]
													})]
												})
											] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-slate-600",
												children: "No creation fee required"
											})]
										})
									]
								}),
								app.hasPendingPostApprovalEdit && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "p-3.5 rounded-xl bg-amber-50/80 border border-amber-200 space-y-3",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center justify-between gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs font-bold text-amber-950",
											children: "1-Time Post-Approval Edit Pending Admin Review"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] text-amber-800",
											children: "Live public tournament details remain unchanged until you approve & publish these edits."
										})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												disabled: isBusy,
												onClick: () => handleApprovePostApprovalEdit(app),
												className: "min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:opacity-50",
												children: [reviewingAction === `${app.id}:APPROVE_EDIT` ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3.5 h-3.5 animate-spin shrink-0" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-3.5 h-3.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: reviewingAction === `${app.id}:APPROVE_EDIT` ? "Approving..." : "Approve & Publish Edit" })]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												disabled: isBusy,
												onClick: () => {
													setRejectPostEditModalApp(app);
													setRejectPostEditReason("");
												},
												className: "min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 disabled:opacity-50",
												children: [reviewingAction === `${app.id}:REJECT_EDIT` ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3.5 h-3.5 animate-spin shrink-0" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleX, { className: "w-3.5 h-3.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Reject Edit" })]
											})]
										})]
									})
								}),
								app.lastUpdatedFields && app.lastUpdatedFields.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UpdatedFieldsDiffPanel, {
									diffs: app.lastUpdatedFields,
									title: "Updated Tournament Organiser Details to Verify",
									subtitle: "Exact fields changed by the organiser since previous submission.",
									updatedAt: app.lastUpdatedAt,
									accent: "orange",
									maxVisibleDefault: 6
								}),
								app.reviewNotes && status !== "REJECTED" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-2.5 rounded-lg bg-indigo-50 border border-indigo-200 text-xs text-indigo-900",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-bold",
											children: "Review Notes:"
										}),
										" ",
										app.reviewNotes
									]
								}),
								app.rejectionReason && status === "REJECTED" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-bold",
											children: "Rejection Reason:"
										}),
										" ",
										app.rejectionReason
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-1 sm:flex sm:flex-wrap items-center justify-end gap-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => openEdit(app),
											className: "min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-xl",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PenLine, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Edit All Details (4 Steps)" })]
										}),
										isPublisherUser(app) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => openStatusOverrideModal(app),
											className: "min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-xl",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersHorizontal, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Status" })]
										}),
										status === "APPROVED" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
											to: `/admin/tournaments/${app.id}/fixtures`,
											className: "min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-xl",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(GitBranch, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Fixtures" })]
										}),
										status !== "UNDER_REVIEW" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											disabled: isBusy,
											onClick: () => {
												setUnderReviewModalApp(app);
												setUnderReviewNotes(app.reviewNotes || "");
											},
											className: "min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50",
											children: [reviewingAction === `${app.id}:UNDER_REVIEW` ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3.5 h-3.5 animate-spin shrink-0" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-3.5 h-3.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: reviewingAction === `${app.id}:UNDER_REVIEW` ? "Updating..." : "Mark Under Review" })]
										}),
										status !== "APPROVED" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											disabled: isBusy,
											onClick: () => handleApproveApplication(app),
											className: "min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50",
											children: [reviewingAction === `${app.id}:APPROVE` ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3.5 h-3.5 animate-spin shrink-0" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-3.5 h-3.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: reviewingAction === `${app.id}:APPROVE` ? "Processing..." : "Approve & Publish" })]
										}),
										status !== "REJECTED" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											disabled: isBusy,
											onClick: () => {
												setRejectModalApp(app);
												setRejectReason(app.rejectionReason || "");
											},
											className: "min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-red-600 text-white hover:bg-red-700 disabled:opacity-50",
											children: [reviewingAction === `${app.id}:REJECT` ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3.5 h-3.5 animate-spin shrink-0" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleX, { className: "w-3.5 h-3.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: status === "APPROVED" ? "Revoke & Reject" : "Reject" })]
										})
									]
								})
							]
						}, app.id);
					})
				})]
			}) : tournaments.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-6 h-6" }),
				title: "No tournaments in database",
				description: "Create your first tournament to organize teams and live streams.",
				action: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: openCreate,
					className: "min-h-[42px] px-4 py-2 text-sm font-semibold text-white bg-slate-900 rounded-lg",
					children: "Create First Tournament"
				})
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "bg-white border border-slate-200 rounded-xl overflow-x-auto",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
					className: "w-full text-left border-collapse",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
						className: "border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-3 px-4",
								children: "Tournament"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-3 px-4",
								children: "Sport & Format"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-3 px-4",
								children: "Status"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-3 px-4",
								children: "Location"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-3 px-4 text-right",
								children: "Actions"
							})
						]
					}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
						className: "divide-y divide-slate-100 text-sm",
						children: tournaments.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
							className: "hover:bg-slate-50",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
									className: "py-3 px-4 font-medium text-slate-900",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: t.name }), t.season && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "text-xs text-slate-400",
										children: t.season
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
									className: "py-3 px-4 text-slate-600",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: t.sportType }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "text-xs text-slate-400",
										children: (t.format || "KNOCKOUT").replace(/_/g, " ")
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
									className: "py-3 px-4 text-slate-600",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center gap-1.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-semibold text-slate-800",
												children: t.status
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: `text-[10px] font-bold px-1.5 py-0.5 rounded ${t.statusOverrideMode === "MANUAL" ? "bg-amber-100 text-amber-900" : "bg-slate-100 text-slate-600"}`,
												children: t.statusOverrideMode === "MANUAL" ? "Manual" : "Auto Dates"
											})]
										}),
										t.statusOverrideMode === "MANUAL" && t.statusOverrideReason && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-[11px] text-amber-800 mt-0.5 line-clamp-1",
											title: t.statusOverrideReason,
											children: ["Reason: ", t.statusOverrideReason]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap gap-1 mt-0.5",
											children: [
												t.isPublished === false && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-[11px] font-semibold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded",
													children: "Draft"
												}),
												t.approvalStatus && t.approvalStatus !== "APPROVED" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-[11px] font-semibold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded",
													children: t.approvalStatus.replace(/_/g, " ")
												}),
												t.registrationOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded",
													children: ["Reg Open", t.paymentMode === "SECURITY_DEPOSIT" && (t.securityDepositAmount || 0) > 0 ? ` (Deposit ₹${t.securityDepositAmount})` : (t.registrationFee || 0) > 0 ? ` (Fee ₹${t.registrationFee})` : " (Free)"]
												}),
												(t.prizeMoney || t.prizes?.first?.amount || t.prizes?.first?.label) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "text-[11px] font-semibold text-[#EA580C] bg-orange-50 px-1.5 py-0.5 rounded",
													children: [
														"Prize:",
														" ",
														t.prizeMoney || t.prizes?.first?.amount || t.prizes?.first?.label
													]
												})
											]
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
									className: "py-3 px-4 text-slate-600",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: t.location || "—" }), t.googleMapsUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
										href: t.googleMapsUrl,
										target: "_blank",
										rel: "noreferrer",
										className: "inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:underline mt-0.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Maps Link" })]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
									className: "py-3 px-4 text-right whitespace-nowrap",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
											to: `/admin/tournaments/${t.id}/fixtures`,
											className: "inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-50 rounded-md mr-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(GitBranch, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Fixtures" })]
										}),
										isPublisherUser(t) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => openStatusOverrideModal(t),
											className: "inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-50 rounded-md mr-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersHorizontal, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Status" })]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											disabled: reviewingAppId === t.id,
											onClick: () => {
												setUnderReviewModalApp(t);
												setUnderReviewNotes(t.reviewNotes || "");
											},
											className: "inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-50 rounded-md mr-1 disabled:opacity-60",
											children: [reviewingAction === `${t.id}:UNDER_REVIEW` ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3.5 h-3.5 animate-spin shrink-0" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-3.5 h-3.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t.approvalStatus === "UNDER_REVIEW" ? "Under Review" : "Mark Review" })]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => openAwardsModal(t),
											className: "inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#EA580C] hover:bg-orange-50 rounded-md mr-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Award, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Results & Awards" })]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => openEdit(t),
											className: "inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-md mr-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PenLine, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Edit" })]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => setDeleteTarget(t),
											className: "inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50 rounded-md",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Delete" })]
										})
									]
								})
							]
						}, t.id))
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TournamentSetupWizardModal, {
				open: modalOpen,
				editing,
				canEditStatus: !editing || isPublisherUser(editing),
				form: wizardForm,
				setForm: setWizardForm,
				venues,
				teams,
				templates,
				selectedTemplateId,
				templateName,
				setTemplateName,
				savingTemplate,
				saving,
				onApplyTemplate: handleApplyTemplate,
				onSaveAsTemplate: handleSaveAsTemplate,
				onDeleteTemplate: handleDeleteTemplate,
				onClose: () => setModalOpen(false),
				onSubmit: handleSave,
				onValidationError: (msg) => setError(msg)
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: Boolean(awardsTarget),
				onClose: () => setAwardsTarget(null),
				title: `Results, Positions & Awards · ${awardsTarget?.name || ""}`,
				subtitle: "Publish partial or final rankings, Best Player, and unlimited custom awards.",
				maxWidthClass: "max-w-3xl",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleSaveAwards,
					className: "space-y-5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs font-semibold text-slate-700 mb-1",
								children: "Tournament Status"
							}), isPublisherUser(awardsTarget) ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: awardsStatus,
								onChange: (e) => setAwardsStatus(e.target.value),
								className: "w-full min-h-[38px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "UPCOMING",
										children: "UPCOMING"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "ONGOING",
										children: "ONGOING"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "COMPLETED",
										children: "COMPLETED"
									})
								]
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-h-[38px] px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50 text-slate-700 flex items-center justify-between",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-semibold text-slate-900",
									children: awardsStatus
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Publisher-only lock" })]
							})] })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
									className: "text-xs font-bold uppercase tracking-wider text-slate-700 inline-flex items-center gap-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Medal, { className: "w-4 h-4 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Tournament Positions (Optional / Partial Allowed)" })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => {
										const nextRank = positions.reduce((m, p) => Math.max(m, Number(p.rank) || 0), 0) + 1;
										setPositions((prev) => [...prev, {
											rank: nextRank,
											label: defaultRankLabel(nextRank),
											teamId: null,
											teamName: "",
											prizeNote: ""
										}]);
									},
									className: "min-h-[30px] inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Add Position" })]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "space-y-2",
								children: positions.map((pos, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-1 sm:grid-cols-12 gap-2 items-center bg-white p-2.5 rounded-lg border border-slate-200",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "sm:col-span-3",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												value: pos.label,
												onChange: (e) => setPositions((prev) => prev.map((item, i) => i === idx ? {
													...item,
													label: e.target.value
												} : item)),
												placeholder: "1st Position",
												className: "w-full min-h-[34px] px-2.5 py-1 text-xs font-semibold border border-slate-300 rounded-md"
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "sm:col-span-4",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
												value: pos.teamId || "",
												onChange: (e) => {
													const tid = e.target.value;
													const tm = awardsTeams.find((x) => x.id === tid);
													setPositions((prev) => prev.map((item, i) => i === idx ? {
														...item,
														teamId: tid || null,
														teamName: tm ? tm.name : item.teamName
													} : item));
												},
												className: "w-full min-h-[34px] px-2 py-1 text-xs border border-slate-300 rounded-md bg-white",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "",
													children: "Select team or enter manually →"
												}), awardsTeams.map((tm) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: tm.id,
													children: tm.name
												}, tm.id))]
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "sm:col-span-2",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												value: pos.teamName,
												onChange: (e) => setPositions((prev) => prev.map((item, i) => i === idx ? {
													...item,
													teamName: e.target.value
												} : item)),
												placeholder: "Team name",
												className: "w-full min-h-[34px] px-2.5 py-1 text-xs border border-slate-300 rounded-md"
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "sm:col-span-2",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												value: pos.prizeNote || "",
												onChange: (e) => setPositions((prev) => prev.map((item, i) => i === idx ? {
													...item,
													prizeNote: e.target.value
												} : item)),
												placeholder: "Prize note",
												className: "w-full min-h-[34px] px-2.5 py-1 text-xs border border-slate-300 rounded-md"
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "sm:col-span-1 flex justify-end",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => setPositions((prev) => prev.filter((_, i) => i !== idx)),
												"aria-label": "Remove position",
												className: "min-h-[30px] min-w-[30px] inline-flex items-center justify-center rounded-md text-red-600 hover:bg-red-50",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" })
											})
										})
									]
								}, idx))
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
										className: "text-xs font-bold uppercase tracking-wider text-slate-700 inline-flex items-center gap-1.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-4 h-4 text-amber-500" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Best Player / Player of the Tournament" })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "flex items-center gap-1.5",
										children: [
											{
												id: "NONE",
												label: "None"
											},
											{
												id: "PLAYER",
												label: "From Roster"
											},
											{
												id: "MANUAL",
												label: "Manual Entry"
											}
										].map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => setBestPlayer((prev) => ({
												...prev,
												mode: m.id
											})),
											className: `min-h-[28px] px-2.5 py-1 rounded-md text-[11px] font-semibold border ${bestPlayer.mode === m.id ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-700 border-slate-300"}`,
											children: m.label
										}, m.id))
									})]
								}),
								bestPlayer.mode === "PLAYER" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-medium text-slate-600 mb-1",
										children: "Select Registered Player"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										value: bestPlayer.playerId || "",
										onChange: (e) => {
											const pid = e.target.value;
											const found = awardsPlayers.find((p) => p.id === pid);
											const tObj = found && typeof found.teamId === "object" && found.teamId ? found.teamId : null;
											setBestPlayer((prev) => ({
												...prev,
												playerId: pid || null,
												playerName: found ? found.name : "",
												teamId: tObj?._id || (typeof found?.teamId === "string" ? found.teamId : null),
												teamName: tObj?.name || ""
											}));
										},
										className: "w-full min-h-[36px] px-2.5 py-1 text-xs border border-slate-300 rounded-lg bg-white",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "",
											children: "Choose player..."
										}), awardsPlayers.map((p) => {
											const teamLabel = typeof p.teamId === "object" && p.teamId ? ` (${p.teamId.name})` : "";
											return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
												value: p.id,
												children: [p.name, teamLabel]
											}, p.id);
										})]
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs font-medium text-slate-600 mb-1",
										children: "Performance Summary"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										value: bestPlayer.performanceNote || "",
										onChange: (e) => setBestPlayer((prev) => ({
											...prev,
											performanceNote: e.target.value
										})),
										placeholder: "e.g. 240 Runs & 9 Wickets",
										className: "w-full min-h-[36px] px-2.5 py-1 text-xs border border-slate-300 rounded-lg bg-white"
									})] })]
								}),
								bestPlayer.mode === "MANUAL" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-1 sm:grid-cols-3 gap-2.5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											value: bestPlayer.playerName,
											onChange: (e) => setBestPlayer((prev) => ({
												...prev,
												playerName: e.target.value,
												playerId: null
											})),
											placeholder: "Player name *",
											className: "min-h-[36px] px-2.5 py-1 text-xs border border-slate-300 rounded-lg bg-white"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											value: bestPlayer.teamName || "",
											onChange: (e) => setBestPlayer((prev) => ({
												...prev,
												teamName: e.target.value
											})),
											placeholder: "Team name",
											className: "min-h-[36px] px-2.5 py-1 text-xs border border-slate-300 rounded-lg bg-white"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											value: bestPlayer.performanceNote || "",
											onChange: (e) => setBestPlayer((prev) => ({
												...prev,
												performanceNote: e.target.value
											})),
											placeholder: "Stats / Achievement",
											className: "min-h-[36px] px-2.5 py-1 text-xs border border-slate-300 rounded-lg bg-white"
										})
									]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "text-xs font-bold uppercase tracking-wider text-slate-700",
									children: "Custom Awards & Recognitions"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setCustomAwardFields((prev) => [...prev, {
										id: `cf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
										label: "",
										value: ""
									}]),
									className: "min-h-[30px] inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Add Custom Field" })]
								})]
							}), customAwardFields.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500",
								children: "Add awards such as Best Bowler, Highest Run Scorer, Fair Play Team, or Emerging Player."
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "space-y-2",
								children: customAwardFields.map((field, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-12 gap-2 items-center",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											value: field.label,
											onChange: (e) => setCustomAwardFields((prev) => prev.map((item, i) => i === idx ? {
												...item,
												label: e.target.value
											} : item)),
											placeholder: "Label (e.g. Best Bowler)",
											className: "col-span-5 min-h-[34px] px-2.5 py-1 text-xs border border-slate-300 rounded-md bg-white"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											value: field.value,
											onChange: (e) => setCustomAwardFields((prev) => prev.map((item, i) => i === idx ? {
												...item,
												value: e.target.value
											} : item)),
											placeholder: "Value (e.g. Rahul Sharma · 14 Wkts)",
											className: "col-span-6 min-h-[34px] px-2.5 py-1 text-xs border border-slate-300 rounded-md bg-white"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "col-span-1 flex justify-end",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => setCustomAwardFields((prev) => prev.filter((_, i) => i !== idx)),
												"aria-label": "Delete custom field",
												className: "min-h-[30px] min-w-[30px] inline-flex items-center justify-center rounded-md text-red-600 hover:bg-red-50",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" })
											})
										})
									]
								}, field.id || idx))
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2 pt-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setAwardsTarget(null),
								className: "min-h-[36px] px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg",
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "submit",
								disabled: savingAwards,
								className: "min-h-[36px] inline-flex items-center justify-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-[#EA580C] rounded-lg hover:bg-orange-600 disabled:opacity-50",
								children: [savingAwards && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3.5 h-3.5 animate-spin shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: savingAwards ? "Saving..." : "Save Results & Awards" })]
							})]
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ConfirmDialog, {
				open: Boolean(deleteTarget),
				onClose: () => setDeleteTarget(null),
				onConfirm: handleDelete,
				loading: deleting,
				title: "Delete Tournament",
				message: `Delete "${deleteTarget?.name}" from MongoDB? Existing live streams will remain preserved.`,
				confirmLabel: "Delete"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: Boolean(rejectModalApp),
				onClose: () => setRejectModalApp(null),
				title: `Reject Application · ${rejectModalApp?.name || ""}`,
				subtitle: "The applicant will be notified in real time and can edit & resubmit.",
				maxWidthClass: "max-w-lg",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleConfirmReject,
					className: "space-y-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-xs font-semibold text-slate-700 mb-1",
						children: "Rejection Reason *"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
						required: true,
						rows: 3,
						value: rejectReason,
						onChange: (e) => setRejectReason(e.target.value),
						placeholder: "e.g. Aadhaar image is blurry or Drive link is private...",
						className: "w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex justify-end gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setRejectModalApp(null),
							className: "min-h-[38px] px-4 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg",
							children: "Cancel"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "submit",
							disabled: Boolean(reviewingAppId),
							className: "min-h-[38px] inline-flex items-center justify-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-red-600 rounded-lg hover:bg-red-700 disabled:opacity-50",
							children: [reviewingAction === `${rejectModalApp?.id}:REJECT` && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3.5 h-3.5 animate-spin shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: reviewingAppId ? "Rejecting..." : "Confirm Reject" })]
						})]
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: Boolean(underReviewModalApp),
				onClose: () => setUnderReviewModalApp(null),
				title: `Move to Under Review · ${underReviewModalApp?.name || ""}`,
				subtitle: "Temporarily unpublishes public listing (if approved) while verification or edits are reviewed.",
				maxWidthClass: "max-w-lg",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleConfirmUnderReview,
					className: "space-y-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
						className: "block text-xs font-semibold text-slate-700 mb-1",
						children: "Review Notes (Visible to applicant)"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
						rows: 3,
						value: underReviewNotes,
						onChange: (e) => setUnderReviewNotes(e.target.value),
						placeholder: "e.g. Verifying venue booking and updated prize pool details...",
						className: "w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex justify-end gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setUnderReviewModalApp(null),
							className: "min-h-[38px] px-4 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg",
							children: "Cancel"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "submit",
							disabled: Boolean(reviewingAppId),
							className: "min-h-[38px] inline-flex items-center justify-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-50",
							children: [reviewingAction === `${underReviewModalApp?.id}:UNDER_REVIEW` && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3.5 h-3.5 animate-spin shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: reviewingAppId ? "Updating..." : "Set Under Review" })]
						})]
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: Boolean(statusModalTarget),
				onClose: () => setStatusModalTarget(null),
				title: `Tournament Status Control · ${statusModalTarget?.name || ""}`,
				subtitle: "Automatically tracks start & end dates, or manually override with a reason.",
				maxWidthClass: "max-w-lg",
				children: statusModalTarget && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleSaveStatusOverride,
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-semibold",
									children: "Dates:"
								}),
								" ",
								statusModalTarget.startDate ? new Date(statusModalTarget.startDate).toLocaleDateString() : "No start date",
								" ",
								statusModalTarget.endDate ? `– ${new Date(statusModalTarget.endDate).toLocaleDateString()}` : ""
							] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-semibold",
									children: "Date-Computed Status:"
								}),
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-bold text-slate-900",
									children: computeDateDrivenTournamentStatus(statusModalTarget.startDate, statusModalTarget.endDate) || "Not enough dates (keeps current)"
								})
							] })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => setStatusMode("AUTO"),
								className: `min-h-[40px] px-3 py-2 rounded-lg text-xs font-semibold border flex items-center justify-center gap-1.5 ${statusMode === "AUTO" ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Auto (By Dates)" })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => setStatusMode("MANUAL"),
								className: `min-h-[40px] px-3 py-2 rounded-lg text-xs font-semibold border flex items-center justify-center gap-1.5 ${statusMode === "MANUAL" ? "bg-[#EA580C] text-white border-[#EA580C]" : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersHorizontal, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Manual Override" })]
							})]
						}),
						statusMode === "MANUAL" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: "Override Status *"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
							value: statusValue,
							onChange: (e) => setStatusValue(e.target.value),
							className: "w-full min-h-[38px] px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "UPCOMING",
									children: "UPCOMING"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "ONGOING",
									children: "ONGOING (Running)"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "COMPLETED",
									children: "COMPLETED"
								})
							]
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-semibold text-slate-700 mb-1",
							children: statusMode === "MANUAL" ? "Reason for Manual Change *" : "Note (Optional)"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
							rows: 2,
							required: statusMode === "MANUAL",
							value: statusReason,
							onChange: (e) => setStatusReason(e.target.value),
							placeholder: statusMode === "MANUAL" ? "e.g. Postponed due to rain, or started matches early" : "e.g. Resuming automatic date-based schedule",
							className: "w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
						})] }),
						statusModalTarget.statusHistory && statusModalTarget.statusHistory.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-1.5 max-h-36 overflow-y-auto border-t border-slate-200 pt-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] font-bold uppercase tracking-wider text-slate-500",
								children: "Recent Status Changes"
							}), statusModalTarget.statusHistory.slice().reverse().slice(0, 5).map((h, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "text-[11px] bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5 flex items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "min-w-0 truncate",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: h.status }),
										" (",
										h.mode,
										") · ",
										h.reason,
										" — ",
										h.actorName
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-slate-400 shrink-0",
									children: new Date(h.changedAt).toLocaleDateString()
								})]
							}, `${h.changedAt}-${i}`))]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2 pt-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setStatusModalTarget(null),
								className: "min-h-[38px] px-4 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg",
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "submit",
								disabled: savingStatus,
								className: "min-h-[38px] inline-flex items-center justify-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50",
								children: [savingStatus && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3.5 h-3.5 animate-spin shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: savingStatus ? "Saving..." : "Apply Status" })]
							})]
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PaymentProofViewerModal, {
				open: Boolean(docPreview),
				onClose: () => setDocPreview(null),
				title: docPreview?.title || "Document Verification",
				fileUrlPath: docPreview?.fileUrlPath || "",
				fileName: docPreview?.fileName,
				mimeTypeHint: docPreview?.mimeTypeHint,
				portal: "admin"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: Boolean(rejectPostEditModalApp),
				onClose: () => setRejectPostEditModalApp(null),
				title: `Reject Post-Approval Edit · ${rejectPostEditModalApp?.name || ""}`,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleConfirmRejectPostApprovalEdit,
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-600",
							children: "The current live tournament listing will remain intact. Provide a clear reason so the organizer knows why the edit was declined."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
							rows: 3,
							required: true,
							value: rejectPostEditReason,
							onChange: (e) => setRejectPostEditReason(e.target.value),
							placeholder: "Reason for rejecting post-approval edit...",
							className: "w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setRejectPostEditModalApp(null),
								className: "min-h-[38px] px-4 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg",
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "submit",
								disabled: Boolean(reviewingAppId),
								className: "min-h-[38px] inline-flex items-center justify-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-red-600 rounded-lg hover:bg-red-700 disabled:opacity-50",
								children: [reviewingAction === `${rejectPostEditModalApp?.id}:REJECT_EDIT` && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3.5 h-3.5 animate-spin shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: reviewingAppId ? "Rejecting..." : "Confirm Reject Edit" })]
							})]
						})
					]
				})
			})
		]
	});
}
export { AdminTournamentsPage };
