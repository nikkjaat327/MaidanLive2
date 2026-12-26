import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, At as Plus, Cr as ExternalLink, j as Trash2, mn as MapPin, zt as PenLine } from "./icons-vendor-BrH_wgPl.js";
import { n as useQueryClient } from "./QueryClientProvider-DWxwSZOq.js";
import { t as platformOpsService } from "./platformOpsService-YNQKld8F.js";
import { p as extractApiError } from "./httpClient-DDeKIgOY.js";
import { A as EmptyState, P as TableSkeleton, St as useVenuesListQuery, d as Modal, jt as FeedbackBanner } from "./index-DPk2Ckn0.js";
import { t as ConfirmDialog } from "./ConfirmDialog-CIjgxyrO.js";
import { r as queryKeys } from "./queryKeys-soaF7rxF.js";
import { c as useScrollRestoration } from "./useAuth-GOldhoGN.js";
import { t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
// src/pages/admin/AdminVenuesPage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function buildDirectionsUrl(v) {
	if (v.latitude !== null && v.latitude !== void 0 && v.longitude !== null && v.longitude !== void 0) return `https://www.google.com/maps/search/?api=1&query=${v.latitude},${v.longitude}`;
	const q = [
		v.name,
		v.address,
		v.city,
		v.state
	].filter(Boolean).join(", ");
	return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}
