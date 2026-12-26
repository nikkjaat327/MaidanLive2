import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, Cn as LoaderCircle, D as Trophy, Wr as Clock, a as X, b as UserCheck, h as Users, ht as Search, mn as MapPin, xi as Building2, zi as ArrowRight } from "./icons-vendor-BrH_wgPl.js";
import { t as require_jsx_runtime, u as useNavigate } from "./react-vendor-jU9SdhP0.js";
import { T as axios, p as extractApiError } from "./httpClient-DDeKIgOY.js";
import { Vt as TeamAvatar, n as useDebounce } from "./index-qbwMYAnc.js";
import { t as entityService } from "./entityService-C8057SqB.js";
// src/components/common/GlobalSearchModal.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var RECENT_SEARCHES_KEY = "maidanlive_recent_searches";
function readRecentSearches() {
	try {
		const raw = localStorage.getItem(RECENT_SEARCHES_KEY);
		if (!raw) return [];
		const parsed = JSON.parse(raw);
		return Array.isArray(parsed) ? parsed.filter((s) => typeof s === "string") : [];
	} catch {
		return [];
	}
}
function saveRecentSearch(term) {
	const clean = term.trim();
	if (!clean) return readRecentSearches();
	const next = [clean, ...readRecentSearches().filter((s) => s.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
	try {
		localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
	} catch {}
	return next;
}
function GlobalSearchModal({ open, onClose }) {
	const navigate = useNavigate();
	const inputRef = (0, import_react.useRef)(null);
	const [query, setQuery] = (0, import_react.useState)("");
	const [category, setCategory] = (0, import_react.useState)("all");
	const [results, setResults] = (0, import_react.useState)(null);
	const [loading, setLoading] = (0, import_react.useState)(false);
	const [error, setError] = (0, import_react.useState)(null);
	const [recentSearches, setRecentSearches] = (0, import_react.useState)(() => readRecentSearches());
	const [activeIndex, setActiveIndex] = (0, import_react.useState)(0);
	const debouncedQuery = useDebounce(query.trim(), 280);
	(0, import_react.useEffect)(() => {
		if (!open) return;
		setRecentSearches(readRecentSearches());
		const prevOverflow = document.body.style.overflow;
		document.body.style.overflow = "hidden";
		const focusTimer = window.setTimeout(() => {
			inputRef.current?.focus();
		}, 30);
		return () => {
			document.body.style.overflow = prevOverflow;
			window.clearTimeout(focusTimer);
		};
	}, [open]);
	(0, import_react.useEffect)(() => {
		if (!open) return;
		if (!debouncedQuery) {
			setResults(null);
			setLoading(false);
			setError(null);
			setActiveIndex(0);
			return;
		}
		const controller = new AbortController();
		let cancelled = false;
		async function fetchResults() {
			try {
				setLoading(true);
				setError(null);
				const data = await entityService.globalSearch(debouncedQuery, category, controller.signal);
				if (cancelled) return;
				setResults(data);
				setActiveIndex(0);
			} catch (err) {
				if (cancelled || axios.isCancel(err)) return;
				setError(extractApiError(err, "Unable to search right now."));
			} finally {
				if (!cancelled) setLoading(false);
			}
		}
		fetchResults();
		return () => {
			cancelled = true;
			controller.abort();
		};
	}, [
		open,
		debouncedQuery,
		category
	]);
	const visibleUsers = (0, import_react.useMemo)(() => {
		if (!results?.users) return [];
		if (category !== "all" && category !== "users") return [];
		return results.users.slice(0, category === "all" ? 4 : 12);
	}, [results, category]);
	const visibleTournaments = (0, import_react.useMemo)(() => {
		if (!results) return [];
		if (category !== "all" && category !== "tournaments") return [];
		return results.tournaments.slice(0, category === "all" ? 5 : 12);
	}, [results, category]);
	const visibleTeams = (0, import_react.useMemo)(() => {
		if (!results) return [];
		if (category !== "all" && category !== "teams") return [];
		return results.teams.slice(0, category === "all" ? 5 : 12);
	}, [results, category]);
	const visiblePlayers = (0, import_react.useMemo)(() => {
		if (!results) return [];
		if (category !== "all" && category !== "players") return [];
		return results.players.slice(0, category === "all" ? 5 : 12);
	}, [results, category]);
	const visibleAcademies = (0, import_react.useMemo)(() => {
		if (!results?.academies) return [];
		if (category !== "all" && category !== "academies") return [];
		return results.academies.slice(0, category === "all" ? 4 : 12);
	}, [results, category]);
	const flatItems = (0, import_react.useMemo)(() => {
		const items = [];
		for (const u of visibleUsers) items.push({
			key: `u-${u.id}`,
			to: u.username ? `/u/${encodeURIComponent(u.username)}` : `/users/${u.id}`
		});
		for (const t of visibleTournaments) items.push({
			key: `t-${t.id}`,
			to: `/tournaments/${t.id}`
		});
		for (const tm of visibleTeams) items.push({
			key: `tm-${tm.id}`,
			to: `/teams/${tm.id}`
		});
		for (const p of visiblePlayers) items.push({
			key: `p-${p.id}`,
			to: `/players/${p.id}`
		});
		for (const ac of visibleAcademies) items.push({
			key: `ac-${ac.id}`,
			to: `/academies/${ac.id}`
		});
		return items;
	}, [
		visibleUsers,
		visibleTournaments,
		visibleTeams,
		visiblePlayers,
		visibleAcademies
	]);
	const indexByKey = (0, import_react.useMemo)(() => {
		const map = /* @__PURE__ */ new Map();
		flatItems.forEach((item, idx) => map.set(item.key, idx));
		return map;
	}, [flatItems]);
	function handleNavigateTo(to, termToSave) {
		const term = (termToSave ?? query).trim();
		if (term) setRecentSearches(saveRecentSearch(term));
		onClose();
		navigate(to);
	}
	function handleOpenFullSearch() {
		const trimmed = query.trim();
		if (trimmed) {
			setRecentSearches(saveRecentSearch(trimmed));
			onClose();
			navigate(`/search?q=${encodeURIComponent(trimmed)}`);
		} else {
			onClose();
			navigate("/search");
		}
	}
	function handleKeyDown(e) {
		if (e.key === "Escape") {
			e.preventDefault();
			onClose();
			return;
		}
		if (e.key === "ArrowDown") {
			if (flatItems.length === 0) return;
			e.preventDefault();
			setActiveIndex((prev) => (prev + 1) % flatItems.length);
			return;
		}
		if (e.key === "ArrowUp") {
			if (flatItems.length === 0) return;
			e.preventDefault();
			setActiveIndex((prev) => (prev - 1 + flatItems.length) % flatItems.length);
			return;
		}
		if (e.key === "Enter") {
			e.preventDefault();
			const target = flatItems[activeIndex];
			if (target) handleNavigateTo(target.to);
			else if (query.trim()) handleOpenFullSearch();
		}
	}
	if (!open) return null;
	const hasQuery = query.trim().length > 0;
	const totalEntityMatches = visibleUsers.length + visibleTournaments.length + visibleTeams.length + visiblePlayers.length + visibleAcademies.length;
	const extraMatchesCount = (results?.matches.length ?? 0) + (results?.venues.length ?? 0) + (results?.organizers.length ?? 0) + (results?.posts?.length ?? 0);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		role: "dialog",
		"aria-modal": "true",
		"aria-label": "Global Search",
		onKeyDown: handleKeyDown,
		onClick: (e) => {
			if (e.target === e.currentTarget) onClose();
		},
		className: "fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-start justify-center p-3 sm:p-6 pt-12 sm:pt-20 overflow-y-auto",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "w-full max-w-2xl bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[82vh]",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "p-3 sm:p-4 border-b border-slate-200 flex items-center gap-2.5",
					children: [
						loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-5 h-5 text-[#EA580C] animate-spin shrink-0" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "w-5 h-5 text-slate-400 shrink-0" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							ref: inputRef,
							type: "text",
							value: query,
							onChange: (e) => setQuery(e.target.value),
							placeholder: "Search tournaments, teams, or players...",
							"aria-label": "Search tournaments, teams, or players",
							className: "flex-1 bg-transparent text-sm sm:text-base text-slate-900 placeholder:text-slate-400 focus:outline-none min-w-0"
						}),
						hasQuery && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => {
								setQuery("");
								setResults(null);
								inputRef.current?.focus();
							},
							"aria-label": "Clear search query",
							className: "min-w-[44px] min-h-[44px] rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center shrink-0",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-4 h-4" })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: onClose,
							"aria-label": "Close search",
							className: "min-h-[44px] px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-50 inline-flex items-center gap-1 shrink-0",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-3.5 h-3.5 sm:hidden" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "hidden sm:inline",
									children: "ESC"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "sm:hidden",
									children: "Close"
								})
							]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "px-3 sm:px-4 py-2 border-b border-slate-100 bg-slate-50/70 flex items-center gap-1.5 overflow-x-auto",
					children: [
						{
							id: "all",
							label: "All"
						},
						{
							id: "users",
							label: `People${results?.users ? ` (${results.users.length})` : ""}`
						},
						{
							id: "tournaments",
							label: `Tournaments${results ? ` (${results.tournaments.length})` : ""}`
						},
						{
							id: "teams",
							label: `Teams${results ? ` (${results.teams.length})` : ""}`
						},
						{
							id: "players",
							label: `Players${results ? ` (${results.players.length})` : ""}`
						},
						{
							id: "academies",
							label: `Academies${results?.academies ? ` (${results.academies.length})` : ""}`
						}
					].map((tab) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						"aria-pressed": category === tab.id,
						onClick: () => setCategory(tab.id),
						className: `min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${category === tab.id ? "bg-slate-900 text-white" : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"}`,
						children: tab.label
					}, tab.id))
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex-1 overflow-y-auto p-3 sm:p-4 space-y-4",
					children: [error && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700",
						children: error
					}), !hasQuery ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-4",
						children: [recentSearches.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-[11px] font-bold uppercase tracking-wider text-slate-400 inline-flex items-center gap-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Recent Searches" })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => {
										try {
											localStorage.removeItem(RECENT_SEARCHES_KEY);
										} catch {}
										setRecentSearches([]);
									},
									className: "text-[11px] text-slate-400 hover:text-slate-700",
									children: "Clear"
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex flex-wrap gap-2",
								children: recentSearches.map((term) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setQuery(term),
									className: "px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-medium text-slate-700 hover:border-[#EA580C] hover:text-[#EA580C] transition-colors",
									children: term
								}, term))
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] font-bold uppercase tracking-wider text-slate-400",
								children: "Quick Browse"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 sm:grid-cols-3 gap-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => handleNavigateTo("/tournaments"),
										className: "p-3 rounded-xl border border-slate-200 hover:border-orange-300 bg-white text-left flex items-center gap-2.5 transition-colors",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-4 h-4 text-[#EA580C] shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs font-bold text-slate-900",
											children: "Tournaments"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] text-slate-500",
											children: "Cups & brackets"
										})] })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => handleNavigateTo("/teams"),
										className: "p-3 rounded-xl border border-slate-200 hover:border-emerald-300 bg-white text-left flex items-center gap-2.5 transition-colors",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "w-4 h-4 text-emerald-600 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs font-bold text-slate-900",
											children: "Teams"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] text-slate-500",
											children: "Squads & cities"
										})] })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => handleNavigateTo("/players"),
										className: "p-3 rounded-xl border border-slate-200 hover:border-sky-300 bg-white text-left flex items-center gap-2.5 transition-colors",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserCheck, { className: "w-4 h-4 text-sky-600 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs font-bold text-slate-900",
											children: "Players"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] text-slate-500",
											children: "Profiles & stats"
										})] })]
									})
								]
							})]
						})]
					}) : loading && !results ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "py-10 text-center text-xs text-slate-500 flex flex-col items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-5 h-5 text-[#EA580C] animate-spin" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Searching tournaments, teams, and players..." })]
					}) : results && totalEntityMatches === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "py-8 text-center space-y-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-sm font-semibold text-slate-800",
								children: [
									"No tournaments, teams, or players found for “",
									debouncedQuery || query,
									"”"
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500",
								children: "Try another keyword or check full search for live matches and venues."
							}),
							extraMatchesCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: handleOpenFullSearch,
								className: "mt-2 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
									"See ",
									extraMatchesCount,
									" match/venue results"
								] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "w-3.5 h-3.5" })]
							})
						]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-4",
						children: [
							visibleUsers.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
								className: "space-y-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
									className: "px-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserCheck, { className: "w-3.5 h-3.5 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "People (@username)" })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "space-y-1",
									children: visibleUsers.map((u) => {
										const idx = indexByKey.get(`u-${u.id}`);
										const isActive = idx === activeIndex;
										const to = u.username ? `/u/${encodeURIComponent(u.username)}` : `/users/${u.id}`;
										const isMutual = Boolean(u.isMutual || u.isFollowedByMe && u.followsMe);
										const isFollowed = Boolean(u.isFollowedByMe || u.followStatus === "ACCEPTED");
										const isRequested = !isFollowed && u.followStatus === "PENDING";
										const badgeLabel = isMutual ? "Mutual" : isFollowed ? "Followed" : isRequested ? "Requested" : u.followsMe ? "Follows you" : null;
										const badgeCls = isMutual ? "bg-emerald-50 text-emerald-700 border-emerald-200" : isFollowed ? "bg-slate-100 text-slate-700 border-slate-200" : isRequested ? "bg-amber-50 text-amber-700 border-amber-200" : "bg-sky-50 text-sky-700 border-sky-200";
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onMouseEnter: () => {
												if (typeof idx === "number") setActiveIndex(idx);
											},
											onClick: () => handleNavigateTo(to),
											className: `w-full text-left px-3 py-2.5 rounded-xl flex items-center justify-between gap-3 transition-colors ${isActive ? "bg-orange-50 border border-orange-200" : "hover:bg-slate-50 border border-transparent"}`,
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-3 min-w-0",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
													name: u.name,
													logoUrl: u.avatarUrl,
													size: "sm"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "min-w-0",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
														className: "text-sm font-semibold text-slate-900 truncate",
														children: [
															u.name,
															" ",
															u.username && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																className: "text-xs font-mono text-slate-500",
																children: ["@", u.username]
															})
														]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-xs text-slate-500 truncate",
														children: [u.favoriteSport, u.city].filter(Boolean).join(" · ") || "MaidanLive Member"
													})]
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-2 shrink-0",
												children: [badgeLabel && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: `px-2 py-0.5 rounded-md border text-[11px] font-semibold ${badgeCls}`,
													children: badgeLabel
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "w-4 h-4 text-slate-400" })]
											})]
										}, u.id);
									})
								})]
							}),
							visibleTournaments.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
								className: "space-y-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
									className: "px-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-3.5 h-3.5 text-[#EA580C]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Tournaments" })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "space-y-1",
									children: visibleTournaments.map((t) => {
										const idx = indexByKey.get(`t-${t.id}`);
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onMouseEnter: () => {
												if (typeof idx === "number") setActiveIndex(idx);
											},
											onClick: () => handleNavigateTo(`/tournaments/${t.id}`),
											className: `w-full text-left px-3 py-2.5 rounded-xl flex items-center justify-between gap-3 transition-colors ${idx === activeIndex ? "bg-orange-50 border border-orange-200" : "hover:bg-slate-50 border border-transparent"}`,
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-3 min-w-0",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "w-9 h-9 rounded-lg bg-orange-100 text-[#EA580C] flex items-center justify-center shrink-0",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trophy, { className: "w-4 h-4" })
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "min-w-0",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-sm font-semibold text-slate-900 truncate",
														children: t.name
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
														className: "text-xs text-slate-500 truncate flex items-center gap-1.5",
														children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "font-semibold text-[#EA580C]",
																children: t.sportType
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																"aria-hidden": "true",
																children: "·"
															}),
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t.status }),
															t.location && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																"aria-hidden": "true",
																children: "·"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
																className: "inline-flex items-center gap-0.5 truncate",
																children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "w-3 h-3 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																	className: "truncate",
																	children: t.location
																})]
															})] })
														]
													})]
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "w-4 h-4 text-slate-400 shrink-0" })]
										}, t.id);
									})
								})]
							}),
							visibleTeams.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
								className: "space-y-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
									className: "px-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "w-3.5 h-3.5 text-emerald-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Teams" })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "space-y-1",
									children: visibleTeams.map((tm) => {
										const idx = indexByKey.get(`tm-${tm.id}`);
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onMouseEnter: () => {
												if (typeof idx === "number") setActiveIndex(idx);
											},
											onClick: () => handleNavigateTo(`/teams/${tm.id}`),
											className: `w-full text-left px-3 py-2.5 rounded-xl flex items-center justify-between gap-3 transition-colors ${idx === activeIndex ? "bg-emerald-50 border border-emerald-200" : "hover:bg-slate-50 border border-transparent"}`,
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-3 min-w-0",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
													name: tm.name,
													logoUrl: tm.logoUrl,
													size: "sm"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "min-w-0",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
														className: "text-sm font-semibold text-slate-900 truncate",
														children: [tm.name, tm.shortName ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
															className: "ml-1.5 text-[11px] font-mono text-slate-400",
															children: [
																"(",
																tm.shortName,
																")"
															]
														}) : null]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-xs text-slate-500 truncate",
														children: [
															tm.sportType,
															tm.city,
															tm.captainName ? `Capt: ${tm.captainName}` : ""
														].filter(Boolean).join(" · ")
													})]
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "w-4 h-4 text-slate-400 shrink-0" })]
										}, tm.id);
									})
								})]
							}),
							visiblePlayers.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
								className: "space-y-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
									className: "px-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserCheck, { className: "w-3.5 h-3.5 text-sky-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Players" })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "space-y-1",
									children: visiblePlayers.map((p) => {
										const idx = indexByKey.get(`p-${p.id}`);
										const isActive = idx === activeIndex;
										const teamObj = p.teamId && typeof p.teamId === "object" ? p.teamId : null;
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onMouseEnter: () => {
												if (typeof idx === "number") setActiveIndex(idx);
											},
											onClick: () => handleNavigateTo(`/players/${p.id}`),
											className: `w-full text-left px-3 py-2.5 rounded-xl flex items-center justify-between gap-3 transition-colors ${isActive ? "bg-sky-50 border border-sky-200" : "hover:bg-slate-50 border border-transparent"}`,
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-3 min-w-0",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
													name: p.name,
													logoUrl: p.avatarUrl,
													size: "sm"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "min-w-0",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-sm font-semibold text-slate-900 truncate",
														children: p.name
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-xs text-slate-500 truncate",
														children: [
															p.sportType,
															p.role || p.position,
															teamObj?.name
														].filter(Boolean).join(" · ")
													})]
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "w-4 h-4 text-slate-400 shrink-0" })]
										}, p.id);
									})
								})]
							}),
							visibleAcademies.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
								className: "space-y-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
									className: "px-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Building2, { className: "w-3.5 h-3.5 text-sky-600" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Academies" })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "space-y-1",
									children: visibleAcademies.map((ac) => {
										const idx = indexByKey.get(`ac-${ac.id}`);
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onMouseEnter: () => {
												if (typeof idx === "number") setActiveIndex(idx);
											},
											onClick: () => handleNavigateTo(`/academies/${ac.id}`),
											className: `w-full text-left px-3 py-2.5 rounded-xl flex items-center justify-between gap-3 transition-colors ${idx === activeIndex ? "bg-sky-50 border border-sky-200" : "hover:bg-slate-50 border border-transparent"}`,
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-3 min-w-0",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TeamAvatar, {
													name: ac.name,
													logoUrl: ac.logoUrl,
													size: "sm"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "min-w-0",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-sm font-semibold text-slate-900 truncate",
														children: ac.name
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-xs text-slate-500 truncate",
														children: [
															ac.city,
															ac.state,
															ac.admissionOpen ? "Admissions Open" : ""
														].filter(Boolean).join(" · ")
													})]
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "w-4 h-4 text-slate-400 shrink-0" })]
										}, ac.id);
									})
								})]
							})
						]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "px-3 sm:px-4 py-2.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-2 text-[11px] text-slate-500",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "hidden sm:flex items-center gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("kbd", {
								className: "px-1.5 py-0.5 rounded bg-white border border-slate-200 font-mono text-[10px]",
								children: "↑↓"
							}),
							" ",
							"Navigate"
						] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("kbd", {
								className: "px-1.5 py-0.5 rounded bg-white border border-slate-200 font-mono text-[10px]",
								children: "↵"
							}),
							" ",
							"Open"
						] })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: handleOpenFullSearch,
						className: "ml-auto inline-flex items-center gap-1 font-semibold text-[#EA580C] hover:underline",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: hasQuery ? `Open full search results for "${query.trim()}"` : "Open advanced search page" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "w-3.5 h-3.5" })]
					})]
				})
			]
		})
	});
}
export { GlobalSearchModal };
