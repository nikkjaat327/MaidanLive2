// src/utils/dedupe.ts
function getEntityId(item) {
	if (!item || typeof item !== "object") return "";
	const record = item;
	const raw = record.id ?? record._id ?? "";
	if (typeof raw === "string") return raw.trim();
	if (raw && typeof raw.toString === "function") {
		const str = raw.toString();
		return str === "[object Object]" ? "" : str.trim();
	}
	return "";
}
function resolveTeamId(teamRef) {
	if (!teamRef) return "";
	if (typeof teamRef === "string") return teamRef.trim();
	if (typeof teamRef === "object") return getEntityId(teamRef);
	return "";
}
function dedupeEntitiesById(items) {
	if (!Array.isArray(items) || items.length === 0) return [];
	const seenIds = /* @__PURE__ */ new Set();
	const result = [];
	for (const item of items) {
		if (!item || typeof item !== "object") continue;
		const id = getEntityId(item);
		if (id) {
			if (seenIds.has(id)) continue;
			seenIds.add(id);
			if (item.id !== id) {
				result.push({
					...item,
					id
				});
				continue;
			}
		}
		result.push(item);
	}
	return result;
}
export { getEntityId as n, resolveTeamId as r, dedupeEntitiesById as t };