function AdminVenuesPage() {
	const queryClient = useQueryClient();
	const venuesQuery = useVenuesListQuery();
	const venues = venuesQuery.data ?? [];
	const loading = venuesQuery.isLoading && !venuesQuery.data;
	const [mutationError, setMutationError] = (0, import_react.useState)(null);
	const error = mutationError || (venuesQuery.isError ? extractApiError(venuesQuery.error, "Failed to load venues.") : null);
	const setError = (0, import_react.useCallback)((val) => setMutationError(val), []);
	const [success, setSuccess] = (0, import_react.useState)(null);
	const [modalOpen, setModalOpen] = (0, import_react.useState)(false);
	const [editing, setEditing] = (0, import_react.useState)(null);
	const [name, setName] = (0, import_react.useState)("");
	const [address, setAddress] = (0, import_react.useState)("");
	const [city, setCity] = (0, import_react.useState)("");
	const [stateName, setStateName] = (0, import_react.useState)("");
	const [details, setDetails] = (0, import_react.useState)("");
	const [latitude, setLatitude] = (0, import_react.useState)("");
	const [longitude, setLongitude] = (0, import_react.useState)("");
	const [saving, setSaving] = (0, import_react.useState)(false);
	const [deleteTarget, setDeleteTarget] = (0, import_react.useState)(null);
	const [deleting, setDeleting] = (0, import_react.useState)(false);
	const loadVenues = (0, import_react.useCallback)(async () => {
		await queryClient.invalidateQueries({ queryKey: queryKeys.venues() });
	}, [queryClient]);
	useScrollRestoration("admin-venues", { ready: !loading });
	function openCreate() {
		setEditing(null);
		setName("");
		setAddress("");
		setCity("");
		setStateName("");
		setDetails("");
		setLatitude("");
		setLongitude("");
		setModalOpen(true);
	}
	function openEdit(v) {
		setEditing(v);
		setName(v.name);
		setAddress(v.address || "");
		setCity(v.city || "");
		setStateName(v.state || "");
		setDetails(v.details || "");
		setLatitude(v.latitude !== null && v.latitude !== void 0 ? String(v.latitude) : "");
		setLongitude(v.longitude !== null && v.longitude !== void 0 ? String(v.longitude) : "");
		setModalOpen(true);
	}
	async function handleSave(e) {
		e.preventDefault();
		try {
			setSaving(true);
			setError(null);
			const payload = {
				name: name.trim(),
				address: address.trim(),
				city: city.trim(),
				state: stateName.trim(),
				details: details.trim(),
				latitude: latitude.trim() ? Number(latitude) : null,
				longitude: longitude.trim() ? Number(longitude) : null
			};
			if (editing) {
				await platformOpsService.updateVenue(editing.id, payload);
				setSuccess("Venue updated.");
			} else {
				await platformOpsService.createVenue(payload);
				setSuccess("Venue created.");
			}
			setModalOpen(false);
			await loadVenues();
		} catch (err) {
			setError(extractApiError(err, "Failed to save venue."));
		} finally {
			setSaving(false);
		}
	}
	async function handleDelete() {
		if (!deleteTarget) return;
		try {
			setDeleting(true);
			await platformOpsService.deleteVenue(deleteTarget.id);
			setDeleteTarget(null);
			setSuccess("Venue deleted.");
			await loadVenues();
		} catch (err) {
			setError(extractApiError(err, "Failed to delete venue."));
		} finally {
			setDeleting(false);
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col sm:flex-row sm:items-center justify-between gap-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "font-display text-2xl sm:text-3xl font-bold text-slate-900",
					children: "Grounds & Venues"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-slate-500 mt-1",
					children: "Manage reusable stadiums and local sports grounds for matches, tournaments, and spectator directions."
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: openCreate,
					className: "min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 whitespace-nowrap",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Add Venue" })]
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
			loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TableSkeleton, { rows: 4 }) : venues.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "w-6 h-6" }),
				title: "No venues added yet",
				description: "Create reusable grounds with street addresses or GPS coordinates for tournaments and streams.",
				action: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: openCreate,
					className: "min-h-[42px] px-4 py-2 text-sm font-semibold text-white bg-slate-900 rounded-lg",
					children: "Add First Venue"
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
								children: "Venue Name"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-3 px-4",
								children: "Address"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-3 px-4",
								children: "City / State"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-3 px-4",
								children: "Map Link"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "py-3 px-4 text-right",
								children: "Actions"
							})
						]
					}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
						className: "divide-y divide-slate-100 text-sm",
						children: venues.map((v) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
							className: "hover:bg-slate-50",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
									className: "py-3 px-4 font-semibold text-slate-900",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: v.name }), v.details && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "text-xs text-slate-500 font-normal",
										children: v.details
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "py-3 px-4 text-slate-600",
									children: v.address || "—"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "py-3 px-4 text-slate-600",
									children: [v.city, v.state].filter(Boolean).join(", ") || "—"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "py-3 px-4",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
										href: buildDirectionsUrl(v),
										target: "_blank",
										rel: "noopener noreferrer",
										className: "inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Open Maps" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { className: "w-3 h-3" })]
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
									className: "py-3 px-4 text-right whitespace-nowrap",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => openEdit(v),
										className: "inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-md mr-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PenLine, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Edit" })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => setDeleteTarget(v),
										className: "inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 rounded-md",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Delete" })]
									})]
								})
							]
						}, v.id))
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Modal, {
				open: modalOpen,
				onClose: () => setModalOpen(false),
				title: editing ? "Edit Venue" : "Add Venue",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleSave,
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-sm font-medium text-slate-700 mb-1",
							children: "Venue Name *"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							required: true,
							value: name,
							onChange: (e) => setName(e.target.value),
							placeholder: "e.g. Shivaji Maidan Ground",
							className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-sm font-medium text-slate-700 mb-1",
							children: "Street Address"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							value: address,
							onChange: (e) => setAddress(e.target.value),
							placeholder: "Road, sector, or landmark",
							className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 sm:grid-cols-2 gap-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-sm font-medium text-slate-700 mb-1",
									children: "City"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: city,
									onChange: (e) => setCity(e.target.value),
									className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-sm font-medium text-slate-700 mb-1",
									children: "State / Region"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: stateName,
									onChange: (e) => setStateName(e.target.value),
									placeholder: "e.g., Maharashtra",
									className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-sm font-medium text-slate-700 mb-1",
									children: "Latitude (Optional)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									step: "any",
									value: latitude,
									onChange: (e) => setLatitude(e.target.value),
									placeholder: "e.g. 18.5204",
									className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-sm font-medium text-slate-700 mb-1",
									children: "Longitude (Optional)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									step: "any",
									value: longitude,
									onChange: (e) => setLongitude(e.target.value),
									placeholder: "e.g. 73.8567",
									className: "w-full min-h-[42px] px-3 py-2 text-sm border border-slate-300 rounded-lg"
								})] })
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-sm font-medium text-slate-700 mb-1",
							children: "Ground Notes / Facilities"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
							rows: 2,
							value: details,
							onChange: (e) => setDetails(e.target.value),
							placeholder: "Turf pitch, floodlights, seating...",
							className: "w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2 pt-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setModalOpen(false),
								className: "min-h-[42px] px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg",
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								disabled: saving,
								className: "min-h-[42px] px-5 py-2 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50",
								children: saving ? "Saving..." : "Save Venue"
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
				title: "Delete Venue",
				message: `Remove "${deleteTarget?.name}" from saved venues?`,
				confirmLabel: "Delete"
			})
		]
	});
}
export { AdminVenuesPage };
