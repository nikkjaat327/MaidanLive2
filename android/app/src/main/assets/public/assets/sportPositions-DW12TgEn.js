import { r as resolveTeamId } from "./dedupe-BJFKg7vu.js";
// src/utils/sportPositions.ts
var SPORT_PLAYER_POSITIONS = {
	Cricket: [
		"Batsman",
		"Bowler",
		"All-Rounder",
		"Wicketkeeper",
		"Opening Batsman",
		"Captain"
	],
	Kabaddi: [
		"Raider",
		"Left Corner",
		"Right Corner",
		"Left Cover",
		"Right Cover",
		"All-Rounder",
		"Defender"
	],
	Football: [
		"Goalkeeper",
		"Defender",
		"Midfielder",
		"Forward / Striker",
		"Winger",
		"Substitute"
	],
	Volleyball: [
		"Setter",
		"Outside Hitter",
		"Opposite Hitter",
		"Middle Blocker",
		"Libero",
		"Universal"
	],
	Other: [
		"Player",
		"Captain",
		"Attacker",
		"Defender",
		"All-Rounder",
		"Substitute"
	]
};
function getSportPositions(sport) {
	if (sport && sport in SPORT_PLAYER_POSITIONS) return SPORT_PLAYER_POSITIONS[sport];
	return SPORT_PLAYER_POSITIONS.Other;
}
var SPORT_SQUAD_LIMITS = {
	Cricket: {
		playingOnField: 11,
		maxSquadSize: 18,
		unitLabel: "on field"
	},
	Kabaddi: {
		playingOnField: 7,
		maxSquadSize: 12,
		unitLabel: "on court"
	},
	Volleyball: {
		playingOnField: 6,
		maxSquadSize: 14,
		unitLabel: "on court"
	},
	Football: {
		playingOnField: 11,
		maxSquadSize: 25,
		unitLabel: "on field"
	},
	Other: {
		playingOnField: 11,
		maxSquadSize: 20,
		unitLabel: "playing"
	}
};
function getSportSquadLimits(sport) {
	if (sport && sport in SPORT_SQUAD_LIMITS) return SPORT_SQUAD_LIMITS[sport];
	return SPORT_SQUAD_LIMITS.Other;
}
function sanitizeDraftPlayersClient(raw) {
	if (!Array.isArray(raw)) return [];
	const out = [];
	for (const item of raw) {
		if (!item || typeof item !== "object") continue;
		const name = String(item.name || "").trim().slice(0, 80);
		if (!name) continue;
		const position = String(item.position || "").trim().slice(0, 60);
		const jerseyNumRaw = item.jerseyNumber !== void 0 && item.jerseyNumber !== null && String(item.jerseyNumber) !== "" ? Number(item.jerseyNumber) : null;
		const jerseyNumber = jerseyNumRaw !== null && Number.isFinite(jerseyNumRaw) && jerseyNumRaw >= 0 && jerseyNumRaw <= 999 ? Math.floor(jerseyNumRaw) : null;
		out.push({
			...item.id ? { id: String(item.id).trim().slice(0, 64) } : {},
			name,
			...position ? { position } : {},
			...jerseyNumber !== null ? { jerseyNumber } : {}
		});
		if (out.length >= 30) break;
	}
	return out;
}
function mergeMatchRoster(stream, dbPlayers = []) {
	const teamA = [];
	const teamB = [];
	const other = [];
	const seenA = /* @__PURE__ */ new Set();
	const seenB = /* @__PURE__ */ new Set();
	const seenAll = /* @__PURE__ */ new Set();
	const pushSide = (target, seenSet, item) => {
		const key = item.name.trim().toLowerCase();
		if (!key || seenSet.has(key)) return;
		seenSet.add(key);
		target.push(item);
		const allKey = `${item.teamSide}:${key}`;
		if (!seenAll.has(allKey)) seenAll.add(allKey);
	};
	(Array.isArray(stream?.teamAPlayers) ? stream.teamAPlayers : []).forEach((p, idx) => {
		const cleanName = String(p?.name || "").trim();
		if (!cleanName) return;
		const rawId = p?.id ? String(p.id).trim() : "";
		const isMongoId = /^[a-f\d]{24}$/i.test(rawId);
		pushSide(teamA, seenA, {
			id: rawId || `draft_A_${idx}_${cleanName}`,
			...isMongoId ? { dbPlayerId: rawId } : {},
			name: cleanName,
			position: String(p?.position || "").trim(),
			jerseyNumber: p?.jerseyNumber ?? null,
			teamSide: "A",
			isDraftOnly: !isMongoId
		});
	});
	(Array.isArray(stream?.teamBPlayers) ? stream.teamBPlayers : []).forEach((p, idx) => {
		const cleanName = String(p?.name || "").trim();
		if (!cleanName) return;
		const rawId = p?.id ? String(p.id).trim() : "";
		const isMongoId = /^[a-f\d]{24}$/i.test(rawId);
		pushSide(teamB, seenB, {
			id: rawId || `draft_B_${idx}_${cleanName}`,
			...isMongoId ? { dbPlayerId: rawId } : {},
			name: cleanName,
			position: String(p?.position || "").trim(),
			jerseyNumber: p?.jerseyNumber ?? null,
			teamSide: "B",
			isDraftOnly: !isMongoId
		});
	});
	const enrichOrPush = (target, seenSet, side, p) => {
		const cleanName = String(p.name || "").trim();
		if (!cleanName) return;
		const pid = String(p.id || p._id || "");
		const key = cleanName.toLowerCase();
		const existing = target.find((item) => item.name.trim().toLowerCase() === key);
		if (existing) {
			if (!existing.dbPlayerId && pid) {
				existing.dbPlayerId = pid;
				existing.id = pid;
				existing.isDraftOnly = false;
			}
			if (!existing.position && (p.position || p.role)) existing.position = p.position || p.role || "";
			if (existing.jerseyNumber == null && p.jerseyNumber != null) existing.jerseyNumber = p.jerseyNumber;
			return;
		}
		pushSide(target, seenSet, {
			id: pid || `db_${side}_${cleanName}`,
			dbPlayerId: pid || void 0,
			name: cleanName,
			position: p.position || p.role || "",
			jerseyNumber: p.jerseyNumber ?? null,
			teamSide: side,
			isDraftOnly: false
		});
	};
	for (const p of dbPlayers) {
		const tid = resolveTeamId(p.teamId);
		if (stream?.teamAId && tid === stream.teamAId) enrichOrPush(teamA, seenA, "A", p);
		else if (stream?.teamBId && tid === stream.teamBId) enrichOrPush(teamB, seenB, "B", p);
		else enrichOrPush(other, new Set(other.map((x) => x.name.trim().toLowerCase())), "", p);
	}
	const all = [...teamA, ...teamB];
	for (const item of other) {
		const k = item.name.trim().toLowerCase();
		if (!seenA.has(k) && !seenB.has(k)) all.push(item);
	}
	return {
		teamA,
		teamB,
		all
	};
}
function formatUnifiedPlayerLabel(player) {
	const jersey = player.jerseyNumber != null ? `#${player.jerseyNumber} ` : "";
	const pos = player.position ? ` — ${player.position}` : "";
	return `${jersey}${player.name}${pos}`;
}
export { sanitizeDraftPlayersClient as a, mergeMatchRoster as i, getSportPositions as n, getSportSquadLimits as r, formatUnifiedPlayerLabel as t };
