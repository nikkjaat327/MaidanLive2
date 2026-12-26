import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
import { $i as require_react, a as X, hr as Flame, st as ShieldAlert, ti as CirclePause } from "./icons-vendor-BrH_wgPl.js";
// src/utils/kabaddiScoring.ts
function createDefaultKabaddiRules() {
	return {
		playersPerSide: 7,
		touchPointValue: 1,
		unsuccessfulRaidDefenderPoints: 1,
		bonusPointValue: 1,
		superRaidMinTotalPoints: 3,
		superTackleMaxDefenders: 3,
		superTacklePoints: 2,
		superTackleRevivalCount: 1,
		allOutBonusPoints: 2,
		doOrDieConsecutiveEmptyThreshold: 2,
		doOrDieBannerDurationSec: 10,
		allOutBannerDurationSec: 6,
		halvesCount: 2,
		halfDurationMinutes: 20,
		breakDurationMinutes: 5,
		extraTimeHalves: 2,
		extraTimeHalfMinutes: 5,
		raidTimerEnabled: true,
		raidTimerSeconds: 30,
		timeoutDurationSeconds: 30,
		maxTimeoutsPerTeam: 2,
		tieResolutionMode: "EXTRA_TIME"
	};
}
function createDefaultKabaddiScorerSettings() {
	return {
		buttons: {
			touchPoint: true,
			emptyRaid: true,
			unsuccessfulRaid: true,
			bonusPoint: true,
			multiPointsRaid: true,
			superTackle: true,
			doOrDieRaid: true,
			extraPoints: true
		},
		panels: {
			matchControls: true,
			eventHistory: true,
			raidHistory: true,
			playerStats: true,
			playerRoster: true,
			timeoutControls: true,
			cardsDiscipline: true
		},
		defaultScoringMode: "quick",
		confirmDestructiveActions: true
	};
}
function createDefaultKabaddiViewerSettings() {
	return {
		showTeamNames: true,
		showTeamLogos: true,
		showScores: true,
		showMatchTimer: true,
		showHalf: true,
		showRaidTimer: true,
		showPlayersOnCourtDots: true,
		showPlayerNames: true,
		showJerseyNumbers: true,
		showDoOrDieBanner: true,
		showAllOutAnimation: true,
		showSuperTackleBadge: true,
		showSuperRaidBadge: true,
		showBonusBadge: true,
		showTimeoutBanner: true,
		showRaidHistory: true,
		showPlayerStats: true,
		showSponsorLogos: true,
		showTournamentLogo: true,
		showMatchEvents: true,
		enableAnimations: true
	};
}
function createEmptyPlayerStats() {
	return {
		raidPoints: 0,
		tacklePoints: 0,
		bonusPoints: 0,
		totalPoints: 0,
		raidsAttempted: 0,
		successfulRaids: 0,
		emptyRaids: 0,
		raidersTackled: 0,
		superRaids: 0,
		superTackles: 0,
		outCount: 0,
		revivals: 0,
		substitutions: 0
	};
}
function createDefaultRosterSlots(team, count) {
	return Array.from({ length: count }, (_, idx) => ({
		playerId: `slot_${team.toLowerCase()}_${idx + 1}`,
		name: `Player ${idx + 1}`,
		jerseyNumber: idx + 1,
		role: idx === 0 ? "Raider" : "All-Rounder",
		team,
		status: "ON_COURT",
		cards: {
			green: 0,
			yellow: 0,
			red: 0,
			custom: []
		},
		stats: createEmptyPlayerStats()
	}));
}
function defaultBreakdown() {
	return {
		raidPoints: 0,
		tacklePoints: 0,
		allOutPoints: 0,
		bonusPoints: 0,
		superTackles: 0,
		superRaids: 0,
		technicalPoints: 0,
		penaltyPoints: 0,
		emptyRaids: 0,
		doOrDieRaids: 0,
		playersOut: 0,
		allOutsInflicted: 0
	};
}
function createDefaultClock(rules) {
	const durationMs = Math.max(1, rules.halfDurationMinutes) * 60 * 1e3;
	const raidMs = Math.max(5, rules.raidTimerSeconds) * 1e3;
	const timeoutMs = Math.max(5, rules.timeoutDurationSeconds) * 1e3;
	return {
		status: "NOT_STARTED",
		halfNumber: 1,
		halfLabel: "1st Half",
		durationMs,
		remainingMs: durationMs,
		lastStartedAtIso: null,
		raidTimerEnabled: rules.raidTimerEnabled,
		raidDurationMs: raidMs,
		raidRemainingMs: raidMs,
		raidRunning: false,
		raidStartedAtIso: null,
		timeoutActive: false,
		timeoutTeam: "",
		timeoutDurationMs: timeoutMs,
		timeoutRemainingMs: timeoutMs,
		timeoutStartedAtIso: null,
		timeoutCountA: 0,
		timeoutCountB: 0,
		sideSwapped: false,
		suspendedReason: "",
		matchStartedAtIso: null,
		matchEndedAtIso: null
	};
}
function createInitialKabaddiDetails(rulesOverride) {
	const rules = {
		...createDefaultKabaddiRules(),
		...rulesOverride || {}
	};
	return {
		teamA: defaultBreakdown(),
		teamB: defaultBreakdown(),
		half: "1st Half",
		timerMinutes: rules.halfDurationMinutes,
		timerSeconds: 0,
		superRaidNote: "",
		isTieBreaker: false,
		tieBreakerScoreA: 0,
		tieBreakerScoreB: 0,
		raidTimeline: [],
		rules,
		scorerSettings: createDefaultKabaddiScorerSettings(),
		viewerDisplaySettings: createDefaultKabaddiViewerSettings(),
		activeRaidingTeam: "A",
		consecutiveEmptyRaidsA: 0,
		consecutiveEmptyRaidsB: 0,
		pendingDoOrDieA: false,
		pendingDoOrDieB: false,
		playersOnCourtA: rules.playersPerSide,
		playersOnCourtB: rules.playersPerSide,
		courtPlayersA: createDefaultRosterSlots("A", rules.playersPerSide),
		courtPlayersB: createDefaultRosterSlots("B", rules.playersPerSide),
		revivalQueueA: [],
		revivalQueueB: [],
		clock: createDefaultClock(rules),
		doOrDie: {
			active: false,
			team: "",
			triggeredAtIso: null,
			expiresAtIso: null,
			eventId: "",
			triggerType: "AUTO"
		},
		lastAllOut: null,
		raidNumber: 0,
		matchCompleted: false,
		tieBreakStage: "NONE",
		goldenRaidWinner: "",
		forfeitTeam: "",
		forfeitReason: "",
		tossWinner: "",
		tossDecision: ""
	};
}
function makeEventUuid() {
	return `kbe_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}
function normalizeKabaddiDetails(raw) {
	const input = raw || {};
	const defaults = createInitialKabaddiDetails(input.rules);
	const rules = {
		...defaults.rules,
		...input.rules || {}
	};
	const scorerSettings = {
		...defaults.scorerSettings,
		...input.scorerSettings || {},
		buttons: {
			...defaults.scorerSettings.buttons,
			...input.scorerSettings?.buttons || {}
		},
		panels: {
			...defaults.scorerSettings.panels,
			...input.scorerSettings?.panels || {}
		}
	};
	const viewerDisplaySettings = {
		...defaults.viewerDisplaySettings,
		...input.viewerDisplaySettings || {}
	};
	const courtPlayersA = Array.isArray(input.courtPlayersA) && input.courtPlayersA.length > 0 ? input.courtPlayersA.map((p) => ({
		...p,
		cards: {
			green: p.cards?.green ?? 0,
			yellow: p.cards?.yellow ?? 0,
			red: p.cards?.red ?? 0,
			custom: Array.isArray(p.cards?.custom) ? [...p.cards.custom] : []
		},
		stats: {
			...createEmptyPlayerStats(),
			...p.stats || {}
		}
	})) : defaults.courtPlayersA;
	const courtPlayersB = Array.isArray(input.courtPlayersB) && input.courtPlayersB.length > 0 ? input.courtPlayersB.map((p) => ({
		...p,
		cards: {
			green: p.cards?.green ?? 0,
			yellow: p.cards?.yellow ?? 0,
			red: p.cards?.red ?? 0,
			custom: Array.isArray(p.cards?.custom) ? [...p.cards.custom] : []
		},
		stats: {
			...createEmptyPlayerStats(),
			...p.stats || {}
		}
	})) : defaults.courtPlayersB;
	const activeCountA = courtPlayersA.filter((p) => p.status === "ON_COURT").length;
	const activeCountB = courtPlayersB.filter((p) => p.status === "ON_COURT").length;
	const teamA = {
		...defaults.teamA,
		...input.teamA || {}
	};
	const teamB = {
		...defaults.teamB,
		...input.teamB || {}
	};
	const clock = {
		...defaults.clock,
		...input.clock || {}
	};
	return {
		...defaults,
		...input,
		rules,
		scorerSettings,
		viewerDisplaySettings,
		teamA,
		teamB,
		courtPlayersA,
		courtPlayersB,
		playersOnCourtA: typeof input.playersOnCourtA === "number" && input.courtPlayersA?.length ? activeCountA : Math.max(0, rules.playersPerSide - (teamA.playersOut || 0)),
		playersOnCourtB: typeof input.playersOnCourtB === "number" && input.courtPlayersB?.length ? activeCountB : Math.max(0, rules.playersPerSide - (teamB.playersOut || 0)),
		revivalQueueA: Array.isArray(input.revivalQueueA) ? [...input.revivalQueueA] : [],
		revivalQueueB: Array.isArray(input.revivalQueueB) ? [...input.revivalQueueB] : [],
		raidTimeline: Array.isArray(input.raidTimeline) ? [...input.raidTimeline] : [],
		clock,
		pendingDoOrDieA: Boolean(input.pendingDoOrDieA),
		pendingDoOrDieB: Boolean(input.pendingDoOrDieB),
		doOrDie: {
			...defaults.doOrDie,
			...input.doOrDie || {}
		},
		lastAllOut: input.lastAllOut || null,
		tossWinner: input.tossWinner === "A" || input.tossWinner === "B" ? input.tossWinner : "",
		tossDecision: input.tossDecision === "RAID" || input.tossDecision === "COURT" ? input.tossDecision : ""
	};
}
function hasKabaddiScoringStarted(rawDetails, teamAScore = 0, teamBScore = 0) {
	if ((teamAScore || 0) > 0 || (teamBScore || 0) > 0) return true;
	if (!rawDetails) return false;
	const d = normalizeKabaddiDetails(rawDetails);
	return Boolean(d.raidNumber > 0 || d.raidTimeline.length > 0 || d.clock.status !== "NOT_STARTED" || Boolean(d.clock.matchStartedAtIso) || d.matchCompleted || d.teamA.raidPoints > 0 || d.teamA.tacklePoints > 0 || d.teamB.raidPoints > 0 || d.teamB.tacklePoints > 0);
}
function computeEffectiveKabaddiClock(rawDetails, nowMs = Date.now()) {
	const d = normalizeKabaddiDetails(rawDetails);
	const c = d.clock;
	let remainingMs = Math.max(0, c.remainingMs);
	if ((c.status === "RUNNING" || c.status === "EXTRA_TIME" || c.status === "BREAK") && c.lastStartedAtIso) {
		const startedMs = new Date(c.lastStartedAtIso).getTime();
		if (Number.isFinite(startedMs)) remainingMs = Math.max(0, c.remainingMs - Math.max(0, nowMs - startedMs));
	}
	const totalSec = Math.ceil(remainingMs / 1e3);
	const timerMinutes = Math.floor(totalSec / 60);
	const timerSeconds = totalSec % 60;
	const formattedClock = `${String(timerMinutes).padStart(2, "0")}:${String(timerSeconds).padStart(2, "0")}`;
	let raidRemainingMs = Math.max(0, c.raidRemainingMs);
	if (c.raidTimerEnabled && c.raidRunning && c.raidStartedAtIso) {
		const raidStartMs = new Date(c.raidStartedAtIso).getTime();
		if (Number.isFinite(raidStartMs)) raidRemainingMs = Math.max(0, c.raidRemainingMs - Math.max(0, nowMs - raidStartMs));
	}
	let timeoutRemainingMs = Math.max(0, c.timeoutRemainingMs);
	if (c.timeoutActive && c.timeoutStartedAtIso) {
		const tStartMs = new Date(c.timeoutStartedAtIso).getTime();
		if (Number.isFinite(tStartMs)) timeoutRemainingMs = Math.max(0, c.timeoutRemainingMs - Math.max(0, nowMs - tStartMs));
	}
	let doOrDieVisible = false;
	let doOrDieRemainingSec = 0;
	if (d.doOrDie.active) {
		const dodDurationMs = Math.max(2, d.rules.doOrDieBannerDurationSec || 10) * 1e3;
		if (d.doOrDie.triggeredAtIso) {
			const startMs = new Date(d.doOrDie.triggeredAtIso).getTime();
			if (Number.isFinite(startMs)) {
				const left = startMs + dodDurationMs - nowMs;
				if (left > 0) {
					doOrDieVisible = true;
					doOrDieRemainingSec = Math.ceil(left / 1e3);
				}
			} else doOrDieVisible = true;
		} else if (d.doOrDie.expiresAtIso) {
			const expMs = new Date(d.doOrDie.expiresAtIso).getTime();
			if (Number.isFinite(expMs)) {
				const left = expMs - nowMs;
				if (left > 0) {
					doOrDieVisible = true;
					doOrDieRemainingSec = Math.ceil(left / 1e3);
				}
			} else doOrDieVisible = true;
		} else doOrDieVisible = true;
	}
	return {
		remainingMs,
		timerMinutes,
		timerSeconds,
		formattedClock,
		raidRemainingMs,
		raidRemainingSec: Math.ceil(raidRemainingMs / 1e3),
		timeoutRemainingMs,
		timeoutRemainingSec: Math.ceil(timeoutRemainingMs / 1e3),
		doOrDieVisible,
		doOrDieRemainingSec
	};
}
function addPlayerStatDelta(deltas, players, playerId, statChanges) {
	if (!playerId) return;
	const target = players.find((p) => p.playerId === playerId);
	if (target) {
		for (const [k, v] of Object.entries(statChanges)) if (typeof v === "number" && v !== 0) target.stats[k] = Math.max(0, (target.stats[k] || 0) + v);
	}
	if (!playerId.startsWith("slot_")) {
		deltas[playerId] = deltas[playerId] || {};
		for (const [k, v] of Object.entries(statChanges)) if (typeof v === "number" && v !== 0) deltas[playerId][k] = (deltas[playerId][k] || 0) + v;
	}
}
function recountCourtPlayers(details) {
	details.playersOnCourtA = details.courtPlayersA.filter((p) => p.status === "ON_COURT").length;
	details.playersOnCourtB = details.courtPlayersB.filter((p) => p.status === "ON_COURT").length;
	details.teamA.playersOut = details.courtPlayersA.filter((p) => p.status === "OUT").length;
	details.teamB.playersOut = details.courtPlayersB.filter((p) => p.status === "OUT").length;
}
function markDefendersOut(details, targetTeam, count, explicitIds = [], statDeltas) {
	const list = targetTeam === "A" ? details.courtPlayersA : details.courtPlayersB;
	const queue = targetTeam === "A" ? details.revivalQueueA : details.revivalQueueB;
	const markedNames = [];
	for (const id of explicitIds) {
		if (markedNames.length >= count) break;
		const p = list.find((item) => item.playerId === id && item.status === "ON_COURT");
		if (p) {
			p.status = "OUT";
			if (!queue.includes(p.playerId)) queue.push(p.playerId);
			addPlayerStatDelta(statDeltas, list, p.playerId, { outCount: 1 });
			markedNames.push(p.name);
		}
	}
	while (markedNames.length < count) {
		const candidate = list.find((item) => item.status === "ON_COURT");
		if (!candidate) break;
		candidate.status = "OUT";
		if (!queue.includes(candidate.playerId)) queue.push(candidate.playerId);
		addPlayerStatDelta(statDeltas, list, candidate.playerId, { outCount: 1 });
		markedNames.push(candidate.name);
	}
	recountCourtPlayers(details);
	return markedNames;
}
function processRevivals(details, beneficiaryTeam, count, statDeltas) {
	if (count <= 0) return [];
	const list = beneficiaryTeam === "A" ? details.courtPlayersA : details.courtPlayersB;
	const queue = beneficiaryTeam === "A" ? details.revivalQueueA : details.revivalQueueB;
	const revivedNames = [];
	const maxCourt = Math.max(1, details.rules.playersPerSide);
	let remaining = count;
	while (remaining > 0) {
		if (list.filter((p) => p.status === "ON_COURT").length >= maxCourt) break;
		let playerToRevive;
		while (queue.length > 0 && !playerToRevive) {
			const nextId = queue.shift();
			const found = list.find((p) => p.playerId === nextId && p.status === "OUT");
			if (found) playerToRevive = found;
		}
		if (!playerToRevive) playerToRevive = list.find((p) => p.status === "OUT");
		if (!playerToRevive) break;
		playerToRevive.status = "ON_COURT";
		addPlayerStatDelta(statDeltas, list, playerToRevive.playerId, { revivals: 1 });
		revivedNames.push(playerToRevive.name);
		remaining -= 1;
	}
	recountCourtPlayers(details);
	return revivedNames;
}
function checkAndProcessAllOut(details, attackingTeam, affectedTeam, nowIso) {
	const affectedList = affectedTeam === "A" ? details.courtPlayersA : details.courtPlayersB;
	if (affectedList.filter((p) => p.status === "ON_COURT").length > 0) return null;
	if (!affectedList.some((p) => p.status === "OUT")) return null;
	const aoPts = Math.max(1, details.rules.allOutBonusPoints || 2);
	const attackerBreakdown = attackingTeam === "A" ? details.teamA : details.teamB;
	attackerBreakdown.allOutPoints = (attackerBreakdown.allOutPoints || 0) + aoPts;
	attackerBreakdown.allOutsInflicted = (attackerBreakdown.allOutsInflicted || 0) + 1;
	let restored = 0;
	for (const p of affectedList) if (p.status === "OUT" && restored < details.rules.playersPerSide) {
		p.status = "ON_COURT";
		restored += 1;
	}
	if (affectedTeam === "A") details.revivalQueueA = [];
	else details.revivalQueueB = [];
	if (affectedTeam === "A") {
		details.consecutiveEmptyRaidsA = 0;
		details.pendingDoOrDieA = false;
	} else {
		details.consecutiveEmptyRaidsB = 0;
		details.pendingDoOrDieB = false;
	}
	recountCourtPlayers(details);
	const banner = {
		eventId: makeEventUuid(),
		awardingTeam: attackingTeam,
		affectedTeam,
		pointsAwarded: aoPts,
		triggeredAtIso: nowIso
	};
	details.lastAllOut = banner;
	return banner;
}
function applyKabaddiEngineAction(rawDetails, currentTeamAScore, currentTeamBScore, action, nowMs = Date.now()) {
	const next = normalizeKabaddiDetails(rawDetails);
	const nowIso = new Date(nowMs).toISOString();
	const effClock = computeEffectiveKabaddiClock(next, nowMs);
	let teamAScore = Math.max(0, currentTeamAScore || 0);
	let teamBScore = Math.max(0, currentTeamBScore || 0);
	const statDeltas = {};
	const addTeamPoints = (side, pts) => {
		if (side === "A") teamAScore = Math.max(0, teamAScore + pts);
		else teamBScore = Math.max(0, teamBScore + pts);
	};
	let label = "Kabaddi event recorded";
	let pointsAwarded = 0;
	let awardingTeam = "";
	let eventCategory = "KABADDI";
	let eventType = action.type;
	let triggeredDoOrDie = null;
	let triggeredAllOut = null;
	const resetRaidClockAfterRaid = () => {
		if (next.clock.raidTimerEnabled) {
			const raidMs = Math.max(5, next.rules.raidTimerSeconds) * 1e3;
			next.clock.raidDurationMs = raidMs;
			next.clock.raidRemainingMs = raidMs;
			const matchRunning = next.clock.status === "RUNNING" || next.clock.status === "EXTRA_TIME";
			next.clock.raidRunning = matchRunning;
			next.clock.raidStartedAtIso = matchRunning ? nowIso : null;
		}
	};
	const clearActiveDoOrDie = (onlyIfTeam) => {
		if (!next.doOrDie.active) return;
		if (onlyIfTeam && next.doOrDie.team !== onlyIfTeam) return;
		next.doOrDie = {
			active: false,
			team: "",
			triggeredAtIso: null,
			expiresAtIso: null,
			eventId: "",
			triggerType: "AUTO"
		};
	};
	const clearEmptyStreak = (side) => {
		if (side === "A") next.consecutiveEmptyRaidsA = 0;
		else next.consecutiveEmptyRaidsB = 0;
	};
	const clearPendingDoOrDie = (side) => {
		if (side === "A") next.pendingDoOrDieA = false;
		else next.pendingDoOrDieB = false;
	};
	const activateDoOrDieIfPending = (incomingTeam) => {
		if (!(incomingTeam === "A" ? next.pendingDoOrDieA : next.pendingDoOrDieB)) return;
		clearPendingDoOrDie(incomingTeam);
		const expIso = new Date(nowMs + Math.max(2, next.rules.doOrDieBannerDurationSec || 10) * 1e3).toISOString();
		next.doOrDie = {
			active: true,
			team: incomingTeam,
			triggeredAtIso: nowIso,
			expiresAtIso: expIso,
			eventId: makeEventUuid(),
			triggerType: "AUTO"
		};
		const incBreakdown = incomingTeam === "A" ? next.teamA : next.teamB;
		incBreakdown.doOrDieRaids += 1;
		triggeredDoOrDie = next.doOrDie;
	};
	switch (action.type) {
		case "TOUCH_POINT": {
			const team = action.team;
			const opp = team === "A" ? "B" : "A";
			const pts = Math.max(1, next.rules.touchPointValue || 1);
			const teamBreakdown = team === "A" ? next.teamA : next.teamB;
			const teamPlayers = team === "A" ? next.courtPlayersA : next.courtPlayersB;
			const wasDoOrDie = next.doOrDie.active && next.doOrDie.team === team;
			teamBreakdown.raidPoints += pts;
			addTeamPoints(team, pts);
			pointsAwarded = pts;
			awardingTeam = team;
			eventCategory = "RAID";
			eventType = "TOUCH_POINT";
			const outNames = markDefendersOut(next, opp, 1, action.defenderId ? [action.defenderId] : [], statDeltas);
			const revivedNames = processRevivals(next, team, 1, statDeltas);
			if (action.raiderId) addPlayerStatDelta(statDeltas, teamPlayers, action.raiderId, {
				raidPoints: pts,
				totalPoints: pts,
				raidsAttempted: 1,
				successfulRaids: 1
			});
			clearActiveDoOrDie(team);
			clearPendingDoOrDie(team);
			clearEmptyStreak(team);
			triggeredAllOut = checkAndProcessAllOut(next, team, opp, nowIso);
			if (triggeredAllOut) {
				addTeamPoints(team, triggeredAllOut.pointsAwarded);
				pointsAwarded += triggeredAllOut.pointsAwarded;
			}
			next.raidNumber += 1;
			next.activeRaidingTeam = opp;
			activateDoOrDieIfPending(opp);
			resetRaidClockAfterRaid();
			label = `Team ${team} Touch Point (+${pts})${action.raiderName ? ` · ${action.raiderName}` : ""}${triggeredAllOut ? ` + ALL-OUT (+${triggeredAllOut.pointsAwarded})` : ""}`;
			next.raidTimeline = [{
				id: makeEventUuid(),
				raidNumber: next.raidNumber,
				team,
				category: "RAID",
				eventType: "TOUCH_POINT",
				points: pointsAwarded,
				touchPoints: pts,
				allOutPoints: triggeredAllOut?.pointsAwarded || 0,
				playerId: action.raiderId,
				playerName: action.raiderName || "",
				defenderNames: outNames,
				revivedNames,
				description: label,
				half: next.clock.halfLabel || next.half,
				clockText: action.clockText || effClock.formattedClock,
				scoreSnapshot: `${teamAScore}-${teamBScore}`,
				isDoOrDie: wasDoOrDie,
				isAllOut: Boolean(triggeredAllOut),
				timestamp: nowIso
			}, ...next.raidTimeline.slice(0, 79)];
			break;
		}
		case "EMPTY_RAID": {
			const team = action.team;
			const opp = team === "A" ? "B" : "A";
			const teamBreakdown = team === "A" ? next.teamA : next.teamB;
			const teamPlayers = team === "A" ? next.courtPlayersA : next.courtPlayersB;
			const wasDoOrDieForTeam = next.doOrDie.active && next.doOrDie.team === team;
			teamBreakdown.emptyRaids += 1;
			eventCategory = "RAID";
			eventType = "EMPTY_RAID";
			pointsAwarded = 0;
			if (action.raiderId) addPlayerStatDelta(statDeltas, teamPlayers, action.raiderId, {
				raidsAttempted: 1,
				emptyRaids: 1
			});
			let newStreak = 0;
			let queuedDoOrDieNextRaid = false;
			if (wasDoOrDieForTeam) {
				clearActiveDoOrDie(team);
				clearPendingDoOrDie(team);
				clearEmptyStreak(team);
			} else {
				newStreak = (team === "A" ? next.consecutiveEmptyRaidsA : next.consecutiveEmptyRaidsB) + 1;
				if (team === "A") next.consecutiveEmptyRaidsA = newStreak;
				else next.consecutiveEmptyRaidsB = newStreak;
				const threshold = Math.max(1, next.rules.doOrDieConsecutiveEmptyThreshold || 2);
				if (newStreak >= threshold) {
					if (team === "A") next.pendingDoOrDieA = true;
					else next.pendingDoOrDieB = true;
					queuedDoOrDieNextRaid = true;
				}
			}
			next.raidNumber += 1;
			next.activeRaidingTeam = opp;
			activateDoOrDieIfPending(opp);
			resetRaidClockAfterRaid();
			label = wasDoOrDieForTeam ? `Team ${team} Do-or-Die Empty Raid${action.raiderName ? ` · ${action.raiderName}` : ""}` : `Team ${team} Empty Raid (${newStreak} consecutive)${action.raiderName ? ` · ${action.raiderName}` : ""}${queuedDoOrDieNextRaid ? " — NEXT RAID DO-OR-DIE!" : ""}`;
			next.raidTimeline = [{
				id: makeEventUuid(),
				raidNumber: next.raidNumber,
				team,
				category: "RAID",
				eventType: "EMPTY_RAID",
				points: 0,
				playerId: action.raiderId,
				playerName: action.raiderName || "",
				description: label,
				half: next.clock.halfLabel || next.half,
				clockText: action.clockText || effClock.formattedClock,
				scoreSnapshot: `${teamAScore}-${teamBScore}`,
				isDoOrDie: wasDoOrDieForTeam || queuedDoOrDieNextRaid,
				timestamp: nowIso
			}, ...next.raidTimeline.slice(0, 79)];
			break;
		}
		case "TACKLE_POINT":
		case "UNSUCCESSFUL_RAID": {
			const defendingTeam = action.type === "TACKLE_POINT" ? action.team : action.team === "A" ? "B" : "A";
			const raidingTeam = defendingTeam === "A" ? "B" : "A";
			const defBreakdown = defendingTeam === "A" ? next.teamA : next.teamB;
			const raidingPlayers = raidingTeam === "A" ? next.courtPlayersA : next.courtPlayersB;
			const defendingPlayers = defendingTeam === "A" ? next.courtPlayersA : next.courtPlayersB;
			const defPts = Math.max(1, next.rules.unsuccessfulRaidDefenderPoints || 1);
			const wasDoOrDie = next.doOrDie.active && next.doOrDie.team === raidingTeam;
			defBreakdown.tacklePoints += defPts;
			addTeamPoints(defendingTeam, defPts);
			pointsAwarded = defPts;
			awardingTeam = defendingTeam;
			eventCategory = "TACKLE";
			eventType = action.type === "TACKLE_POINT" ? "TACKLE_POINT" : "UNSUCCESSFUL_RAID";
			const outNames = markDefendersOut(next, raidingTeam, 1, action.raiderId ? [action.raiderId] : [], statDeltas);
			const revivedNames = processRevivals(next, defendingTeam, 1, statDeltas);
			if (action.raiderId) addPlayerStatDelta(statDeltas, raidingPlayers, action.raiderId, { raidsAttempted: 1 });
			if (action.defenderId) addPlayerStatDelta(statDeltas, defendingPlayers, action.defenderId, {
				tacklePoints: defPts,
				totalPoints: defPts,
				raidersTackled: 1
			});
			clearActiveDoOrDie(raidingTeam);
			clearPendingDoOrDie(raidingTeam);
			clearEmptyStreak(raidingTeam);
			triggeredAllOut = checkAndProcessAllOut(next, defendingTeam, raidingTeam, nowIso);
			if (triggeredAllOut) {
				addTeamPoints(defendingTeam, triggeredAllOut.pointsAwarded);
				pointsAwarded += triggeredAllOut.pointsAwarded;
			}
			next.raidNumber += 1;
			next.activeRaidingTeam = defendingTeam;
			activateDoOrDieIfPending(defendingTeam);
			resetRaidClockAfterRaid();
			label = `Team ${defendingTeam} Tackle Point (+${defPts})${action.defenderName ? ` · ${action.defenderName}` : ""}${action.raiderName ? ` (${action.raiderName} out)` : ""}${triggeredAllOut ? ` + ALL-OUT (+${triggeredAllOut.pointsAwarded})` : ""}`;
			next.raidTimeline = [{
				id: makeEventUuid(),
				raidNumber: next.raidNumber,
				team: defendingTeam,
				category: "TACKLE",
				eventType,
				points: pointsAwarded,
				tacklePoints: defPts,
				allOutPoints: triggeredAllOut?.pointsAwarded || 0,
				playerId: action.defenderId || action.raiderId,
				playerName: action.defenderName || action.raiderName || "",
				defenderNames: outNames,
				revivedNames,
				description: label,
				half: next.clock.halfLabel || next.half,
				clockText: action.clockText || effClock.formattedClock,
				scoreSnapshot: `${teamAScore}-${teamBScore}`,
				isDoOrDie: wasDoOrDie,
				isAllOut: Boolean(triggeredAllOut),
				timestamp: nowIso
			}, ...next.raidTimeline.slice(0, 79)];
			break;
		}
		case "BONUS_POINT": {
			const team = action.team;
			const opp = team === "A" ? "B" : "A";
			const bp = Math.max(1, next.rules.bonusPointValue || 1);
			const teamBreakdown = team === "A" ? next.teamA : next.teamB;
			const teamPlayers = team === "A" ? next.courtPlayersA : next.courtPlayersB;
			const wasDoOrDie = next.doOrDie.active && next.doOrDie.team === team;
			teamBreakdown.bonusPoints += bp;
			addTeamPoints(team, bp);
			pointsAwarded = bp;
			awardingTeam = team;
			eventCategory = "RAID";
			eventType = "BONUS_POINT";
			if (action.raiderId) addPlayerStatDelta(statDeltas, teamPlayers, action.raiderId, {
				bonusPoints: bp,
				totalPoints: bp,
				raidsAttempted: 1,
				successfulRaids: 1
			});
			clearActiveDoOrDie(team);
			clearPendingDoOrDie(team);
			clearEmptyStreak(team);
			next.raidNumber += 1;
			next.activeRaidingTeam = opp;
			activateDoOrDieIfPending(opp);
			resetRaidClockAfterRaid();
			label = `Team ${team} Bonus Point (+${bp})${action.raiderName ? ` · ${action.raiderName}` : ""}`;
			next.raidTimeline = [{
				id: makeEventUuid(),
				raidNumber: next.raidNumber,
				team,
				category: "RAID",
				eventType: "BONUS_POINT",
				points: bp,
				bonusPoints: bp,
				playerId: action.raiderId,
				playerName: action.raiderName || "",
				description: label,
				half: next.clock.halfLabel || next.half,
				clockText: action.clockText || effClock.formattedClock,
				scoreSnapshot: `${teamAScore}-${teamBScore}`,
				isDoOrDie: wasDoOrDie,
				timestamp: nowIso
			}, ...next.raidTimeline.slice(0, 79)];
			break;
		}
		case "MULTI_POINT_RAID": {
			const team = action.team;
			const opp = team === "A" ? "B" : "A";
			const touchCount = Math.max(1, Math.min(9, Math.trunc(action.touchPoints || 1)));
			const touchPts = touchCount * Math.max(1, next.rules.touchPointValue || 1);
			const bonusPts = action.includeBonus ? Math.max(1, next.rules.bonusPointValue || 1) : 0;
			const totalRaidPts = touchPts + bonusPts;
			const isSuperRaid = totalRaidPts >= Math.max(2, next.rules.superRaidMinTotalPoints || 3);
			const wasDoOrDie = next.doOrDie.active && next.doOrDie.team === team;
			const teamBreakdown = team === "A" ? next.teamA : next.teamB;
			const teamPlayers = team === "A" ? next.courtPlayersA : next.courtPlayersB;
			teamBreakdown.raidPoints += touchPts;
			if (bonusPts > 0) teamBreakdown.bonusPoints += bonusPts;
			if (isSuperRaid) {
				teamBreakdown.superRaids += 1;
				next.superRaidNote = `Team ${team} Super Raid (+${totalRaidPts})${action.raiderName ? ` · ${action.raiderName}` : ""}`;
			}
			addTeamPoints(team, totalRaidPts);
			pointsAwarded = totalRaidPts;
			awardingTeam = team;
			eventCategory = "RAID";
			eventType = isSuperRaid ? "SUPER_RAID" : "MULTI_POINT_RAID";
			const outNames = markDefendersOut(next, opp, touchCount, action.defenderIds || [], statDeltas);
			const revivedNames = processRevivals(next, team, touchCount, statDeltas);
			if (action.raiderId) addPlayerStatDelta(statDeltas, teamPlayers, action.raiderId, {
				raidPoints: touchPts,
				bonusPoints: bonusPts,
				totalPoints: totalRaidPts,
				raidsAttempted: 1,
				successfulRaids: 1,
				superRaids: isSuperRaid ? 1 : 0
			});
			clearActiveDoOrDie(team);
			clearPendingDoOrDie(team);
			clearEmptyStreak(team);
			triggeredAllOut = checkAndProcessAllOut(next, team, opp, nowIso);
			if (triggeredAllOut) {
				addTeamPoints(team, triggeredAllOut.pointsAwarded);
				pointsAwarded += triggeredAllOut.pointsAwarded;
			}
			next.raidNumber += 1;
			next.activeRaidingTeam = opp;
			activateDoOrDieIfPending(opp);
			resetRaidClockAfterRaid();
			label = `Team ${team} ${isSuperRaid ? "Super Raid" : "Multi-Point Raid"} (+${totalRaidPts}: ${touchPts}T${bonusPts ? `+${bonusPts}B` : ""})${action.raiderName ? ` · ${action.raiderName}` : ""}${triggeredAllOut ? ` + ALL-OUT (+${triggeredAllOut.pointsAwarded})` : ""}`;
			next.raidTimeline = [{
				id: makeEventUuid(),
				raidNumber: next.raidNumber,
				team,
				category: "RAID",
				eventType,
				points: pointsAwarded,
				touchPoints: touchPts,
				bonusPoints: bonusPts,
				allOutPoints: triggeredAllOut?.pointsAwarded || 0,
				playerId: action.raiderId,
				playerName: action.raiderName || "",
				defenderNames: action.defenderNames?.length ? action.defenderNames : outNames,
				revivedNames,
				description: label,
				half: next.clock.halfLabel || next.half,
				clockText: action.clockText || effClock.formattedClock,
				scoreSnapshot: `${teamAScore}-${teamBScore}`,
				isDoOrDie: wasDoOrDie,
				isSuperRaid,
				isAllOut: Boolean(triggeredAllOut),
				timestamp: nowIso
			}, ...next.raidTimeline.slice(0, 79)];
			break;
		}
		case "SUPER_TACKLE": {
			const defTeam = action.team;
			const raidTeam = defTeam === "A" ? "B" : "A";
			const activeDefenders = defTeam === "A" ? next.playersOnCourtA : next.playersOnCourtB;
			const maxEligible = Math.max(1, next.rules.superTackleMaxDefenders || 3);
			if (!action.allowBelowThresholdOverride && activeDefenders > maxEligible) throw new Error(`Super Tackle requires ${maxEligible} or fewer defenders on court for Team ${defTeam} (currently ${activeDefenders} active).`);
			const stPts = Math.max(1, next.rules.superTacklePoints || 2);
			const revivalsCount = Math.max(0, next.rules.superTackleRevivalCount ?? 1);
			const defBreakdown = defTeam === "A" ? next.teamA : next.teamB;
			const defPlayers = defTeam === "A" ? next.courtPlayersA : next.courtPlayersB;
			const raidPlayers = raidTeam === "A" ? next.courtPlayersA : next.courtPlayersB;
			const wasDoOrDie = next.doOrDie.active && next.doOrDie.team === raidTeam;
			defBreakdown.superTackles += 1;
			defBreakdown.tacklePoints += stPts;
			addTeamPoints(defTeam, stPts);
			pointsAwarded = stPts;
			awardingTeam = defTeam;
			eventCategory = "TACKLE";
			eventType = "SUPER_TACKLE";
			const outNames = markDefendersOut(next, raidTeam, 1, action.raiderId ? [action.raiderId] : [], statDeltas);
			const revivedNames = processRevivals(next, defTeam, revivalsCount, statDeltas);
			if (action.defenderId) addPlayerStatDelta(statDeltas, defPlayers, action.defenderId, {
				tacklePoints: stPts,
				totalPoints: stPts,
				raidersTackled: 1,
				superTackles: 1
			});
			if (action.raiderId) addPlayerStatDelta(statDeltas, raidPlayers, action.raiderId, { raidsAttempted: 1 });
			clearActiveDoOrDie(raidTeam);
			clearPendingDoOrDie(raidTeam);
			clearEmptyStreak(raidTeam);
			triggeredAllOut = checkAndProcessAllOut(next, defTeam, raidTeam, nowIso);
			if (triggeredAllOut) {
				addTeamPoints(defTeam, triggeredAllOut.pointsAwarded);
				pointsAwarded += triggeredAllOut.pointsAwarded;
			}
			next.raidNumber += 1;
			next.activeRaidingTeam = defTeam;
			activateDoOrDieIfPending(defTeam);
			resetRaidClockAfterRaid();
			label = `Team ${defTeam} Super Tackle (+${stPts})${action.defenderName ? ` · ${action.defenderName}` : ""}${triggeredAllOut ? ` + ALL-OUT (+${triggeredAllOut.pointsAwarded})` : ""}`;
			next.raidTimeline = [{
				id: makeEventUuid(),
				raidNumber: next.raidNumber,
				team: defTeam,
				category: "TACKLE",
				eventType: "SUPER_TACKLE",
				points: pointsAwarded,
				tacklePoints: stPts,
				allOutPoints: triggeredAllOut?.pointsAwarded || 0,
				playerId: action.defenderId || action.raiderId,
				playerName: action.defenderName || action.raiderName || "",
				defenderNames: outNames,
				revivedNames,
				description: label,
				half: next.clock.halfLabel || next.half,
				clockText: action.clockText || effClock.formattedClock,
				scoreSnapshot: `${teamAScore}-${teamBScore}`,
				isDoOrDie: wasDoOrDie,
				isSuperTackle: true,
				isAllOut: Boolean(triggeredAllOut),
				timestamp: nowIso
			}, ...next.raidTimeline.slice(0, 79)];
			break;
		}
		case "DO_OR_DIE_TRIGGER": {
			const team = action.team;
			if (next.doOrDie.active && next.doOrDie.team === team) throw new Error(`Do-or-Die Raid is already active for Team ${team}.`);
			clearPendingDoOrDie(team);
			next.doOrDie = {
				active: true,
				team,
				triggeredAtIso: nowIso,
				expiresAtIso: new Date(nowMs + Math.max(2, next.rules.doOrDieBannerDurationSec || 10) * 1e3).toISOString(),
				eventId: makeEventUuid(),
				triggerType: action.triggerType || "MANUAL"
			};
			next.activeRaidingTeam = team;
			const b = team === "A" ? next.teamA : next.teamB;
			b.doOrDieRaids += 1;
			triggeredDoOrDie = next.doOrDie;
			eventCategory = "RAID";
			eventType = "DO_OR_DIE_RAID";
			label = `Team ${team} DO-OR-DIE RAID Triggered`;
			break;
		}
		case "CLEAR_DO_OR_DIE":
			clearActiveDoOrDie();
			eventCategory = "META";
			eventType = "CLEAR_DO_OR_DIE";
			label = "Do-or-Die banner cleared";
			break;
		case "EXTRA_POINTS": {
			const team = action.team;
			const pts = Math.max(0, Math.min(25, Math.trunc(action.points || 0)));
			const b = team === "A" ? next.teamA : next.teamB;
			const reasonStr = String(action.reason || "Technical point").trim();
			const lowerReason = reasonStr.toLowerCase();
			if (lowerReason.includes("penalty")) {
				b.penaltyPoints += pts;
				eventType = "PENALTY_POINT";
			} else {
				b.technicalPoints += pts;
				eventType = "TECHNICAL_POINT";
			}
			addTeamPoints(team, pts);
			pointsAwarded = pts;
			awardingTeam = team;
			eventCategory = "OTHER";
			if (action.playerId && pts > 0) addPlayerStatDelta(statDeltas, team === "A" ? next.courtPlayersA : next.courtPlayersB, action.playerId, { totalPoints: pts });
			let outNames = [];
			if (action.markPlayerOut) {
				const outTargetSide = action.outTeam || (lowerReason.includes("raider") || lowerReason.includes("defender") ? team === "A" ? "B" : "A" : team === "A" ? "B" : "A");
				outNames = markDefendersOut(next, outTargetSide, 1, action.outPlayerId ? [action.outPlayerId] : [], statDeltas);
				triggeredAllOut = checkAndProcessAllOut(next, team, outTargetSide, nowIso);
				if (triggeredAllOut) {
					addTeamPoints(team, triggeredAllOut.pointsAwarded);
					pointsAwarded += triggeredAllOut.pointsAwarded;
				}
			}
			clearActiveDoOrDie();
			label = `Team ${team} Extra Points (+${pts}: ${reasonStr})${action.playerName ? ` · ${action.playerName}` : ""}`;
			next.raidTimeline = [{
				id: makeEventUuid(),
				raidNumber: next.raidNumber,
				team,
				category: "OTHER",
				eventType,
				points: pointsAwarded,
				allOutPoints: triggeredAllOut?.pointsAwarded || 0,
				playerId: action.playerId,
				playerName: action.playerName || "",
				defenderNames: outNames,
				description: label,
				half: next.clock.halfLabel || next.half,
				clockText: action.clockText || effClock.formattedClock,
				scoreSnapshot: `${teamAScore}-${teamBScore}`,
				isAllOut: Boolean(triggeredAllOut),
				timestamp: nowIso
			}, ...next.raidTimeline.slice(0, 79)];
			break;
		}
		case "SUBSTITUTION": {
			const list = action.team === "A" ? next.courtPlayersA : next.courtPlayersB;
			const pOut = list.find((p) => p.playerId === action.playerOutId);
			const pIn = list.find((p) => p.playerId === action.playerInId);
			if (!pOut || !pIn) throw new Error("Selected players not found for substitution.");
			if (pOut.status !== "ON_COURT") throw new Error(`${pOut.name} is not currently on court.`);
			if (pIn.status !== "BENCH") throw new Error(`${pIn.name} is not currently on the bench.`);
			pOut.status = "BENCH";
			pIn.status = "ON_COURT";
			addPlayerStatDelta(statDeltas, list, pOut.playerId, { substitutions: 1 });
			addPlayerStatDelta(statDeltas, list, pIn.playerId, { substitutions: 1 });
			recountCourtPlayers(next);
			eventCategory = "CONTROL";
			eventType = "SUBSTITUTION";
			label = `Team ${action.team} Substitution: ${pIn.name} IN for ${pOut.name}`;
			break;
		}
		case "CARD": {
			const list = action.team === "A" ? next.courtPlayersA : next.courtPlayersB;
			const opp = action.team === "A" ? "B" : "A";
			const player = list.find((p) => p.playerId === action.playerId);
			if (!player) throw new Error("Player not found for disciplinary card.");
			if (action.cardType === "GREEN") player.cards.green += 1;
			else if (action.cardType === "YELLOW") player.cards.yellow += 1;
			else if (action.cardType === "RED") player.cards.red += 1;
			else if (action.customLabel?.trim()) player.cards.custom = [...player.cards.custom, action.customLabel.trim()];
			if (action.actionImpact === "SUSPEND") player.status = "SUSPENDED";
			else if (action.actionImpact === "DISQUALIFY") player.status = "DISQUALIFIED";
			const penaltyPts = Math.max(0, Math.trunc(action.pointsToOpponent || 0));
			if (penaltyPts > 0) {
				const oppBreakdown = opp === "A" ? next.teamA : next.teamB;
				oppBreakdown.penaltyPoints += penaltyPts;
				addTeamPoints(opp, penaltyPts);
				pointsAwarded = penaltyPts;
				awardingTeam = opp;
			}
			recountCourtPlayers(next);
			eventCategory = "DISCIPLINE";
			eventType = "CARD";
			const cardText = action.cardType === "CUSTOM" ? action.customLabel || "Custom Card" : `${action.cardType} Card`;
			label = `Team ${action.team} ${cardText} → ${player.name} (${action.actionImpact})${penaltyPts > 0 ? ` · +${penaltyPts} Opp Penalty` : ""}`;
			break;
		}
		case "INJURY": {
			const player = (action.team === "A" ? next.courtPlayersA : next.courtPlayersB).find((p) => p.playerId === action.playerId);
			if (!player) throw new Error("Player not found.");
			player.status = action.status;
			recountCourtPlayers(next);
			eventCategory = "CONTROL";
			eventType = "INJURY";
			label = action.status === "INJURED" ? `Team ${action.team} Injury Timeout/Exit: ${player.name} marked temporarily injured` : `Team ${action.team} Recovery: ${player.name} returned to court`;
			break;
		}
		case "SET_RAIDING_TEAM":
			next.activeRaidingTeam = action.team;
			activateDoOrDieIfPending(action.team);
			eventCategory = "META";
			eventType = "SET_RAIDING_TEAM";
			label = `Active Raiding Team switched to Team ${action.team}`;
			break;
		case "SYNC_ROSTER": {
			const mergeRoster = (team, incoming, existing) => {
				if (incoming.length === 0) return existing;
				const existingMap = new Map(existing.map((p) => [p.playerId, p]));
				return incoming.map((row, idx) => {
					const prev = existingMap.get(row.playerId);
					if (prev) return {
						...prev,
						name: row.name,
						jerseyNumber: row.jerseyNumber ?? prev.jerseyNumber,
						role: row.role || prev.role
					};
					return {
						playerId: row.playerId,
						name: row.name,
						jerseyNumber: row.jerseyNumber ?? idx + 1,
						role: row.role || "Player",
						team,
						status: idx < next.rules.playersPerSide ? "ON_COURT" : "BENCH",
						cards: {
							green: 0,
							yellow: 0,
							red: 0,
							custom: []
						},
						stats: createEmptyPlayerStats()
					};
				});
			};
			if (action.teamAPlayers.length > 0) next.courtPlayersA = mergeRoster("A", action.teamAPlayers, next.courtPlayersA);
			if (action.teamBPlayers.length > 0) next.courtPlayersB = mergeRoster("B", action.teamBPlayers, next.courtPlayersB);
			recountCourtPlayers(next);
			eventCategory = "META";
			eventType = "SYNC_ROSTER";
			label = "Team rosters synced with Kabaddi court sheet";
			break;
		}
		case "MANUAL_SCORE_CORRECTION":
			teamAScore = Math.max(0, Math.trunc(action.teamAScore));
			teamBScore = Math.max(0, Math.trunc(action.teamBScore));
			eventCategory = "CORRECTION";
			eventType = "MANUAL_SCORE_CORRECTION";
			label = `Manual score correction (${teamAScore}-${teamBScore}): ${action.reason}`;
			break;
		case "SET_PRE_MATCH_SETUP":
			if (action.tossWinner !== void 0) next.tossWinner = action.tossWinner;
			if (action.tossDecision !== void 0) next.tossDecision = action.tossDecision;
			if (action.startingRaidingTeam) next.activeRaidingTeam = action.startingRaidingTeam;
			else if (action.tossWinner === "A" || action.tossWinner === "B") {
				if (action.tossDecision === "COURT") {
					next.activeRaidingTeam = action.tossWinner === "A" ? "B" : "A";
					next.clock.sideSwapped = action.tossWinner === "A";
				} else if (action.tossDecision === "RAID") {
					next.activeRaidingTeam = action.tossWinner;
					next.clock.sideSwapped = false;
				}
			}
			if (typeof action.sideSwapped === "boolean") next.clock.sideSwapped = action.sideSwapped;
			eventCategory = "META";
			eventType = "SET_PRE_MATCH_SETUP";
			label = next.tossWinner && next.tossDecision ? `Kabaddi Toss: Team ${next.tossWinner} chose ${next.tossDecision === "RAID" ? "First Raid" : "Court Side"} (Raiding: Team ${next.activeRaidingTeam})` : `Kabaddi Pre-Match Setup: Team ${next.activeRaidingTeam} raids first`;
	}
	return {
		details: next,
		teamAScore,
		teamBScore,
		label,
		pointsAwarded,
		awardingTeam,
		eventCategory,
		eventType,
		triggeredDoOrDie,
		triggeredAllOut,
		playerStatDeltas: statDeltas
	};
}
function applyKabaddiAction(current, currentTeamAScore, currentTeamBScore, action) {
	const next = normalizeKabaddiDetails(current);
	let teamAScore = Math.max(0, currentTeamAScore || 0);
	let teamBScore = Math.max(0, currentTeamBScore || 0);
	let label = "Kabaddi score updated";
	let pointsAwarded = 0;
	let eventCategory = "KABADDI";
	let eventType = action.type;
	const addTeamPoints = (side, delta) => {
		if (side === "A") teamAScore = Math.max(0, teamAScore + delta);
		else teamBScore = Math.max(0, teamBScore + delta);
	};
	if (action.type === "ADD_POINTS") {
		if (action.category === "raidPoints" && action.points === 1) return applyKabaddiEngineAction(next, teamAScore, teamBScore, {
			type: "TOUCH_POINT",
			team: action.team
		});
		if (action.category === "bonusPoints" && action.points === 1) return applyKabaddiEngineAction(next, teamAScore, teamBScore, {
			type: "BONUS_POINT",
			team: action.team
		});
		const target = action.team === "A" ? next.teamA : next.teamB;
		const pts = Number.isFinite(action.points) ? Math.trunc(action.points) : 0;
		eventType = action.category;
		if (action.category === "superTackles") {
			const scoreDelta = pts !== 0 ? pts : 2;
			target.superTackles = Math.max(0, (target.superTackles || 0) + (scoreDelta > 0 ? 1 : -1));
			target.tacklePoints = Math.max(0, (target.tacklePoints || 0) + scoreDelta);
			addTeamPoints(action.team, scoreDelta);
			pointsAwarded = scoreDelta;
			eventCategory = "TACKLE";
			label = `Team ${action.team} Super Tackle (+${scoreDelta})`;
		} else if (action.category === "superRaids") {
			const raidPts = Math.max(3, Math.abs(pts) || 3);
			target.superRaids = Math.max(0, (target.superRaids || 0) + 1);
			target.raidPoints = Math.max(0, (target.raidPoints || 0) + raidPts);
			addTeamPoints(action.team, raidPts);
			pointsAwarded = raidPts;
			eventCategory = "RAID";
			next.superRaidNote = action.note?.trim() || `Team ${action.team} Super Raid (+${raidPts})`;
			label = `Team ${action.team} Super Raid (+${raidPts})`;
		} else {
			target[action.category] = Math.max(0, (target[action.category] || 0) + pts);
			addTeamPoints(action.team, pts);
			pointsAwarded = pts;
			eventCategory = action.category === "tacklePoints" ? "TACKLE" : "RAID";
			label = `Team ${action.team} ${{
				raidPoints: "Raid Point",
				tacklePoints: "Tackle Point",
				allOutPoints: "All-Out",
				bonusPoints: "Bonus Point",
				technicalPoints: "Technical Point",
				penaltyPoints: "Penalty Point"
			}[action.category] || action.category} (${pts >= 0 ? `+${pts}` : pts})`;
		}
	} else if (action.type === "STRUCTURED_EVENT") {
		const mapped = action.eventType === "TOUCH_POINT" || action.eventType === "SUCCESSFUL_RAID" ? action.points > 1 ? {
			type: "MULTI_POINT_RAID",
			team: action.team,
			touchPoints: Math.max(1, action.points - (action.bonusIncluded || 0)),
			includeBonus: Boolean(action.bonusIncluded && action.bonusIncluded > 0),
			raiderName: action.playerName
		} : {
			type: "TOUCH_POINT",
			team: action.team,
			raiderName: action.playerName
		} : action.eventType === "EMPTY_RAID" ? {
			type: "EMPTY_RAID",
			team: action.team,
			raiderName: action.playerName
		} : action.eventType === "UNSUCCESSFUL_RAID" ? {
			type: "UNSUCCESSFUL_RAID",
			team: action.team,
			raiderName: action.playerName
		} : action.eventType === "BONUS_POINT" ? {
			type: "BONUS_POINT",
			team: action.team,
			raiderName: action.playerName
		} : action.eventType === "MULTI_POINT_RAID" || action.eventType === "SUPER_RAID" ? {
			type: "MULTI_POINT_RAID",
			team: action.team,
			touchPoints: Math.max(1, (action.points || 2) - (action.bonusIncluded || 0)),
			includeBonus: Boolean(action.bonusIncluded && action.bonusIncluded > 0),
			raiderName: action.playerName
		} : null;
		if (mapped) return applyKabaddiEngineAction(next, teamAScore, teamBScore, mapped);
		const target = action.team === "A" ? next.teamA : next.teamB;
		const pts = Math.max(0, Math.min(20, Math.trunc(action.points || 0)));
		const bonusPart = Math.max(0, Math.min(pts, Math.trunc(action.bonusIncluded || 0)));
		const raidOrTacklePart = Math.max(0, pts - bonusPart);
		eventType = action.eventType;
		switch (action.eventType) {
			case "ALL_OUT": {
				const opp = action.team === "A" ? "B" : "A";
				const aoPts = pts > 0 ? pts : 2;
				target.allOutPoints += aoPts;
				addTeamPoints(action.team, aoPts);
				(opp === "A" ? next.courtPlayersA : next.courtPlayersB).forEach((p) => {
					if (p.status === "OUT") p.status = "ON_COURT";
				});
				recountCourtPlayers(next);
				pointsAwarded = aoPts;
				eventCategory = "RAID";
				label = `Team ${action.team} All-Out (+${aoPts})`;
				break;
			}
			case "SUPER_TACKLE": return applyKabaddiEngineAction(next, teamAScore, teamBScore, {
				type: "SUPER_TACKLE",
				team: action.team,
				defenderName: action.playerName,
				allowBelowThresholdOverride: true
			});
			case "TECHNICAL_POINT":
			case "PENALTY_POINT": return applyKabaddiEngineAction(next, teamAScore, teamBScore, {
				type: "EXTRA_POINTS",
				team: action.team,
				points: pts || 1,
				reason: action.eventType === "PENALTY_POINT" ? "Penalty point" : "Technical point",
				playerName: action.playerName
			});
			default:
				target.tacklePoints += action.eventType.includes("TACKLE") ? raidOrTacklePart : 0;
				target.raidPoints += action.eventType.includes("TACKLE") ? 0 : raidOrTacklePart;
				if (bonusPart > 0) target.bonusPoints += bonusPart;
				addTeamPoints(action.team, pts);
				pointsAwarded = pts;
				eventCategory = action.eventType.includes("TACKLE") ? "TACKLE" : "RAID";
				label = `Team ${action.team} ${action.eventType.replace(/_/g, " ")} (+${pts})${action.playerName ? ` · ${action.playerName}` : ""}`;
		}
		next.raidTimeline = [{
			id: makeEventUuid(),
			team: action.team,
			category: eventCategory,
			eventType: action.eventType,
			points: pointsAwarded,
			playerName: action.playerName?.trim() || "",
			description: action.description?.trim() || "",
			half: next.half,
			scoreSnapshot: `${teamAScore}-${teamBScore}`,
			timestamp: (/* @__PURE__ */ new Date()).toISOString()
		}, ...next.raidTimeline.slice(0, 79)];
	} else if (action.type === "SET_META") {
		eventCategory = "META";
		if (action.half) {
			next.half = action.half;
			next.clock.halfLabel = action.half;
		}
		if (action.timerMinutes !== void 0) next.timerMinutes = Math.max(0, Math.min(99, action.timerMinutes));
		if (action.timerSeconds !== void 0) next.timerSeconds = Math.max(0, Math.min(59, action.timerSeconds));
		if (action.timerMinutes !== void 0 || action.timerSeconds !== void 0) {
			next.clock.remainingMs = (next.timerMinutes * 60 + next.timerSeconds) * 1e3;
			next.clock.lastStartedAtIso = null;
		}
		if (action.superRaidNote !== void 0) next.superRaidNote = action.superRaidNote;
		if (action.isTieBreaker !== void 0) next.isTieBreaker = action.isTieBreaker;
		if (action.tieBreakerScoreA !== void 0) next.tieBreakerScoreA = Math.max(0, action.tieBreakerScoreA);
		if (action.tieBreakerScoreB !== void 0) next.tieBreakerScoreB = Math.max(0, action.tieBreakerScoreB);
		label = `Kabaddi match state: ${next.half}`;
	}
	return {
		details: next,
		teamAScore,
		teamBScore,
		label,
		pointsAwarded,
		eventCategory,
		eventType
	};
}
// src/utils/footballScoring.ts
function createInitialFootballDetails() {
	return {
		half: "1st Half",
		timerMinutes: 0,
		timerSeconds: 0,
		extraTimeMinutes: 0,
		teamAPenalties: 0,
		teamBPenalties: 0,
		teamAYellowCards: 0,
		teamARedCards: 0,
		teamBYellowCards: 0,
		teamBRedCards: 0,
		teamAFouls: 0,
		teamBFouls: 0,
		kickoffTeam: "",
		tossWinner: "",
		tossDecision: "",
		events: []
	};
}
function hasFootballScoringStarted(details, teamAScore = 0, teamBScore = 0) {
	if ((teamAScore || 0) > 0 || (teamBScore || 0) > 0) return true;
	if (!details) return false;
	return Boolean((details.timerMinutes || 0) > 0 || (details.timerSeconds || 0) > 0 || (details.teamAPenalties || 0) > 0 || (details.teamBPenalties || 0) > 0 || (details.teamAYellowCards || 0) > 0 || (details.teamARedCards || 0) > 0 || (details.teamBYellowCards || 0) > 0 || (details.teamBRedCards || 0) > 0 || (details.teamAFouls || 0) > 0 || (details.teamBFouls || 0) > 0 || details.half && details.half !== "1st Half" || Array.isArray(details.events) && details.events.length > 0);
}
function applyFootballAction(current, currentTeamAScore, currentTeamBScore, action) {
	const next = {
		...createInitialFootballDetails(),
		...current,
		events: Array.isArray(current.events) ? [...current.events] : []
	};
	let teamAScore = Math.max(0, currentTeamAScore || 0);
	let teamBScore = Math.max(0, currentTeamBScore || 0);
	let label = "Football score updated";
	let pointsAwarded = 0;
	let eventCategory = "FOOTBALL";
	let eventType = action.type;
	switch (action.type) {
		case "GOAL": {
			pointsAwarded = action.delta;
			if (action.team === "A") teamAScore = Math.max(0, teamAScore + action.delta);
			else teamBScore = Math.max(0, teamBScore + action.delta);
			const pName = action.playerName?.trim() || "";
			label = action.delta > 0 ? `Goal for Team ${action.team}${pName ? ` (${pName})` : ""}!` : `Adjusted Team ${action.team} goals`;
			break;
		}
		case "FOUL": {
			eventCategory = "DISCIPLINE";
			if (action.team === "A") next.teamAFouls = Math.max(0, (next.teamAFouls || 0) + action.delta);
			else next.teamBFouls = Math.max(0, (next.teamBFouls || 0) + action.delta);
			const pName = action.playerName?.trim() || "";
			label = `Foul · Team ${action.team}${pName ? ` (${pName})` : ""}`;
			break;
		}
		case "CARD": {
			eventCategory = "DISCIPLINE";
			if (action.team === "A") {
				if (action.card === "yellow") next.teamAYellowCards = Math.max(0, next.teamAYellowCards + action.delta);
				else next.teamARedCards = Math.max(0, next.teamARedCards + action.delta);
			} else if (action.card === "yellow") next.teamBYellowCards = Math.max(0, next.teamBYellowCards + action.delta);
			else next.teamBRedCards = Math.max(0, next.teamBRedCards + action.delta);
			const pName = action.playerName?.trim() || "";
			label = `Team ${action.team} ${action.card === "yellow" ? "Yellow" : "Red"} Card${pName ? ` (${pName})` : ""}`;
			break;
		}
		case "PENALTY": {
			eventCategory = "SHOOTOUT";
			if (action.team === "A") next.teamAPenalties = Math.max(0, next.teamAPenalties + action.delta);
			else next.teamBPenalties = Math.max(0, next.teamBPenalties + action.delta);
			const pName = action.playerName?.trim() || "";
			label = `Team ${action.team} Penalty shootout${pName ? ` (${pName})` : ""} (${next.teamAPenalties}-${next.teamBPenalties})`;
			break;
		}
		case "STRUCTURED_EVENT": {
			eventType = action.eventType;
			const minNum = typeof action.minute === "number" && Number.isFinite(action.minute) ? Math.max(0, Math.trunc(action.minute)) : next.timerMinutes;
			const addNum = typeof action.addedMinute === "number" && Number.isFinite(action.addedMinute) && action.addedMinute > 0 ? Math.trunc(action.addedMinute) : 0;
			const minuteLabel = `${minNum}${addNum > 0 ? `+${addNum}` : ""}'`;
			const pName = action.playerName?.trim() || "";
			const aName = action.assistPlayerName?.trim() || "";
			const outName = action.playerOutName?.trim() || "";
			switch (action.eventType) {
				case "GOAL":
				case "PENALTY_GOAL":
				case "OWN_GOAL": {
					const g = typeof action.goalsDelta === "number" ? Math.max(0, Math.trunc(action.goalsDelta)) : 1;
					pointsAwarded = g;
					if (action.team === "A") teamAScore += g;
					else teamBScore += g;
					label = `${minuteLabel} ${action.eventType === "PENALTY_GOAL" ? "Penalty Goal" : action.eventType === "OWN_GOAL" ? "Own Goal" : "Goal"} for Team ${action.team}${pName ? ` (${pName})` : ""}${aName ? ` · Assist: ${aName}` : ""}`;
					break;
				}
				case "PENALTY_MISS":
					pointsAwarded = 0;
					label = `${minuteLabel} Penalty Missed by Team ${action.team}${pName ? ` (${pName})` : ""}`;
					break;
				case "FOUL":
					eventCategory = "DISCIPLINE";
					pointsAwarded = 0;
					if (action.team === "A") next.teamAFouls = (next.teamAFouls || 0) + 1;
					else next.teamBFouls = (next.teamBFouls || 0) + 1;
					label = `${minuteLabel} Foul · Team ${action.team}${pName ? ` (${pName})` : ""}`;
					break;
				case "YELLOW_CARD":
					eventCategory = "DISCIPLINE";
					pointsAwarded = 0;
					if (action.team === "A") next.teamAYellowCards += 1;
					else next.teamBYellowCards += 1;
					label = `${minuteLabel} Yellow Card · Team ${action.team}${pName ? ` (${pName})` : ""}`;
					break;
				case "RED_CARD":
					eventCategory = "DISCIPLINE";
					pointsAwarded = 0;
					if (action.team === "A") next.teamARedCards += 1;
					else next.teamBRedCards += 1;
					label = `${minuteLabel} Red Card · Team ${action.team}${pName ? ` (${pName})` : ""}`;
					break;
				case "SECOND_YELLOW":
					eventCategory = "DISCIPLINE";
					pointsAwarded = 0;
					if (action.team === "A") {
						next.teamAYellowCards += 1;
						next.teamARedCards += 1;
					} else {
						next.teamBYellowCards += 1;
						next.teamBRedCards += 1;
					}
					label = `${minuteLabel} Second Yellow / Red Card · Team ${action.team}${pName ? ` (${pName})` : ""}`;
					break;
				case "SUBSTITUTION":
					eventCategory = "SUBSTITUTION";
					pointsAwarded = 0;
					label = `${minuteLabel} Sub (Team ${action.team}): ${pName || "In"} replaces ${outName || "Out"}`;
					break;
				case "SHOOTOUT_SCORED":
					eventCategory = "SHOOTOUT";
					pointsAwarded = 0;
					if (action.team === "A") next.teamAPenalties += 1;
					else next.teamBPenalties += 1;
					label = `Shootout Goal · Team ${action.team}${pName ? ` (${pName})` : ""} (${next.teamAPenalties}-${next.teamBPenalties})`;
					break;
				case "SHOOTOUT_MISSED":
					eventCategory = "SHOOTOUT";
					pointsAwarded = 0;
					label = `Shootout Missed · Team ${action.team}${pName ? ` (${pName})` : ""} (${next.teamAPenalties}-${next.teamBPenalties})`;
					break;
				default: {
					const g = typeof action.goalsDelta === "number" ? Math.max(0, Math.trunc(action.goalsDelta)) : 0;
					pointsAwarded = g;
					if (g > 0) {
						if (action.team === "A") teamAScore += g;
						else teamBScore += g;
					}
					label = `${minuteLabel} ${action.description?.trim() || `Team ${action.team} Custom Event`}`;
					break;
				}
			}
			next.events = [{
				id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
				team: action.team,
				eventType: action.eventType,
				minuteLabel,
				playerName: pName,
				assistPlayerName: aName,
				playerOutName: outName,
				description: action.description?.trim() || "",
				scoreSnapshot: `${teamAScore}-${teamBScore}`,
				timestamp: (/* @__PURE__ */ new Date()).toISOString()
			}, ...next.events.slice(0, 59)];
			break;
		}
		case "SET_META":
			eventCategory = "META";
			if (action.half) next.half = action.half;
			if (action.timerMinutes !== void 0) next.timerMinutes = Math.max(0, Math.min(130, action.timerMinutes));
			if (action.timerSeconds !== void 0) next.timerSeconds = Math.max(0, Math.min(59, action.timerSeconds));
			if (action.extraTimeMinutes !== void 0) next.extraTimeMinutes = Math.max(0, Math.min(30, action.extraTimeMinutes));
			label = `Match time/period: ${next.half} (${next.timerMinutes}')`;
			break;
		case "SET_PRE_MATCH_SETUP":
			eventCategory = "META";
			eventType = "SET_PRE_MATCH_SETUP";
			if (action.tossWinner !== void 0) next.tossWinner = action.tossWinner;
			if (action.tossDecision !== void 0) next.tossDecision = action.tossDecision;
			if (action.kickoffTeam !== void 0) next.kickoffTeam = action.kickoffTeam;
			else if (action.tossWinner === "A" || action.tossWinner === "B") next.kickoffTeam = action.tossDecision === "SIDE" ? action.tossWinner === "A" ? "B" : "A" : action.tossWinner;
			label = next.kickoffTeam ? `Football Pre-Match: Team ${next.kickoffTeam} Kick-off` : "Football pre-match setup updated";
	}
	return {
		details: next,
		teamAScore,
		teamBScore,
		label,
		pointsAwarded,
		eventCategory,
		eventType
	};
}
// src/components/scoreboard/kabaddi/KabaddiAnimations.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function KabaddiAnimations({ streamId, teamAName, teamBName, doOrDie, doOrDieVisible, doOrDieRemainingSec, lastAllOut, allOutDurationSec = 6, timeoutActive, timeoutTeam, timeoutRemainingSec, displaySettings, onClearDoOrDie, compact = false, showTimer = true, scaleMultiplier = 1, nowMs }) {
	const [activeAllOut, setActiveAllOut] = (0, import_react.useState)(null);
	const initialHydratedRef = (0, import_react.useRef)(false);
	const seenAllOutIdsRef = (0, import_react.useRef)(/* @__PURE__ */ new Set());
	const activeAllOutTimerRef = (0, import_react.useRef)(null);
	const nowMsRef = (0, import_react.useRef)(typeof nowMs === "number" && Number.isFinite(nowMs) ? nowMs : Date.now());
	nowMsRef.current = typeof nowMs === "number" && Number.isFinite(nowMs) ? nowMs : Date.now();
	const durationMs = Math.max(2, allOutDurationSec || 6) * 1e3;
	(0, import_react.useEffect)(() => {
		initialHydratedRef.current = false;
		seenAllOutIdsRef.current.clear();
		if (activeAllOutTimerRef.current !== null) {
			window.clearTimeout(activeAllOutTimerRef.current);
			activeAllOutTimerRef.current = null;
		}
		setActiveAllOut(null);
	}, [streamId]);
	(0, import_react.useEffect)(() => {
		return () => {
			if (activeAllOutTimerRef.current !== null) {
				window.clearTimeout(activeAllOutTimerRef.current);
				activeAllOutTimerRef.current = null;
			}
		};
	}, []);
	const lastAllOutEventId = lastAllOut?.eventId || "";
	const lastAllOutTriggeredIso = lastAllOut?.triggeredAtIso || "";
	(0, import_react.useEffect)(() => {
		if (!lastAllOutEventId || !lastAllOut) return;
		const storageKey = `maidanlive_kbd_ao_seen_${streamId}`;
		let storedSeen = [];
		try {
			const raw = window.sessionStorage.getItem(storageKey);
			if (raw) storedSeen = JSON.parse(raw);
		} catch {
			storedSeen = [];
		}
		const effectiveNow = nowMsRef.current;
		const triggeredMs = lastAllOutTriggeredIso ? Date.parse(lastAllOutTriggeredIso) : NaN;
		const ageMs = Number.isFinite(triggeredMs) ? effectiveNow - triggeredMs : 0;
		if (!initialHydratedRef.current) {
			initialHydratedRef.current = true;
			if (storedSeen.includes(lastAllOutEventId) || ageMs > durationMs) {
				seenAllOutIdsRef.current.add(lastAllOutEventId);
				return;
			}
		}
		if (seenAllOutIdsRef.current.has(lastAllOutEventId) || storedSeen.includes(lastAllOutEventId)) return;
		seenAllOutIdsRef.current.add(lastAllOutEventId);
		try {
			const updated = Array.from(/* @__PURE__ */ new Set([...storedSeen, lastAllOutEventId])).slice(-20);
			window.sessionStorage.setItem(storageKey, JSON.stringify(updated));
		} catch {}
		if (!displaySettings.showAllOutAnimation) return;
		const remainingBannerMs = Number.isFinite(triggeredMs) ? Math.max(1500, Math.min(durationMs, triggeredMs + durationMs - effectiveNow)) : durationMs;
		if (activeAllOutTimerRef.current !== null) window.clearTimeout(activeAllOutTimerRef.current);
		setActiveAllOut(lastAllOut);
		activeAllOutTimerRef.current = window.setTimeout(() => {
			activeAllOutTimerRef.current = null;
			setActiveAllOut(null);
		}, remainingBannerMs);
	}, [
		lastAllOutEventId,
		lastAllOutTriggeredIso,
		lastAllOut,
		streamId,
		displaySettings.showAllOutAnimation,
		durationMs
	]);
	const animClass = displaySettings.enableAnimations ? "animate-pulse" : "";
	const dodTeamName = doOrDie.team === "A" ? teamAName : teamBName;
	const timeoutTeamName = timeoutTeam === "A" ? teamAName : timeoutTeam === "B" ? teamBName : "";
	const showDod = displaySettings.showDoOrDieBanner && doOrDieVisible && Boolean(doOrDie.team);
	const showTo = displaySettings.showTimeoutBanner && timeoutActive;
	if (!showDod && !activeAllOut && !showTo) return null;
	const clampedScale = Math.max(.65, Math.min(1.85, scaleMultiplier || 1));
	const scaledTitlePx = compact ? Math.round(12 * clampedScale) : void 0;
	const scaledSubPx = compact ? Math.round(11 * clampedScale) : void 0;
	const scaledPadX = compact ? Math.round(14 * clampedScale) : void 0;
	const scaledPadY = compact ? Math.round(8 * clampedScale) : void 0;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-2 w-full",
		children: [
			showDod && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				role: "status",
				"aria-live": "polite",
				style: compact ? {
					paddingLeft: scaledPadX,
					paddingRight: scaledPadX,
					paddingTop: scaledPadY,
					paddingBottom: scaledPadY,
					fontSize: scaledTitlePx
				} : void 0,
				className: `flex items-center justify-between gap-3 rounded-xl border border-amber-400/80 bg-gradient-to-r from-amber-900/90 via-red-800/90 to-amber-900/90 backdrop-blur-md ${compact ? "text-xs" : "px-4 py-2.5 text-sm"} text-amber-100 shadow-xl`,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2.5 min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Flame, { className: `w-4 h-4 text-amber-400 shrink-0 ${animClass}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "font-display font-extrabold uppercase tracking-wider text-amber-300 truncate",
							children: ["DO OR DIE RAID · ", dodTeamName]
						}), !compact && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[11px] text-amber-100/90",
							children: "Score or be tackled — banner clears automatically on next scoring event"
						})]
					})]
				}), showTimer && doOrDieRemainingSec > 0 || onClearDoOrDie ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 shrink-0",
					children: [showTimer && doOrDieRemainingSec > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "font-mono tabular-nums font-extrabold px-2 py-0.5 rounded bg-slate-950/75 border border-amber-400/50 text-amber-300 text-xs",
						children: [doOrDieRemainingSec, "s"]
					}), onClearDoOrDie && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: onClearDoOrDie,
						"aria-label": "Clear Do-or-Die indicator",
						className: "p-1 rounded hover:bg-white/10 text-amber-200",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-4 h-4" })
					})]
				}) : null]
			}),
			activeAllOut && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				role: "alert",
				style: compact ? {
					paddingLeft: scaledPadX,
					paddingRight: scaledPadX,
					paddingTop: scaledPadY,
					paddingBottom: scaledPadY,
					fontSize: scaledTitlePx
				} : void 0,
				className: `flex items-center justify-between gap-3 rounded-xl border-2 border-red-400 bg-gradient-to-r from-red-700/95 via-orange-600/95 to-red-700/95 backdrop-blur-md ${compact ? "text-xs" : "px-4 py-3 text-sm"} text-white shadow-2xl ${displaySettings.enableAnimations ? "transition-all duration-300 animate-pulse" : ""}`,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-3 min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldAlert, { className: "w-5 h-5 text-yellow-200 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "font-display font-black uppercase tracking-widest text-yellow-100",
							children: [
								"ALL-OUT! +",
								activeAllOut.pointsAwarded,
								" BONUS POINTS"
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							style: compact ? { fontSize: scaledSubPx } : void 0,
							className: "text-xs text-white/95 truncate",
							children: [
								activeAllOut.awardingTeam === "A" ? teamAName : teamBName,
								" inflicted All-Out on",
								" ",
								activeAllOut.affectedTeam === "A" ? teamAName : teamBName
							]
						})]
					})]
				}), onClearDoOrDie !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: () => setActiveAllOut(null),
					"aria-label": "Dismiss All-Out banner",
					className: "p-1 rounded hover:bg-black/20 text-white shrink-0",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-4 h-4" })
				})]
			}),
			showTo && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				role: "status",
				style: compact ? {
					paddingLeft: scaledPadX,
					paddingRight: scaledPadX,
					paddingTop: scaledPadY,
					paddingBottom: scaledPadY,
					fontSize: scaledTitlePx
				} : void 0,
				className: `flex items-center justify-between gap-3 rounded-xl border border-sky-400/60 bg-sky-950/85 backdrop-blur-md ${compact ? "text-xs" : "px-4 py-2 text-sm"} text-sky-100 shadow-lg`,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CirclePause, { className: "w-4 h-4 text-sky-400 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "font-semibold truncate",
						children: ["OFFICIAL TIMEOUT · ", timeoutTeamName || "Match"]
					})]
				}), showTimer && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "font-mono tabular-nums font-bold px-2 py-0.5 rounded bg-slate-900 border border-sky-400/40 text-sky-300 text-xs shrink-0",
					children: [String(timeoutRemainingSec).padStart(2, "0"), "s"]
				})]
			})
		]
	});
}
export { applyKabaddiAction as a, createDefaultKabaddiScorerSettings as c, hasKabaddiScoringStarted as d, normalizeKabaddiDetails as f, hasFootballScoringStarted as i, createDefaultKabaddiViewerSettings as l, applyFootballAction as n, applyKabaddiEngineAction as o, createInitialFootballDetails as r, computeEffectiveKabaddiClock as s, KabaddiAnimations as t, createInitialKabaddiDetails as u };
