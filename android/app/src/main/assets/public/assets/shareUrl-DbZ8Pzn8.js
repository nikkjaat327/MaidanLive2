import { x as getPublicWebOrigin } from "./httpClient-DDeKIgOY.js";
// src/utils/shareUrl.ts
function getPublicAppOrigin() {
	return getPublicWebOrigin();
}
function buildPageUrl(path) {
	const cleanPath = path.startsWith("/") ? path : `/${path}`;
	return `${getPublicAppOrigin()}${cleanPath}`;
}
function buildTournamentUrl(id) {
	return buildPageUrl(`/tournaments/${encodeURIComponent(id)}`);
}
function buildMatchUrl(id, isReplay = false) {
	const base = buildPageUrl(`/live/${encodeURIComponent(id)}`);
	return isReplay ? `${base}?mode=replay` : base;
}
function buildTeamUrl(id) {
	return buildPageUrl(`/teams/${encodeURIComponent(id)}`);
}
function buildTeamInviteUrl(invitePath, viaQr = false) {
	const base = buildPageUrl(invitePath);
	if (!viaQr) return base;
	return base.includes("?") ? `${base}&qr=1` : `${base}?qr=1`;
}
function buildPlayerUrl(id) {
	return buildPageUrl(`/players/${encodeURIComponent(id)}`);
}
function buildVerifiedPlayerUrl(identifier) {
	return buildPageUrl(`/players/id/${encodeURIComponent(identifier)}`);
}
function buildAcademyUrl(id) {
	return buildPageUrl(`/academies/${encodeURIComponent(id)}`);
}
function buildHuddleUrl(huddleId) {
	return buildPageUrl(`/updates?huddle=${encodeURIComponent(huddleId)}`);
}
function buildPostUrl(postId) {
	return buildPageUrl(`/updates/${encodeURIComponent(postId)}`);
}
function buildReelUrl(reelId) {
	return buildPageUrl(`/skills/${encodeURIComponent(reelId)}`);
}
function buildUserProfileUrl(username, userId) {
	if (username && username.trim()) return buildPageUrl(`/u/${encodeURIComponent(username.trim())}`);
	return buildPageUrl(`/users/${encodeURIComponent(userId || "")}`);
}
function buildGroupInviteUrl(inviteToken) {
	return buildPageUrl(`/messages/group-invite/${encodeURIComponent(inviteToken)}`);
}
export { buildPlayerUrl as a, buildTeamInviteUrl as c, buildUserProfileUrl as d, buildVerifiedPlayerUrl as f, buildMatchUrl as i, buildTeamUrl as l, buildGroupInviteUrl as n, buildPostUrl as o, buildHuddleUrl as r, buildReelUrl as s, buildAcademyUrl as t, buildTournamentUrl as u };
