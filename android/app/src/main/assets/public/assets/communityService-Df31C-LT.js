import { r as __exportAll } from "./rolldown-runtime-IU03mCrw.js";
import { l as adminApi, u as customerApi, v as publicApi } from "./httpClient-DDeKIgOY.js";
// src/services/community/communityService.ts
var communityService_exports = /* @__PURE__ */ __exportAll({ communityService: () => communityService });
function authClientOrPublic(isLoggedIn) {
	return isLoggedIn ? customerApi : publicApi;
}
var communityService = {
	async uploadMedia(file, context = "post", durationSeconds, onUploadProgress, thumbnailBlob) {
		const formData = new FormData();
		formData.append("file", file, file.name || "media-upload");
		formData.append("context", context);
		if (typeof durationSeconds === "number" && Number.isFinite(durationSeconds)) formData.append("durationSeconds", String(durationSeconds));
		if (thumbnailBlob && thumbnailBlob.size > 0) formData.append("thumbnail", thumbnailBlob, "video-thumb.jpg");
		const { data } = await customerApi.post("/community/media/upload", formData, {
			timeout: 18e4,
			onUploadProgress: onUploadProgress ? (ev) => {
				const total = ev.total || file.size || 0;
				if (total > 0) onUploadProgress(Math.min(99, Math.max(1, Math.round(ev.loaded / total * 100))));
			} : void 0
		});
		onUploadProgress?.(100);
		return data.media;
	},
	async trimVideo(file, startSec, durationSec, maxDurationSeconds = 15, onUploadProgress) {
		const formData = new FormData();
		formData.append("file", file, file.name || "video.mp4");
		formData.append("startSec", String(Math.max(0, startSec)));
		formData.append("durationSec", String(Math.max(1, durationSec)));
		formData.append("maxDurationSeconds", String(maxDurationSeconds));
		const response = await customerApi.post("/community/media/trim", formData, {
			responseType: "blob",
			timeout: 18e4,
			onUploadProgress: onUploadProgress ? (ev) => {
				const total = ev.total || file.size || 0;
				if (total > 0) onUploadProgress(Math.min(99, Math.max(1, Math.round(ev.loaded / total * 100))));
			} : void 0
		});
		const headerDur = Number(response.headers?.["x-trimmed-duration"]);
		const resolvedDuration = Number.isFinite(headerDur) && headerDur > 0 ? Number(headerDur.toFixed(1)) : durationSec;
		const baseName = (file.name || "trimmed_clip").replace(/\.[^/.]+$/, "").replace(/[^a-zA-Z0-9_-]+/g, "_").slice(0, 48) || "trimmed_clip";
		return {
			file: new File([response.data], `${baseName}_trimmed.mp4`, {
				type: "video/mp4",
				lastModified: Date.now()
			}),
			durationSeconds: resolvedDuration
		};
	},
	async getEntityOptions(q = "") {
		const { data } = await customerApi.get("/community/entity-options", { params: q ? { q } : void 0 });
		return data;
	},
	async listPosts(params, isLoggedIn) {
		const { data } = await authClientOrPublic(isLoggedIn).get("/community/posts", { params });
		return data;
	},
	async getPost(postId, isLoggedIn) {
		const { data } = await authClientOrPublic(isLoggedIn).get(`/community/posts/${postId}`);
		return data.post;
	},
	async createPost(payload) {
		const { data } = await customerApi.post("/community/posts", payload);
		return data.post;
	},
	async updatePost(postId, payload) {
		const { data } = await customerApi.patch(`/community/posts/${postId}`, payload);
		return data.post;
	},
	async deletePost(postId) {
		await customerApi.delete(`/community/posts/${postId}`);
	},
	async toggleLike(postId) {
		const { data } = await customerApi.post(`/community/posts/${postId}/like`);
		return data;
	},
	async toggleBookmark(postId) {
		const { data } = await customerApi.post(`/community/posts/${postId}/bookmark`);
		return data;
	},
	async recordShare(postId) {
		const { data } = await publicApi.post(`/community/posts/${postId}/share`);
		return data;
	},
	async listComments(postId) {
		const { data } = await publicApi.get(`/community/posts/${postId}/comments`);
		return data.comments;
	},
	async addComment(postId, payload) {
		const { data } = await customerApi.post(`/community/posts/${postId}/comments`, payload);
		return data;
	},
	async deleteComment(postId, commentId) {
		const { data } = await customerApi.delete(`/community/posts/${postId}/comments/${commentId}`);
		return { commentsCount: data.commentsCount };
	},
	async listHuddles(isLoggedIn) {
		const { data } = await authClientOrPublic(isLoggedIn).get("/community/huddles");
		return data;
	},
	async getHuddle(huddleId, isLoggedIn) {
		const { data } = await authClientOrPublic(isLoggedIn).get(`/community/huddles/${encodeURIComponent(huddleId)}`);
		return data;
	},
	async getHuddleReshareInfo(huddleId) {
		const { data } = await customerApi.get(`/community/huddles/${encodeURIComponent(huddleId)}/reshare-info`);
		return data;
	},
	async createHuddle(payload) {
		const { data } = await customerApi.post("/community/huddles", payload);
		return data.huddle;
	},
	async searchHuddleMentions(q, type = "all") {
		const { data } = await customerApi.get("/community/huddles/mention-search", { params: {
			q,
			type
		} });
		return data.results || [];
	},
	async getHuddleMatches(q = "", status = "all") {
		const { data } = await customerApi.get("/community/huddles/matches", { params: {
			q,
			status
		} });
		return data.matches || [];
	},
	async getHuddleLiveScore(matchId) {
		const { data } = await customerApi.get(`/community/huddles/live-score/${encodeURIComponent(matchId)}`);
		return data.snapshot || null;
	},
	async getMyVerifiedPlayerStats(sport) {
		const { data } = await customerApi.get("/community/huddles/player-stats/me", { params: sport ? { sport } : void 0 });
		return data.stats || null;
	},
	async getAchievementSuggestions() {
		const { data } = await customerApi.get("/community/huddles/achievements/suggestions");
		return data.suggestions || [];
	},
	async getHuddleStickerVotes(huddleId, isLoggedIn) {
		const { data } = await authClientOrPublic(isLoggedIn).get(`/community/huddles/${encodeURIComponent(huddleId)}/sticker-votes`);
		return data.tallies || {};
	},
	async voteHuddleSticker(huddleId, stickerId, choice) {
		const { data } = await customerApi.post(`/community/huddles/${encodeURIComponent(huddleId)}/stickers/${encodeURIComponent(stickerId)}/vote`, { choice });
		return data.tally;
	},
	async replyHuddleQuestion(huddleId, stickerId, text) {
		await customerApi.post(`/community/huddles/${encodeURIComponent(huddleId)}/stickers/${encodeURIComponent(stickerId)}/reply`, { text });
	},
	async getReplayClips() {
		const { data } = await customerApi.get("/community/huddles/replay/clips");
		return data.clips || [];
	},
	async publishHuddleReplay(payload) {
		const { data } = await customerApi.post("/community/huddles/replay", payload);
		return data;
	},
	async getTeamHuddles() {
		const { data } = await customerApi.get("/community/huddles/team");
		return data;
	},
	async createTeamHuddleSession(payload) {
		const { data } = await customerApi.post("/community/huddles/team", payload);
		return data;
	},
	async contributeToTeamHuddle(sessionId, payload) {
		const { data } = await customerApi.post(`/community/huddles/team/${encodeURIComponent(sessionId)}/contribute`, payload);
		return data;
	},
	async reviewTeamHuddleContribution(sessionId, contributionId, status) {
		await customerApi.patch(`/community/huddles/team/${encodeURIComponent(sessionId)}/contributions/${encodeURIComponent(contributionId)}`, { status });
	},
	async publishTeamHuddle(sessionId) {
		const { data } = await customerApi.post(`/community/huddles/team/${encodeURIComponent(sessionId)}/publish`);
		return data;
	},
	async getMatchMemories() {
		const { data } = await customerApi.get("/community/huddles/memories");
		return data.memories || [];
	},
	async createMatchMemory(payload) {
		const { data } = await customerApi.post("/community/huddles/memories", payload);
		return data;
	},
	async getAcademySpotlightOptions() {
		const { data } = await customerApi.get("/community/huddles/academy-spotlight/options");
		return data.academies || [];
	},
	async getSportsChallenges(tab = "trending", sport = "all") {
		const { data } = await customerApi.get("/community/huddles/challenges", { params: {
			tab,
			sport
		} });
		return data.challenges || [];
	},
	async createSportsChallenge(payload) {
		const { data } = await customerApi.post("/community/huddles/challenges", payload);
		return data;
	},
	async respondToSportsChallenge(challengeId, payload) {
		const { data } = await customerApi.post(`/community/huddles/challenges/${encodeURIComponent(challengeId)}/respond`, payload);
		return data;
	},
	async viewHuddle(huddleId) {
		const { data } = await customerApi.post(`/community/huddles/${huddleId}/view`);
		return {
			viewsCount: data.viewsCount,
			isNewView: data.isNewView
		};
	},
	async getHuddleViewers(huddleId) {
		const { data } = await customerApi.get(`/community/huddles/${huddleId}/viewers`);
		return data.viewers;
	},
	async deleteHuddle(huddleId) {
		await customerApi.delete(`/community/huddles/${huddleId}`);
	},
	async getPublicProfile(identifier, isLoggedIn) {
		const { data } = await authClientOrPublic(isLoggedIn).get(`/community/users/${encodeURIComponent(identifier)}`);
		return data.profile;
	},
	async toggleFollowUser(userId) {
		const { data } = await customerApi.post(`/community/users/${encodeURIComponent(userId)}/follow`);
		return data;
	},
	async listFollowRequests() {
		const { data } = await customerApi.get("/community/me/follow-requests");
		return data.requests;
	},
	async respondFollowRequest(followerUserId, action) {
		await customerApi.post(`/community/follow-requests/${encodeURIComponent(followerUserId)}/respond`, { action });
	},
	async listFollowers(userId, isLoggedIn) {
		const { data } = await authClientOrPublic(isLoggedIn).get(`/community/users/${encodeURIComponent(userId)}/followers`);
		return data.users;
	},
	async listFollowing(userId, isLoggedIn) {
		const { data } = await authClientOrPublic(isLoggedIn).get(`/community/users/${encodeURIComponent(userId)}/following`);
		return data.users;
	},
	async listFollowingWithMeta(userId, isLoggedIn) {
		const { data } = await authClientOrPublic(isLoggedIn).get(`/community/users/${encodeURIComponent(userId)}/following`);
		return {
			users: data.users || [],
			targetFollowsMe: Boolean(data.targetFollowsMe)
		};
	},
	async removeFollower(followerUserId) {
		const { data } = await customerApi.delete(`/community/me/followers/${encodeURIComponent(followerUserId)}`);
		return data;
	},
	async toggleBlockUser(userId) {
		const { data } = await customerApi.post(`/community/users/${encodeURIComponent(userId)}/block`);
		return data;
	},
	async toggleMuteUser(userId) {
		const { data } = await customerApi.post(`/community/users/${encodeURIComponent(userId)}/mute`);
		return data;
	},
	async listBlockedUsers() {
		const { data } = await customerApi.get("/community/me/blocked");
		return data.users;
	},
	async discover(params, isLoggedIn) {
		const { data } = await authClientOrPublic(isLoggedIn).get("/community/discover", { params });
		return data;
	},
	async getUnreadDmSummary() {
		const { data } = await customerApi.get("/messages/unread-count");
		return {
			unreadCount: data.unreadCount || 0,
			unreadUsersCount: data.unreadUsersCount ?? (data.unreadCount || 0)
		};
	},
	async getUnreadDmCount() {
		return (await this.getUnreadDmSummary()).unreadUsersCount;
	},
	async listConversations(tab = "inbox", q = "") {
		const { data } = await customerApi.get("/messages/conversations", { params: {
			tab,
			q: q || void 0
		} });
		return data;
	},
	async openDirectConversation(targetUserId) {
		const { data } = await customerApi.post("/messages/conversations/direct", { targetUserId });
		return data.conversation;
	},
	async acceptMessageRequest(conversationId) {
		await customerApi.post(`/messages/conversations/${encodeURIComponent(conversationId)}/accept-request`);
	},
	async declineMessageRequest(conversationId) {
		await customerApi.post(`/messages/conversations/${encodeURIComponent(conversationId)}/decline-request`);
	},
	async getConversationMessages(conversationId) {
		const { data } = await customerApi.get(`/messages/conversations/${encodeURIComponent(conversationId)}/messages`);
		return data;
	},
	async sendDirectMessage(conversationId, payload) {
		const { data } = await customerApi.post(`/messages/conversations/${encodeURIComponent(conversationId)}/messages`, payload);
		return data.message;
	},
	async createGroupConversation(payload) {
		const { data } = await customerApi.post("/messages/conversations/group", payload);
		return data.conversation;
	},
	async updateGroupConversation(conversationId, payload) {
		const { data } = await customerApi.patch(`/messages/conversations/${encodeURIComponent(conversationId)}/group`, payload);
		return data.conversation;
	},
	async inviteUsersToGroup(conversationId, userIds) {
		const { data } = await customerApi.post(`/messages/conversations/${encodeURIComponent(conversationId)}/group/invites`, { userIds });
		return data;
	},
	async cancelGroupInvite(conversationId, userId) {
		const { data } = await customerApi.delete(`/messages/conversations/${encodeURIComponent(conversationId)}/group/invites/${encodeURIComponent(userId)}`);
		return data.conversation;
	},
	async acceptGroupInvite(conversationId) {
		const { data } = await customerApi.post(`/messages/conversations/${encodeURIComponent(conversationId)}/group/accept-invite`);
		return data.conversation;
	},
	async declineGroupInvite(conversationId) {
		await customerApi.post(`/messages/conversations/${encodeURIComponent(conversationId)}/group/decline-invite`);
	},
	async resetGroupInviteLink(conversationId) {
		const { data } = await customerApi.post(`/messages/conversations/${encodeURIComponent(conversationId)}/group/invite-link/reset`);
		return data.inviteToken;
	},
	async previewGroupInviteLink(token, isLoggedIn) {
		const { data } = await authClientOrPublic(isLoggedIn).get(`/messages/group-invites/${encodeURIComponent(token)}`);
		return data.group;
	},
	async joinGroupViaLink(token) {
		const { data } = await customerApi.post(`/messages/group-invites/${encodeURIComponent(token)}/join`);
		return data;
	},
	async respondGroupJoinRequest(conversationId, userId, action) {
		const { data } = await customerApi.post(`/messages/conversations/${encodeURIComponent(conversationId)}/group/requests/${encodeURIComponent(userId)}`, { action });
		return data.conversation;
	},
	async setGroupMemberRole(conversationId, userId, role) {
		const { data } = await customerApi.post(`/messages/conversations/${encodeURIComponent(conversationId)}/group/members/${encodeURIComponent(userId)}/role`, { role });
		return data.conversation;
	},
	async removeGroupMember(conversationId, userId) {
		const { data } = await customerApi.delete(`/messages/conversations/${encodeURIComponent(conversationId)}/group/members/${encodeURIComponent(userId)}`);
		return data.conversation;
	},
	async leaveGroup(conversationId) {
		const { data } = await customerApi.post(`/messages/conversations/${encodeURIComponent(conversationId)}/group/leave`);
		return data;
	},
	async disbandGroup(conversationId) {
		await customerApi.delete(`/messages/conversations/${encodeURIComponent(conversationId)}/group`);
	},
	async pinMessage(conversationId, messageId, unpin = false) {
		const { data } = await customerApi.post(`/messages/conversations/${encodeURIComponent(conversationId)}/messages/${encodeURIComponent(messageId)}/pin`, { unpin });
		return data;
	},
	async deleteDirectMessage(conversationId, messageId, scope = "everyone") {
		const { data } = await customerApi.delete(`/messages/conversations/${encodeURIComponent(conversationId)}/messages/${encodeURIComponent(messageId)}`, { params: { scope } });
		return data;
	},
	async reactDirectMessage(conversationId, messageId, emoji) {
		const { data } = await customerApi.post(`/messages/conversations/${encodeURIComponent(conversationId)}/messages/${encodeURIComponent(messageId)}/react`, { emoji });
		return data;
	},
	async getDirectMessageInfo(conversationId, messageId) {
		const { data } = await customerApi.get(`/messages/conversations/${encodeURIComponent(conversationId)}/messages/${encodeURIComponent(messageId)}/info`);
		return data;
	},
	async updateConversationPreferences(conversationId, payload) {
		const { data } = await customerApi.patch(`/messages/conversations/${encodeURIComponent(conversationId)}/preferences`, payload);
		return data;
	},
	async clearConversation(conversationId) {
		await customerApi.post(`/messages/conversations/${encodeURIComponent(conversationId)}/clear`);
	},
	async deleteConversation(conversationId) {
		await customerApi.delete(`/messages/conversations/${encodeURIComponent(conversationId)}`);
	},
	async markConversationSeen(conversationId) {
		await customerApi.post(`/messages/conversations/${encodeURIComponent(conversationId)}/seen`);
	},
	async getMyTeams(includeArchived = false) {
		const { data } = await customerApi.get("/teams/my", { params: includeArchived ? { includeArchived: "true" } : void 0 });
		return data;
	},
	async createMyTeam(payload) {
		const { data } = await customerApi.post("/teams/my", payload);
		return data;
	},
	async updateTeamDetails(teamId, payload) {
		await customerApi.patch(`/teams/${encodeURIComponent(teamId)}/details`, payload);
	},
	async updateTeamRecruitment(teamId, payload) {
		const { data } = await customerApi.patch(`/teams/${encodeURIComponent(teamId)}/recruitment`, payload);
		return data;
	},
	async saveTeamLineup(teamId, payload) {
		const { data } = await customerApi.put(`/teams/${encodeURIComponent(teamId)}/lineup`, payload);
		return data;
	},
	async addTeamSquadPlayer(teamId, payload) {
		const { data } = await customerApi.post(`/teams/${encodeURIComponent(teamId)}/squad-players`, payload);
		return data;
	},
	async updateTeamSquadPlayer(teamId, playerId, payload) {
		const { data } = await customerApi.patch(`/teams/${encodeURIComponent(teamId)}/squad-players/${encodeURIComponent(playerId)}`, payload);
		return data;
	},
	async deleteTeamSquadPlayer(teamId, playerId) {
		const { data } = await customerApi.delete(`/teams/${encodeURIComponent(teamId)}/squad-players/${encodeURIComponent(playerId)}`);
		return data;
	},
	async archiveTeam(teamId, reason) {
		await customerApi.post(`/teams/${encodeURIComponent(teamId)}/archive`, { ...reason ? { reason } : {} });
	},
	async unarchiveTeam(teamId) {
		await customerApi.post(`/teams/${encodeURIComponent(teamId)}/unarchive`);
	},
	async deleteTeam(teamId, reason) {
		const { data } = await customerApi.post(`/teams/${encodeURIComponent(teamId)}/delete`, { ...reason ? { reason } : {} });
		return data;
	},
	async restoreTeam(teamId) {
		const { data } = await customerApi.post(`/teams/${encodeURIComponent(teamId)}/restore`);
		return data;
	},
	async getTeamRosterManagement(teamId, isLoggedIn) {
		const { data } = await authClientOrPublic(isLoggedIn).get(`/teams/${encodeURIComponent(teamId)}/roster-management`);
		return data;
	},
	async searchTeamInviteCandidates(teamId, q) {
		const { data } = await customerApi.get(`/teams/${encodeURIComponent(teamId)}/invite-candidates`, { params: { q } });
		return data.candidates;
	},
	async inviteUserToTeam(teamId, payload) {
		const { data } = await customerApi.post(`/teams/${encodeURIComponent(teamId)}/invites/user`, payload);
		return data;
	},
	async resendTeamInvite(teamId, inviteId) {
		const { data } = await customerApi.post(`/teams/${encodeURIComponent(teamId)}/invites/${encodeURIComponent(inviteId)}/resend`);
		return data;
	},
	async createTeamInviteLink(teamId, payload) {
		const { data } = await customerApi.post(`/teams/${encodeURIComponent(teamId)}/invites/link`, payload);
		return data.invite;
	},
	async revokeTeamInvite(teamId, inviteId) {
		await customerApi.delete(`/teams/${encodeURIComponent(teamId)}/invites/${encodeURIComponent(inviteId)}`);
	},
	async previewTeamInvite(token, isLoggedIn) {
		const { data } = await authClientOrPublic(isLoggedIn).get(`/team-invites/${encodeURIComponent(token)}`);
		return data;
	},
	async respondToTeamInvite(token, action, viaQr = false) {
		const { data } = await customerApi.post(`/team-invites/${encodeURIComponent(token)}/respond`, {
			action,
			viaQr
		});
		return data;
	},
	async updateTeamMembership(teamId, membershipId, payload) {
		await customerApi.patch(`/teams/${encodeURIComponent(teamId)}/memberships/${encodeURIComponent(membershipId)}`, payload);
	},
	async updateTeamMemberPermissions(teamId, membershipId, permissions) {
		const { data } = await customerApi.patch(`/teams/${encodeURIComponent(teamId)}/memberships/${encodeURIComponent(membershipId)}/permissions`, { permissions });
		return data;
	},
	async transferTeamCaptain(teamId, payload) {
		const { data } = await customerApi.post(`/teams/${encodeURIComponent(teamId)}/transfer-captain`, payload);
		return data;
	},
	async requestToJoinTeam(teamId, message) {
		const { data } = await customerApi.post(`/teams/${encodeURIComponent(teamId)}/join-request`, { ...message?.trim() ? { message: message.trim() } : {} });
		return data;
	},
	async cancelTeamJoinRequest(teamId) {
		await customerApi.delete(`/teams/${encodeURIComponent(teamId)}/join-request`);
	},
	async leaveTeam(teamId, reason) {
		await customerApi.post(`/teams/${encodeURIComponent(teamId)}/leave`, reason !== void 0 ? { reason } : void 0);
	},
	async getTeamActivity(teamId, limit = 40) {
		const { data } = await customerApi.get(`/teams/${encodeURIComponent(teamId)}/activity`, { params: { limit } });
		return data.activities || [];
	},
	async listTeamBlocks(teamId) {
		const { data } = await customerApi.get(`/teams/${encodeURIComponent(teamId)}/blocks`);
		return data.blocks || [];
	},
	async blockTeamUser(teamId, payload) {
		await customerApi.post(`/teams/${encodeURIComponent(teamId)}/blocks`, payload);
	},
	async unblockTeamUser(teamId, userId, reason) {
		await customerApi.delete(`/teams/${encodeURIComponent(teamId)}/blocks/${encodeURIComponent(userId)}`, { data: reason ? { reason } : void 0 });
	},
	async submitContentReport(payload) {
		const { data } = await customerApi.post("/community/reports", payload);
		return data;
	},
	async listAdminSocialReports(params = {}) {
		const { data } = await adminApi.get("/admin/social/reports", { params });
		return data.reports || [];
	},
	async actionAdminSocialReport(reportId, payload) {
		const { data } = await adminApi.post(`/admin/social/reports/${encodeURIComponent(reportId)}/action`, payload);
		return data;
	},
	async listAdminSocialPosts(status = "ALL") {
		const { data } = await adminApi.get("/admin/social/posts", { params: { status } });
		return data.posts || [];
	},
	async deleteAdminSocialPost(postId) {
		await adminApi.delete(`/admin/social/posts/${encodeURIComponent(postId)}`);
	},
	async listAdminSocialHuddles() {
		const { data } = await adminApi.get("/admin/social/huddles");
		return data.huddles || [];
	},
	async deleteAdminSocialHuddle(huddleId) {
		await adminApi.delete(`/admin/social/huddles/${encodeURIComponent(huddleId)}`);
	},
	async reviewAdminSocialPost(postId, payload) {
		const { data } = await adminApi.post(`/admin/social/posts/${encodeURIComponent(postId)}/review`, payload);
		return data;
	}
};
export { communityService_exports as n, communityService as t };
