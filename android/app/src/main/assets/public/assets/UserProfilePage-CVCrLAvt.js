import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react, $r as CirclePlus, An as LayoutList, At as Plus, Cn as LoaderCircle, Kn as Heart, Mt as Play, Ni as Ban, Nn as Layers, Rt as Pencil, Tr as Ellipsis, Vn as ImagePlus, Wr as Clock, _r as Film, a as X, b as UserCheck, bn as Lock, cn as MessageCircle, gr as Flag, h as Users, j as Trash2, jn as LayoutGrid, li as Check, lt as Share2, mi as Camera, ot as ShieldCheck, u as VolumeX, v as UserMinus, xr as Eye, y as UserPlus } from "./icons-vendor-BrH_wgPl.js";
import { d as useParams, r as Link, t as require_jsx_runtime, u as useNavigate } from "./react-vendor-jU9SdhP0.js";
import { n as useInfiniteQuery, t as CommentsSheetModal } from "./CommentsSheetModal-B_zeWhTx.js";
import { n as useQueryClient } from "./QueryClientProvider-DWxwSZOq.js";
import { t as Capacitor } from "./dist-CFkD9yQB.js";
import { t as communityService } from "./communityService-Df31C-LT.js";
import { c as useScrollRestoration, l as authService, t as useAuth } from "./useAuth-GOldhoGN.js";
import { t as reelService } from "./reelService-Bt2W9BTb.js";
import { t as useOutsideClick } from "./useOutsideClick-CMFbZ9ND.js";
import { p as extractApiError } from "./httpClient-DDeKIgOY.js";
import { n as retainCommunityRoom, t as getSocketClient } from "./socketClient-DkPELn5k.js";
import { E as ShareContentModal, Mr as useUndoToast, S as ImageCropEditModal, T as PostCard, b as ReportContentModal, g as MediaLightboxModal, h as PostViewerModal, k as pickNativeImageAsFile, w as player_card_kabaddi_1797860701866_default, x as CreatePostModal, y as usePostsFeedInfiniteQuery } from "./index-DPk2Ckn0.js";
import { a as shareNativeOrWeb } from "./fileAndShareService-YtZAx3M0.js";
import { d as buildUserProfileUrl } from "./shareUrl-DbZ8Pzn8.js";
import { i as normalizeImageFileForUpload } from "./mediaProcessing-BWzO9SPc.js";
import { n as invalidateCachedImageUrl } from "./imageCache-BtfK9BUu.js";
import { t as EditAccountProfileModal } from "./EditAccountProfileModal-DwxlCLwl.js";
import { t as AppImage } from "./AppImage-BqjOXrmq.js";
import { t as VideoThumbnail } from "./VideoThumbnail-DYxrY-8E.js";
import { r as queryKeys, t as CACHE_POLICIES } from "./queryKeys-soaF7rxF.js";
import { t as useViewerScope } from "./useAuthScope-DJGmB7Di.js";
import { i as useUserProfileQuery } from "./useUserQueries-CSlmDIDl.js";
import { n as useLanguage } from "./LanguageContext-Db6ZSFJJ.js";
import { n as useCustomerTheme } from "./CustomerThemeContext-B71lyaxd.js";
import { t as player_card_cricket_1797860700148_default } from "./player_card_cricket_1797860700148-BXYQBQqS.js";
import { n as player_card_volleyball_clean_1797860811151_default, t as player_card_football_clean_1797860812873_default } from "./player_card_football_clean_1797860812873-CstiKYI7.js";
import { t as profile_stadium_banner_1797852696116_default } from "./profile_stadium_banner_1797852696116-DsGV8oZJ.js";
// src/pages/customer/UserProfilePage.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function getDefaultSportBanner(sport) {
	const s = String(sport || "").trim().toLowerCase();
	if (s.includes("kabaddi")) return player_card_kabaddi_1797860701866_default;
	if (s.includes("cricket")) return player_card_cricket_1797860700148_default;
	if (s.includes("football") || s.includes("soccer")) return player_card_football_clean_1797860812873_default;
	if (s.includes("volleyball")) return player_card_volleyball_clean_1797860811151_default;
	return profile_stadium_banner_1797852696116_default;
}
function UserProfilePage() {
	const { username, id } = useParams();
	const identifier = username || id || "";
	const navigate = useNavigate();
	const { customerUser, refreshCustomer, updateCustomerUser } = useAuth();
	const { customerScope } = useViewerScope();
	const queryClient = useQueryClient();
	const { showUndoToast } = useUndoToast();
	const { t } = useLanguage();
	const { isDarkArena } = useCustomerTheme();
	const isLoggedIn = Boolean(customerUser);
	const profileQuery = useUserProfileQuery(identifier, Boolean(identifier));
	const profile = profileQuery.data ?? null;
	const userPostsFilters = (0, import_react.useMemo)(() => ({
		authorId: profile?.id,
		limit: 36
	}), [profile?.id]);
	const postsQuery = usePostsFeedInfiniteQuery(userPostsFilters, Boolean(profile?.canViewContent && profile?.id));
	const userReelsFilters = (0, import_react.useMemo)(() => ({
		authorId: profile?.id || "",
		limit: 36
	}), [profile?.id]);
	const skillsQuery = useInfiniteQuery({
		queryKey: queryKeys.reelsFeed(customerScope, userReelsFilters),
		initialPageParam: null,
		enabled: Boolean(profile?.canViewContent && profile?.id),
		queryFn: ({ pageParam }) => reelService.listReels({
			cursor: pageParam,
			limit: 36,
			authorId: profile.id
		}, isLoggedIn),
		getNextPageParam: (lastPage) => lastPage?.hasMore ? lastPage.nextCursor : void 0,
		staleTime: CACHE_POLICIES.communityFeed.staleTime
	});
	const posts = (0, import_react.useMemo)(() => {
		if (!profile?.canViewContent) return [];
		const pages = postsQuery.data?.pages ?? [];
		const seen = /* @__PURE__ */ new Set();
		const list = [];
		for (const pg of pages) for (const p of pg.posts || []) {
			if (seen.has(p.id)) continue;
			seen.add(p.id);
			list.push(p);
		}
		return list;
	}, [profile?.canViewContent, postsQuery.data]);
	const skills = (0, import_react.useMemo)(() => {
		if (!profile?.canViewContent) return [];
		const pages = skillsQuery.data?.pages ?? [];
		const seen = /* @__PURE__ */ new Set();
		const list = [];
		for (const pg of pages) for (const r of pg.reels || []) {
			if (seen.has(r.id)) continue;
			seen.add(r.id);
			list.push(r);
		}
		return list;
	}, [profile?.canViewContent, skillsQuery.data]);
	const loading = profileQuery.isLoading && !profile || Boolean(profile?.canViewContent && profile?.id) && postsQuery.isLoading && !postsQuery.data;
	const error = profileQuery.isError ? extractApiError(profileQuery.error, "Profile could not be found.") : null;
	const [followBusy, setFollowBusy] = (0, import_react.useState)(false);
	const [menuOpen, setMenuOpen] = (0, import_react.useState)(false);
	const [unfollowSheetOpen, setUnfollowSheetOpen] = (0, import_react.useState)(false);
	const menuRef = (0, import_react.useRef)(null);
	useOutsideClick(menuRef, menuOpen, () => setMenuOpen(false));
	const [listModal, setListModal] = (0, import_react.useState)(null);
	const [listUsers, setListUsers] = (0, import_react.useState)([]);
	const [listTargetFollowsMe, setListTargetFollowsMe] = (0, import_react.useState)(false);
	const [loadingList, setLoadingList] = (0, import_react.useState)(false);
	const [listFollowBusyId, setListFollowBusyId] = (0, import_react.useState)(null);
	const [listRemoveBusyId, setListRemoveBusyId] = (0, import_react.useState)(null);
	const [profileTab, setProfileTab] = (0, import_react.useState)("posts");
	const [viewMode, setViewMode] = (0, import_react.useState)("grid");
	const [creatingPostOpen, setCreatingPostOpen] = (0, import_react.useState)(false);
	const [editingPost, setEditingPost] = (0, import_react.useState)(null);
	const [viewingPostId, setViewingPostId] = (0, import_react.useState)(null);
	const [deleteConfirmPost, setDeleteConfirmPost] = (0, import_react.useState)(null);
	const [deletingPost, setDeletingPost] = (0, import_react.useState)(false);
	const [deleteConfirmReel, setDeleteConfirmReel] = (0, import_react.useState)(null);
	const [deletingReel, setDeletingReel] = (0, import_react.useState)(false);
	const [editProfileOpen, setEditProfileOpen] = (0, import_react.useState)(false);
	const [avatarLightboxOpen, setAvatarLightboxOpen] = (0, import_react.useState)(false);
	const [coverLightboxOpen, setCoverLightboxOpen] = (0, import_react.useState)(false);
	const [pendingCoverFile, setPendingCoverFile] = (0, import_react.useState)(null);
	const [uploadingCover, setUploadingCover] = (0, import_react.useState)(false);
	const [coverMenuOpen, setCoverMenuOpen] = (0, import_react.useState)(false);
	const coverMenuRef = (0, import_react.useRef)(null);
	useOutsideClick(coverMenuRef, coverMenuOpen, () => setCoverMenuOpen(false));
	const [commentsPost, setCommentsPost] = (0, import_react.useState)(null);
	const [sharingPost, setSharingPost] = (0, import_react.useState)(null);
	const [reportTarget, setReportTarget] = (0, import_react.useState)(null);
	const [toastMsg, setToastMsg] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		setProfileTab("posts");
	}, [identifier]);
	useScrollRestoration(`user-profile-${identifier}-${profileTab}-${viewMode}`, { ready: !loading });
	function showToast(msg) {
		setToastMsg(msg);
		window.setTimeout(() => setToastMsg((c) => c === msg ? null : c), 2500);
	}
	const setProfile = (0, import_react.useCallback)((updater) => {
		if (!identifier) return;
		queryClient.setQueryData(queryKeys.userProfile(identifier, customerScope), (curr) => updater(curr ?? null) ?? void 0);
	}, [
		queryClient,
		identifier,
		customerScope
	]);
	const setPosts = (0, import_react.useCallback)((updater) => {
		if (!profile?.id) return;
		const key = queryKeys.postsFeed(customerScope, userPostsFilters);
		queryClient.setQueryData(key, (curr) => {
			if (!curr?.pages || curr.pages.length === 0) return curr;
			const nextPosts = updater(curr.pages.flatMap((pg) => pg.posts || []));
			const [first, ...rest] = curr.pages;
			return {
				...curr,
				pages: [{
					...first,
					posts: nextPosts
				}, ...rest.map((pg) => ({
					...pg,
					posts: []
				}))]
			};
		});
	}, [
		queryClient,
		customerScope,
		userPostsFilters,
		profile?.id
	]);
	const loadProfile = (0, import_react.useCallback)(async () => {
		if (!identifier) return;
		await queryClient.invalidateQueries({ queryKey: queryKeys.userProfile(identifier, customerScope) });
		if (profile?.id) await Promise.all([queryClient.invalidateQueries({ queryKey: queryKeys.postsFeed(customerScope, {
			authorId: profile.id,
			limit: 36
		}) }), queryClient.invalidateQueries({ queryKey: queryKeys.reelsFeed(customerScope, {
			authorId: profile.id,
			limit: 36
		}) })]);
	}, [
		identifier,
		customerScope,
		queryClient,
		profile?.id
	]);
	(0, import_react.useEffect)(() => retainCommunityRoom(), []);
	const invalidateFollowCaches = (0, import_react.useCallback)(() => {
		queryClient.invalidateQueries({ queryKey: ["userProfile"] });
		queryClient.invalidateQueries({ queryKey: queryKeys.communityRoot });
		queryClient.invalidateQueries({ queryKey: queryKeys.reelsRoot });
		queryClient.invalidateQueries({ queryKey: queryKeys.followingFeed(customerScope) });
		refreshCustomer();
	}, [
		queryClient,
		customerScope,
		refreshCustomer
	]);
	(0, import_react.useEffect)(() => {
		const socket = getSocketClient();
		const onFollowChanged = (payload) => {
			if (!payload) return;
			const targetId = payload.targetUserId || payload.followingUserId || "";
			const followerId = payload.followerUserId || "";
			const nextStatus = payload.followStatus || (payload.following ? "ACCEPTED" : "NONE");
			const isAccepted = nextStatus === "ACCEPTED";
			setProfile((prev) => {
				if (!prev) return prev;
				let next = prev;
				if (targetId === prev.id) {
					const updatedCount = typeof payload.targetFollowersCount === "number" ? payload.targetFollowersCount : prev.followersCount;
					if (customerUser && followerId === customerUser.id) next = {
						...next,
						followStatus: nextStatus,
						isMutual: isAccepted && next.followsMe,
						followersCount: updatedCount
					};
					else next = {
						...next,
						followersCount: updatedCount
					};
				}
				if (followerId === prev.id) {
					const updatedFollowingCount = typeof payload.followerFollowingCount === "number" ? payload.followerFollowingCount : prev.followingCount;
					if (customerUser && targetId === customerUser.id) {
						next = {
							...next,
							followsMe: isAccepted,
							isMutual: next.followStatus === "ACCEPTED" && isAccepted,
							followingCount: updatedFollowingCount
						};
						setListTargetFollowsMe(isAccepted);
					} else next = {
						...next,
						followingCount: updatedFollowingCount
					};
				}
				return next;
			});
			if (customerUser && followerId === customerUser.id && targetId) {
				setPosts((prev) => prev.map((p) => p.authorUserId === targetId && p.author ? {
					...p,
					author: {
						...p.author,
						isFollowedByMe: isAccepted
					}
				} : p));
				setListUsers((prev) => prev.map((u) => u.id === targetId ? {
					...u,
					followStatus: nextStatus,
					isFollowedByMe: isAccepted,
					isMutual: isAccepted && Boolean(u.followsMe)
				} : u));
			}
			if (profile?.isSelf && listModal === "followers" && targetId === profile.id && followerId && !isAccepted) setListUsers((prev) => prev.filter((u) => u.id !== followerId));
			if (profile && targetId === profile.id && customerUser?.id === followerId && (isAccepted && !profile.canViewContent || !isAccepted && profile.isPrivateProfile && !profile.isSelf)) loadProfile();
		};
		socket.on("community:follow-changed", onFollowChanged);
		return () => {
			socket.off("community:follow-changed", onFollowChanged);
		};
	}, [
		customerUser?.id,
		profile?.id,
		profile?.isSelf,
		profile?.isPrivateProfile,
		profile?.canViewContent,
		listModal,
		loadProfile,
		setProfile,
		setPosts
	]);
	async function handleFollowToggle(skipConfirm = false) {
		if (!profile) return;
		if (!customerUser) {
			navigate("/login");
			return;
		}
		if (!skipConfirm && profile.followStatus === "ACCEPTED") {
			setUnfollowSheetOpen(true);
			return;
		}
		setUnfollowSheetOpen(false);
		setFollowBusy(true);
		try {
			const res = await communityService.toggleFollowUser(profile.id);
			const isFollowingNow = res.followStatus === "ACCEPTED";
			setProfile((prev) => prev ? {
				...prev,
				followStatus: res.followStatus,
				followsMe: res.followsMe ?? prev.followsMe,
				isMutual: res.isMutual ?? false,
				followersCount: res.followersCount
			} : prev);
			setPosts((prev) => prev.map((p) => p.author ? {
				...p,
				author: {
					...p.author,
					isFollowedByMe: isFollowingNow
				}
			} : p));
			invalidateFollowCaches();
			if (res.followStatus === "ACCEPTED" && !profile.canViewContent) loadProfile();
			if (res.followStatus === "NONE") showToast(`Unfollowed ${profile.username ? `@${profile.username}` : profile.name}.`);
			else if (res.followStatus === "PENDING") showToast("Follow request sent.");
			else showToast(`Following ${profile.username ? `@${profile.username}` : profile.name}.`);
		} catch (err) {
			showToast(extractApiError(err, "Unable to update follow status."));
		} finally {
			setFollowBusy(false);
		}
	}
	async function handleToggleListUserFollow(targetUser) {
		if (!customerUser) {
			navigate("/login");
			return;
		}
		const wasAccepted = targetUser.followStatus === "ACCEPTED" || Boolean(targetUser.isFollowedByMe);
		setListFollowBusyId(targetUser.id);
		try {
			const res = await communityService.toggleFollowUser(targetUser.id);
			const isNowFollowing = res.followStatus === "ACCEPTED";
			setListUsers((prev) => {
				const nextList = prev.map((u) => u.id === targetUser.id ? {
					...u,
					followStatus: res.followStatus,
					isFollowedByMe: isNowFollowing,
					followsMe: res.followsMe ?? u.followsMe,
					isMutual: isNowFollowing && Boolean(res.followsMe ?? u.followsMe)
				} : u);
				if (profile?.id && listModal) queryClient.setQueryData(queryKeys.followList(listModal, profile.id, customerScope), listModal === "following" ? {
					users: nextList,
					targetFollowsMe: listTargetFollowsMe
				} : nextList);
				return nextList;
			});
			if (profile?.isSelf && listModal === "following" && wasAccepted !== isNowFollowing) setProfile((prev) => prev ? {
				...prev,
				followingCount: Math.max(0, prev.followingCount + (isNowFollowing ? 1 : -1))
			} : prev);
			invalidateFollowCaches();
			if (res.followStatus === "NONE") showToast(`Unfollowed ${targetUser.username ? `@${targetUser.username}` : targetUser.name}.`);
			else if (res.followStatus === "PENDING") showToast("Follow request sent.");
		} catch (err) {
			showToast(extractApiError(err, "Unable to update follow status."));
		} finally {
			setListFollowBusyId(null);
		}
	}
	async function handleRemoveFollower(followerUser) {
		if (!customerUser || !profile?.isSelf) return;
		setListRemoveBusyId(followerUser.id);
		try {
			const res = await communityService.removeFollower(followerUser.id);
			setListUsers((prev) => {
				const nextList = prev.filter((u) => u.id !== followerUser.id);
				queryClient.setQueryData(queryKeys.followList("followers", profile.id, customerScope), nextList);
				return nextList;
			});
			setProfile((prev) => prev ? {
				...prev,
				followersCount: res.followersCount
			} : prev);
			invalidateFollowCaches();
			showToast(`Removed ${followerUser.username ? `@${followerUser.username}` : followerUser.name} from followers.`);
		} catch (err) {
			showToast(extractApiError(err, "Unable to remove follower."));
		} finally {
			setListRemoveBusyId(null);
		}
	}
	async function handleBlockToggle() {
		if (!profile || !customerUser) return;
		setMenuOpen(false);
		try {
			showToast((await communityService.toggleBlockUser(profile.id)).blocked ? "User blocked." : "User unblocked.");
			loadProfile();
		} catch (err) {
			showToast(extractApiError(err, "Failed to update block setting."));
		}
	}
	async function handleMuteToggle() {
		if (!profile || !customerUser) return;
		setMenuOpen(false);
		try {
			const res = await communityService.toggleMuteUser(profile.id);
			setProfile((prev) => prev ? {
				...prev,
				isMutedByMe: res.muted
			} : prev);
			showToast(res.muted ? "Updates muted." : "Updates unmuted.");
		} catch (err) {
			showToast(extractApiError(err, "Failed to update mute setting."));
		}
	}
	async function openFollowList(kind) {
		if (!profile || !profile.canViewContent) return;
		setListModal(kind);
		const cacheKey = queryKeys.followList(kind, profile.id, customerScope);
		if (kind === "followers") {
			const cached = queryClient.getQueryData(cacheKey);
			if (Array.isArray(cached)) setListUsers(cached);
			setListTargetFollowsMe(false);
			setLoadingList(!Array.isArray(cached));
			try {
				const list = await queryClient.fetchQuery({
					queryKey: cacheKey,
					queryFn: () => communityService.listFollowers(profile.id, isLoggedIn),
					staleTime: 0,
					gcTime: CACHE_POLICIES.userProfile.gcTime
				});
				setListUsers(list);
			} catch {
				if (!Array.isArray(cached)) setListUsers([]);
			} finally {
				setLoadingList(false);
			}
			return;
		}
		const cached = queryClient.getQueryData(cacheKey);
		if (cached && Array.isArray(cached.users)) {
			setListUsers(cached.users);
			setListTargetFollowsMe(Boolean(cached.targetFollowsMe));
		} else setListTargetFollowsMe(Boolean(!profile.isSelf && profile.followsMe));
		setLoadingList(!(cached && Array.isArray(cached.users)));
		try {
			const result = await queryClient.fetchQuery({
				queryKey: cacheKey,
				queryFn: () => communityService.listFollowingWithMeta(profile.id, isLoggedIn),
				staleTime: 0,
				gcTime: CACHE_POLICIES.userProfile.gcTime
			});
			setListUsers(result.users);
			setListTargetFollowsMe(result.targetFollowsMe);
		} catch {
			if (!(cached && Array.isArray(cached.users))) setListUsers([]);
		} finally {
			setLoadingList(false);
		}
	}
	async function handleToggleLike(postId) {
		if (!customerUser) {
			showToast("Please sign in to like updates.");
			return;
		}
		const res = await communityService.toggleLike(postId).catch(() => null);
		if (res) setPosts((prev) => prev.map((p) => p.id === postId ? {
			...p,
			likedByMe: res.liked,
			likesCount: res.likesCount
		} : p));
	}
	async function handleToggleBookmark(postId) {
		if (!customerUser) {
			showToast("Please sign in to save updates.");
			return;
		}
		const res = await communityService.toggleBookmark(postId).catch(() => null);
		if (res) {
			setPosts((prev) => prev.map((p) => p.id === postId ? {
				...p,
				bookmarkedByMe: res.bookmarked,
				bookmarksCount: res.bookmarksCount
			} : p));
			queryClient.invalidateQueries({ queryKey: ["savedHub"] });
			if (!res.bookmarked) showUndoToast({
				message: "Removed from bookmarks.",
				onUndo: async () => {
					await handleToggleBookmark(postId);
				}
			});
		}
	}
	function handleShare(post) {
		setSharingPost(post);
	}
	async function handleConfirmDeletePost() {
		if (!deleteConfirmPost) return;
		setDeletingPost(true);
		try {
			await communityService.deletePost(deleteConfirmPost.id);
			const deletedId = deleteConfirmPost.id;
			setPosts((prev) => prev.filter((p) => p.id !== deletedId));
			setProfile((prev) => prev ? {
				...prev,
				postsCount: Math.max(0, prev.postsCount - 1)
			} : prev);
			queryClient.invalidateQueries({ queryKey: queryKeys.communityRoot });
			if (viewingPostId === deletedId) setViewingPostId(null);
			setDeleteConfirmPost(null);
			showToast("Post deleted.");
		} catch (err) {
			showToast(extractApiError(err, "Unable to delete post."));
		} finally {
			setDeletingPost(false);
		}
	}
	async function handleConfirmDeleteReel() {
		if (!deleteConfirmReel) return;
		setDeletingReel(true);
		try {
			const deletedId = deleteConfirmReel.id;
			await reelService.deleteReel(deletedId);
			if (profile?.id) {
				const key = queryKeys.reelsFeed(customerScope, userReelsFilters);
				queryClient.setQueryData(key, (curr) => {
					if (!curr?.pages) return curr;
					return {
						...curr,
						pages: curr.pages.map((pg) => ({
							...pg,
							reels: (pg.reels || []).filter((r) => r.id !== deletedId)
						}))
					};
				});
			}
			setProfile((prev) => prev ? {
				...prev,
				skillsCount: Math.max(0, (prev.skillsCount ?? skills.length) - 1)
			} : prev);
			queryClient.invalidateQueries({ queryKey: queryKeys.reelsRoot });
			setDeleteConfirmReel(null);
			showToast("Skill video deleted.");
		} catch (err) {
			showToast(extractApiError(err, "Unable to delete Skill video."));
		} finally {
			setDeletingReel(false);
		}
	}
	async function handleShareProfile() {
		if (!profile) return;
		const url = buildUserProfileUrl(profile.username, profile.id);
		if (await shareNativeOrWeb({
			title: `${profile.name} on MaidanLive`,
			text: `Follow ${profile.name} on MaidanLive`,
			url
		}) === "copied") showToast("Profile link copied.");
	}
	function handleCoverFileInput(e) {
		const file = e.target.files?.[0];
		e.target.value = "";
		setCoverMenuOpen(false);
		if (!file) return;
		setPendingCoverFile(file);
	}
	async function handleNativeCoverPick(source) {
		setCoverMenuOpen(false);
		try {
			const file = await pickNativeImageAsFile({
				source,
				quality: 90,
				fileNamePrefix: "cover"
			});
			if (file) setPendingCoverFile(file);
		} catch (err) {
			showToast(err instanceof Error ? err.message : "Unable to access camera or gallery.");
		}
	}
	async function handleSaveCroppedCover(file) {
		if (!profile?.isSelf) return;
		setUploadingCover(true);
		try {
			const prevCoverUrl = profile.coverPhotoUrl || "";
			const normalized = await normalizeImageFileForUpload(file, 1600, .9);
			const uploaded = await communityService.uploadMedia(normalized, "avatar");
			const updatedUser = await authService.updateCustomerProfile({ coverPhotoUrl: uploaded.url });
			if (prevCoverUrl && prevCoverUrl !== updatedUser.coverPhotoUrl) invalidateCachedImageUrl(prevCoverUrl);
			updateCustomerUser(updatedUser);
			setProfile((prev) => prev ? {
				...prev,
				coverPhotoUrl: updatedUser.coverPhotoUrl || uploaded.url
			} : prev);
			queryClient.invalidateQueries({ queryKey: ["userProfile"] });
			showToast("Cover photo updated.");
		} catch (err) {
			showToast(extractApiError(err, "Failed to upload cover photo."));
		} finally {
			setUploadingCover(false);
		}
	}
	async function handleRemoveCoverPhoto() {
		if (!profile?.isSelf) return;
		setCoverMenuOpen(false);
		setUploadingCover(true);
		try {
			const prevCoverUrl = profile.coverPhotoUrl || "";
			const updatedUser = await authService.updateCustomerProfile({ coverPhotoUrl: "" });
			if (prevCoverUrl) invalidateCachedImageUrl(prevCoverUrl);
			updateCustomerUser(updatedUser);
			setProfile((prev) => prev ? {
				...prev,
				coverPhotoUrl: ""
			} : prev);
			queryClient.invalidateQueries({ queryKey: ["userProfile"] });
			showToast("Cover photo reset.");
		} catch (err) {
			showToast(extractApiError(err, "Failed to remove cover photo."));
		} finally {
			setUploadingCover(false);
		}
	}
	if (loading) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "max-w-3xl mx-auto px-4 py-16 flex justify-center",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-7 h-7 animate-spin text-[#FF6B00]" })
	});
	if (error || !profile) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "max-w-xl mx-auto px-4 py-12 text-center space-y-4",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "bg-white border border-slate-200 rounded-2xl p-8 space-y-3 shadow-sm",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "font-display text-lg font-bold text-slate-900",
				children: error || "Member Not Found"
			})
		})
	});
	const hasCustomCover = Boolean(profile.coverPhotoUrl);
	const displaySport = profile.favoriteSport || profile.linkedPlayerProfile?.sportType || profile.teams?.[0]?.sportType || "";
	const bannerImageSrc = hasCustomCover ? profile.coverPhotoUrl : getDefaultSportBanner(displaySport);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "relative w-full max-w-3xl mx-auto px-3 sm:px-5 py-3 sm:py-5 space-y-3.5 sm:space-y-4 pb-24",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: `rounded-[24px] overflow-hidden border shadow-[0_10px_30px_rgba(15,23,42,0.08)] ${isDarkArena ? "bg-[#0F172A] border-slate-800" : "bg-white border-slate-200/80"}`,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "relative",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative h-[168px] sm:h-[205px] w-full overflow-hidden bg-[#0A1633]",
						children: [
							hasCustomCover ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppImage, {
								src: bannerImageSrc,
								alt: `${profile.name} cover`,
								variant: "banner",
								maxWidth: 1280,
								showSkeleton: false,
								loading: "eager",
								className: "w-full h-full",
								imgClassName: "w-full h-full object-cover object-center",
								fallbackClassName: "bg-[#0A1633]"
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
								src: bannerImageSrc,
								alt: "",
								"aria-hidden": "true",
								className: "w-full h-full object-cover object-center opacity-85"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								"aria-hidden": "true",
								className: "pointer-events-none absolute inset-0 bg-gradient-to-r from-[#071127]/90 via-[#0C1B3D]/55 to-[#071127]/40"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								"aria-hidden": "true",
								className: "pointer-events-none absolute inset-0 bg-gradient-to-t from-[#060E22]/95 via-transparent to-[#060E22]/25"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								"aria-hidden": "true",
								className: "pointer-events-none absolute -bottom-10 right-6 w-56 h-24 rotate-[-16deg] bg-gradient-to-r from-transparent via-[#FF6B00]/30 to-[#FF8A1F]/45 blur-xl"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "absolute left-[112px] sm:left-[132px] right-4 bottom-3.5 sm:bottom-4 z-10 min-w-0 space-y-1",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-1.5 min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
											className: "font-display text-lg sm:text-2xl font-extrabold text-white tracking-tight truncate drop-shadow-sm leading-tight",
											children: profile.name
										}), profile.isPrivateProfile && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, {
											className: "w-3.5 h-3.5 text-white/80 shrink-0",
											"aria-label": "Private profile"
										})]
									}),
									profile.username && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-xs sm:text-sm font-medium text-slate-200/90 truncate leading-none",
										children: ["@", profile.username]
									}),
									displaySport && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "pt-1",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FFF4E8] text-[#EA580C] text-[11px] font-bold shadow-xs",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "w-3 h-3 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: displaySport })]
										})
									})
								]
							}),
							profile.isSelf && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								ref: coverMenuRef,
								className: "absolute top-2.5 right-2.5 sm:top-3 sm:right-3 z-20",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: uploadingCover,
									onClick: () => setCoverMenuOpen((v) => !v),
									"aria-label": "Edit cover photo",
									className: "inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-slate-950/55 hover:bg-slate-950/75 text-white text-[11px] font-bold border border-white/25 backdrop-blur-md transition-all active:scale-[.96] disabled:opacity-60 cursor-pointer",
									children: [uploadingCover ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3.5 h-3.5 animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "hidden sm:inline",
										children: hasCustomCover ? "Edit Cover" : "Add Cover"
									})]
								}), coverMenuOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "absolute right-0 top-full mt-1.5 w-44 rounded-xl bg-white border border-slate-200 shadow-2xl py-1 text-xs font-semibold text-slate-800 overflow-hidden z-30",
									children: [Capacitor.isNativePlatform() ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => void handleNativeCoverPick("CAMERA"),
										className: "w-full px-3 py-2 text-left hover:bg-slate-50 flex items-center gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, { className: "w-3.5 h-3.5 text-[#FF6B00]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Take Cover Photo" })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => void handleNativeCoverPick("PHOTOS"),
										className: "w-full px-3 py-2 text-left hover:bg-slate-50 flex items-center gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ImagePlus, { className: "w-3.5 h-3.5 text-[#FF6B00]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Choose from Gallery" })]
									})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "w-full px-3 py-2 text-left hover:bg-slate-50 flex items-center gap-2 cursor-pointer",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ImagePlus, { className: "w-3.5 h-3.5 text-[#FF6B00]" }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: hasCustomCover ? "Upload New Cover" : "Upload Cover Photo" }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "file",
												accept: "image/*",
												onChange: handleCoverFileInput,
												className: "hidden"
											})
										]
									}), hasCustomCover && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => {
											setCoverMenuOpen(false);
											setCoverLightboxOpen(true);
										},
										className: "w-full px-3 py-2 text-left hover:bg-slate-50 flex items-center gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-3.5 h-3.5 text-slate-500" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "View Cover" })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => void handleRemoveCoverPhoto(),
										className: "w-full px-3 py-2 text-left text-red-600 hover:bg-red-50 flex items-center gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Reset to Default" })]
									})] })]
								})]
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "absolute left-4 sm:left-5 -bottom-7 sm:-bottom-8 z-20",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "relative",
							children: [profile.avatarUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setAvatarLightboxOpen(true),
								"aria-label": "View profile photo",
								title: "View profile photo",
								className: `w-[84px] h-[84px] sm:w-[98px] sm:h-[98px] rounded-[20px] overflow-hidden border-[3.5px] shadow-[0_8px_22px_rgba(15,23,42,0.22)] hover:opacity-95 focus:outline-none focus:ring-2 focus:ring-[#FF6B00] transition ${isDarkArena ? "border-[#0F172A] bg-[#0A1428]" : "border-white bg-[#0A1428]"}`,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppImage, {
									src: profile.avatarUrl,
									name: profile.name,
									alt: profile.name,
									variant: "avatar",
									maxWidth: 240,
									showSkeleton: false,
									loading: "eager",
									className: "w-full h-full font-display text-3xl font-extrabold",
									fallbackClassName: "bg-[#0A1428] text-white"
								})
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: `w-[84px] h-[84px] sm:w-[98px] sm:h-[98px] rounded-[20px] border-[3.5px] shadow-[0_8px_22px_rgba(15,23,42,0.22)] flex items-center justify-center bg-[#0A1428] ${isDarkArena ? "border-[#0F172A]" : "border-white"}`,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-display text-3xl sm:text-4xl font-extrabold text-white select-none",
									children: (profile.name || "M").trim().charAt(0).toUpperCase()
								})
							}), profile.isSelf && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setEditProfileOpen(true),
								"aria-label": "Change profile photo",
								className: `w-7 h-7 rounded-full bg-[#FF6B00] hover:bg-[#EA580C] text-white border-2 flex items-center justify-center shadow-md absolute -bottom-1 -right-1 transition-all active:scale-[.94] cursor-pointer ${isDarkArena ? "border-[#0F172A]" : "border-white"}`,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, { className: "w-3.5 h-3.5" })
							})]
						})
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "px-4 sm:px-5 pt-10 sm:pt-11 pb-4 sm:pb-5 space-y-3.5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-2 flex-wrap",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex items-center gap-1.5 min-w-0",
								children: profile.isSelf ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "px-3 py-1 rounded-full bg-[#FFF4E8] border border-orange-200/80 text-[11px] font-bold text-[#EA580C]",
									children: "My Profile"
								}) : profile.isMutual ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-bold text-emerald-700",
									children: t("follow.mutual", "Mutual")
								}) : profile.followsMe ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `px-3 py-1 rounded-full text-[11px] font-semibold border ${isDarkArena ? "bg-slate-800 border-slate-700 text-slate-200" : "bg-slate-100 border-slate-200 text-slate-600"}`,
									children: t("follow.followsYou", "Follows you")
								}) : isLoggedIn && !profile.isBlockedByMe && !profile.hasBlockedMe ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `px-3 py-1 rounded-full text-[11px] font-semibold border ${isDarkArena ? "bg-slate-800 border-slate-700 text-slate-300" : "bg-slate-100 border-slate-200 text-slate-500"}`,
									children: t("follow.notFollowingYou", "Not following you")
								}) : null
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex items-center gap-1.5 shrink-0 flex-nowrap ml-auto",
								children: profile.isSelf ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setEditProfileOpen(true),
									className: `min-h-[38px] px-3.5 rounded-full border text-xs font-bold inline-flex items-center gap-1.5 active:scale-[.96] transition-all cursor-pointer ${isDarkArena ? "border-slate-700 bg-slate-800 text-slate-100 hover:bg-slate-700" : "border-slate-200 bg-white text-slate-800 hover:bg-slate-50"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pencil, { className: "w-3.5 h-3.5 text-[#FF6B00]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Edit Profile" })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: handleShareProfile,
									"aria-label": "Share profile",
									title: "Share profile",
									className: `w-[38px] h-[38px] rounded-xl border inline-flex items-center justify-center shrink-0 active:scale-[.95] transition-all cursor-pointer ${isDarkArena ? "border-slate-700 bg-slate-800 text-[#FF8A1F] hover:bg-slate-700" : "border-orange-200 bg-white text-[#EA580C] hover:bg-orange-50"}`,
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Share2, { className: "w-4 h-4" })
								})] }) : profile.isBlockedByMe ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: handleBlockToggle,
									className: "min-h-[38px] px-4 rounded-full bg-slate-900 text-white text-xs font-bold whitespace-nowrap active:scale-[.97] transition-all",
									children: "Unblock User"
								}) : !profile.hasBlockedMe ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: followBusy,
										onClick: () => handleFollowToggle(false),
										className: `min-h-[38px] px-4 rounded-full text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all active:scale-[.97] cursor-pointer ${profile.followStatus === "ACCEPTED" ? isDarkArena ? "border border-slate-700 bg-slate-800 text-slate-100 hover:bg-slate-700" : "border border-slate-200 bg-white text-slate-800 hover:bg-slate-50" : profile.followStatus === "PENDING" ? "border border-amber-300 bg-amber-50 text-amber-800" : "bg-gradient-to-r from-[#FF6B00] to-[#EA580C] text-white shadow-md shadow-orange-600/25"}`,
										children: profile.followStatus === "ACCEPTED" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserCheck, { className: "w-3.5 h-3.5 text-emerald-600 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("follow.following", "Following") })] }) : profile.followStatus === "PENDING" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "w-3.5 h-3.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("follow.requested", "Requested") })] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserPlus, { className: "w-3.5 h-3.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: profile.followsMe ? t("follow.followBack", "Follow Back") : t("follow.follow", "Follow") })] })
									}),
									customerUser && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										"aria-label": "Message",
										title: "Message",
										onClick: () => navigate(`/messages?userId=${encodeURIComponent(profile.id)}`),
										className: `w-[38px] h-[38px] rounded-xl border inline-flex items-center justify-center shrink-0 active:scale-[.96] transition-all cursor-pointer ${isDarkArena ? "border-slate-700 bg-slate-800 hover:bg-slate-700" : "border-slate-200 bg-white hover:bg-slate-50"}`,
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, { className: "w-4 h-4 text-[#FF6B00]" })
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: handleShareProfile,
										"aria-label": "Share profile",
										title: "Share profile",
										className: `w-[38px] h-[38px] rounded-xl border inline-flex items-center justify-center shrink-0 active:scale-[.96] transition-all cursor-pointer ${isDarkArena ? "border-slate-700 bg-slate-800 hover:bg-slate-700" : "border-slate-200 bg-white hover:bg-slate-50"}`,
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Share2, { className: "w-4 h-4 text-[#FF6B00]" })
									}),
									customerUser && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										ref: menuRef,
										className: "relative shrink-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => setMenuOpen((p) => !p),
											"aria-label": "More user actions",
											className: `w-[38px] h-[38px] rounded-xl border flex items-center justify-center active:scale-[.96] transition-all cursor-pointer ${isDarkArena ? "border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700" : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"}`,
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ellipsis, { className: "w-4 h-4" })
										}), menuOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "absolute right-0 top-full mt-1 w-44 bg-white border border-slate-200 rounded-xl shadow-xl py-1 z-40 text-xs font-semibold",
											children: [
												profile.followStatus === "ACCEPTED" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													onClick: () => {
														setMenuOpen(false);
														setUnfollowSheetOpen(true);
													},
													className: "w-full px-3 py-2 text-left text-red-600 hover:bg-red-50 flex items-center gap-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserMinus, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Unfollow" })]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													onClick: handleMuteToggle,
													className: "w-full px-3 py-2 text-left text-slate-700 hover:bg-slate-50 flex items-center gap-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(VolumeX, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: profile.isMutedByMe ? "Unmute Updates" : "Mute Updates" })]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													onClick: handleBlockToggle,
													className: "w-full px-3 py-2 text-left text-red-600 hover:bg-red-50 flex items-center gap-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ban, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Block Account" })]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													onClick: () => {
														setMenuOpen(false);
														setReportTarget({
															targetType: "user",
															targetId: profile.id,
															label: "Account"
														});
													},
													className: "w-full px-3 py-2 text-left text-red-600 hover:bg-red-50 flex items-center gap-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Flag, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Report Account" })]
												})
											]
										})]
									})
								] }) : null
							})]
						}),
						profile.bio && !profile.hasBlockedMe && !profile.isBlockedByMe && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: `text-xs sm:text-sm whitespace-pre-line leading-relaxed ${isDarkArena ? "text-slate-300" : "text-slate-700"}`,
							children: profile.bio
						}),
						!profile.hasBlockedMe && !profile.isBlockedByMe && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-4 gap-2 text-center",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: !profile.canViewContent,
									onClick: () => setProfileTab("posts"),
									className: `py-2.5 px-1 rounded-2xl border transition-all active:scale-[.97] disabled:opacity-70 cursor-pointer ${profileTab === "posts" ? isDarkArena ? "bg-orange-500/15 border-orange-500/40" : "bg-[#FFF5EC] border-[#FCD9BC]" : isDarkArena ? "bg-slate-800/70 border-slate-700/80 hover:bg-slate-800" : "bg-[#F8FAFC] border-slate-100 hover:bg-slate-100"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: `font-display text-lg font-extrabold leading-tight tabular-nums ${isDarkArena ? "text-white" : "text-slate-900"}`,
										children: profile.postsCount
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: `text-[11px] font-semibold mt-0.5 ${profileTab === "posts" ? "text-[#EA580C]" : isDarkArena ? "text-slate-400" : "text-slate-500"}`,
										children: "Posts"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: !profile.canViewContent,
									onClick: () => setProfileTab("skills"),
									className: `py-2.5 px-1 rounded-2xl border transition-all active:scale-[.97] disabled:opacity-70 cursor-pointer ${profileTab === "skills" ? isDarkArena ? "bg-orange-500/15 border-orange-500/40" : "bg-[#FFF5EC] border-[#FCD9BC]" : isDarkArena ? "bg-slate-800/70 border-slate-700/80 hover:bg-slate-800" : "bg-[#F8FAFC] border-slate-100 hover:bg-slate-100"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: `font-display text-lg font-extrabold leading-tight tabular-nums ${isDarkArena ? "text-white" : "text-slate-900"}`,
										children: profile.skillsCount ?? skills.length
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: `text-[11px] font-semibold mt-0.5 ${profileTab === "skills" ? "text-[#EA580C]" : isDarkArena ? "text-slate-400" : "text-slate-500"}`,
										children: "Skills"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: !profile.canViewContent,
									onClick: () => openFollowList("followers"),
									className: `py-2.5 px-1 rounded-2xl border transition-all active:scale-[.97] disabled:opacity-70 cursor-pointer ${isDarkArena ? "bg-slate-800/70 border-slate-700/80 hover:bg-slate-800" : "bg-[#F8FAFC] border-slate-100 hover:bg-slate-100"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: `font-display text-lg font-extrabold leading-tight tabular-nums ${isDarkArena ? "text-white" : "text-slate-900"}`,
										children: profile.followersCount
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: `text-[11px] font-semibold mt-0.5 ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
										children: "Followers"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									disabled: !profile.canViewContent,
									onClick: () => openFollowList("following"),
									className: `py-2.5 px-1 rounded-2xl border transition-all active:scale-[.97] disabled:opacity-70 cursor-pointer ${isDarkArena ? "bg-slate-800/70 border-slate-700/80 hover:bg-slate-800" : "bg-[#F8FAFC] border-slate-100 hover:bg-slate-100"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: `font-display text-lg font-extrabold leading-tight tabular-nums ${isDarkArena ? "text-white" : "text-slate-900"}`,
										children: profile.followingCount
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: `text-[11px] font-semibold mt-0.5 ${isDarkArena ? "text-slate-400" : "text-slate-500"}`,
										children: "Following"
									})]
								})
							]
						}),
						profile.canViewContent && profile.linkedPlayerProfile && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: profile.linkedPlayerProfile.uniquePlayerId ? `/players/id/${encodeURIComponent(profile.linkedPlayerProfile.uniquePlayerId)}` : `/players/${profile.linkedPlayerProfile.id}`,
							className: `flex items-center justify-between gap-3 px-3.5 py-3 rounded-2xl border transition-colors ${isDarkArena ? "bg-emerald-950/50 border-emerald-700/60 hover:bg-emerald-950/70" : "bg-[#ECFDF5] border-[#BBEFD7] hover:bg-[#E1FAEE]"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2.5 min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "w-9 h-9 rounded-xl bg-emerald-500/15 flex items-center justify-center shrink-0",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "w-5 h-5 text-emerald-600" })
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: `text-xs sm:text-sm font-extrabold truncate ${isDarkArena ? "text-emerald-200" : "text-[#065F46]"}`,
										children: ["Verified Player · ", profile.linkedPlayerProfile.fullName]
									}), profile.linkedPlayerProfile.uniquePlayerId && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: `text-[11px] font-mono font-semibold ${isDarkArena ? "text-emerald-400" : "text-[#047857]"}`,
										children: ["ID: ", profile.linkedPlayerProfile.uniquePlayerId]
									})]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "px-3 py-1 rounded-full bg-emerald-600 text-white text-xs font-bold shrink-0 shadow-xs",
								children: "View →"
							})]
						}),
						profile.canViewContent && profile.teams.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2 pt-0.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: `text-[11px] font-bold uppercase tracking-wider ${isDarkArena ? "text-slate-400" : "text-slate-400"}`,
								children: "Teams"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex flex-wrap gap-1.5",
								children: profile.teams.map((tm) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
									to: `/teams/${tm.id}`,
									className: `px-3 py-1.5 rounded-full border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${isDarkArena ? "border-slate-700 bg-slate-800 text-slate-100 hover:border-[#FF6B00]" : "border-slate-200 bg-slate-50 text-slate-800 hover:border-[#FF6B00]"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "w-3.5 h-3.5 text-[#FF6B00] shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tm.name })]
								}, tm.id))
							})]
						})
					]
				})]
			}),
			!profile.canViewContent ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: `border rounded-[24px] p-8 text-center space-y-2 shadow-sm ${isDarkArena ? "bg-[#0F172A] border-slate-800" : "bg-white border-slate-200/80"}`,
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "w-7 h-7 text-slate-400 mx-auto" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: `font-display font-bold text-base ${isDarkArena ? "text-white" : "text-slate-900"}`,
						children: profile.isBlockedByMe || profile.hasBlockedMe ? "Content Unavailable" : "This Account is Private"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-500",
						children: profile.isBlockedByMe ? "You have blocked this account." : profile.hasBlockedMe ? "You cannot view this user’s updates." : "Follow this user to see their sports updates and teams."
					})
				]
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-3.5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: `flex items-center justify-between gap-2 border rounded-[20px] px-3 py-2.5 shadow-[0_4px_16px_rgba(15,23,42,0.05)] ${isDarkArena ? "bg-[#0F172A] border-slate-800" : "bg-white border-slate-200/80"}`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2 min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => setProfileTab("posts"),
							className: `min-h-[38px] px-4 rounded-full text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition-all active:scale-[.97] cursor-pointer ${profileTab === "posts" ? "bg-gradient-to-r from-[#FF6B00] to-[#EA580C] text-white shadow-sm shadow-orange-600/25" : isDarkArena ? "bg-slate-800 border border-slate-700 text-slate-200 hover:bg-slate-700" : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LayoutGrid, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Posts" })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => setProfileTab("skills"),
							className: `min-h-[38px] px-3.5 rounded-full text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition-all active:scale-[.97] cursor-pointer whitespace-nowrap ${profileTab === "skills" ? "bg-gradient-to-r from-[#FF6B00] to-[#EA580C] text-white shadow-sm shadow-orange-600/25" : isDarkArena ? "bg-slate-800 border border-slate-700 text-slate-200 hover:bg-slate-700" : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Film, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
								"Skills (",
								profile.skillsCount ?? skills.length,
								")"
							] })]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-1.5 shrink-0",
						children: [profileTab === "posts" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: `inline-flex items-center gap-0.5 p-0.5 rounded-xl border ${isDarkArena ? "bg-slate-800 border-slate-700" : "bg-slate-100 border-slate-200/80"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setViewMode("grid"),
								"aria-label": "Grid view",
								className: `min-h-[32px] min-w-[32px] px-2 rounded-lg text-xs font-bold inline-flex items-center justify-center transition-all active:scale-[.97] cursor-pointer ${viewMode === "grid" ? isDarkArena ? "bg-slate-700 text-white shadow-xs" : "bg-white text-slate-900 shadow-xs" : "text-slate-500 hover:text-slate-800"}`,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LayoutGrid, { className: "w-3.5 h-3.5" })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setViewMode("feed"),
								"aria-label": "Feed view",
								className: `min-h-[32px] min-w-[32px] px-2 rounded-lg text-xs font-bold inline-flex items-center justify-center transition-all active:scale-[.97] cursor-pointer ${viewMode === "feed" ? isDarkArena ? "bg-slate-700 text-white shadow-xs" : "bg-white text-slate-900 shadow-xs" : "text-slate-500 hover:text-slate-800"}`,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LayoutList, { className: "w-3.5 h-3.5" })
							})]
						}), profile.isSelf && (profileTab === "posts" && posts.length > 0 || profileTab === "skills" && skills.length > 0) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => {
								if (profileTab === "skills") {
									navigate("/skills");
									return;
								}
								setEditingPost(null);
								setCreatingPostOpen(true);
							},
							"aria-label": profileTab === "skills" ? "Open Skills" : "New Post",
							title: profileTab === "skills" ? "Open Skills" : "New Post",
							className: "w-9 h-9 rounded-xl bg-gradient-to-r from-[#FF6B00] to-[#EA580C] text-white hover:opacity-95 inline-flex items-center justify-center shrink-0 shadow-sm shadow-orange-600/20 active:scale-[.95] transition-all cursor-pointer",
							children: profileTab === "skills" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Film, { className: "w-4 h-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-4 h-4" })
						})]
					})]
				}), profileTab === "skills" ? skillsQuery.isLoading && skills.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: `border rounded-[24px] p-12 flex justify-center shadow-sm ${isDarkArena ? "bg-[#0F172A] border-slate-800" : "bg-white border-slate-200/80"}`,
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-6 h-6 animate-spin text-[#FF6B00]" })
				}) : skills.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: `border rounded-[24px] px-6 py-12 text-center space-y-3.5 shadow-[0_4px_16px_rgba(15,23,42,0.04)] ${isDarkArena ? "bg-[#0F172A] border-slate-800" : "bg-white border-slate-200/80"}`,
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "w-16 h-16 rounded-[22px] bg-[#FFF2E5] mx-auto flex items-center justify-center",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Film, { className: "w-8 h-8 text-[#FF6B00]" })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: `font-display text-base font-extrabold ${isDarkArena ? "text-white" : "text-slate-900"}`,
								children: "No skill videos yet"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs sm:text-sm text-slate-500 max-w-xs mx-auto",
								children: profile.isSelf ? "Showcase your best highlights and drills to build your athlete profile." : "No skill videos uploaded yet."
							})]
						}),
						profile.isSelf && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => navigate("/skills"),
							className: "inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full border-2 border-[#FF6B00] text-[#EA580C] hover:bg-orange-50 text-xs sm:text-sm font-bold active:scale-[.97] transition-all cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CirclePlus, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Upload Your First Skill" })]
						})
					]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-3 gap-1.5 sm:gap-2",
						children: skills.map((reel) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							role: "button",
							tabIndex: 0,
							onClick: () => navigate(`/skills/${encodeURIComponent(reel.id)}`),
							onKeyDown: (e) => {
								if (e.key === "Enter" || e.key === " ") {
									e.preventDefault();
									navigate(`/skills/${encodeURIComponent(reel.id)}`);
								}
							},
							className: "group relative aspect-[9/16] rounded-xl overflow-hidden bg-slate-900 border border-slate-200/90 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#FF6B00] transition-all",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(VideoThumbnail, {
									videoUrl: reel.playbackUrl || reel.dataSaverUrl,
									thumbnailUrl: reel.thumbnailUrl,
									alt: reel.caption || `${reel.sportType} skill`,
									maxWidth: 480,
									className: "w-full h-full",
									imgClassName: "w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200",
									fallbackClassName: "bg-slate-900 text-slate-400"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-black/65 text-white flex items-center gap-1 pointer-events-none",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Play, { className: "w-3 h-3 fill-white" })
								}),
								profile.isSelf && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									onClick: (e) => e.stopPropagation(),
									className: "absolute top-1.5 left-1.5 flex items-center gap-1 z-10",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setDeleteConfirmReel(reel),
										"aria-label": "Delete skill video",
										title: "Delete skill video",
										className: "w-7 h-7 rounded-lg bg-black/70 hover:bg-red-600 text-white flex items-center justify-center backdrop-blur-sm transition-colors",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" })
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent px-2 py-1.5 flex items-center justify-between gap-2 text-white text-[10px] font-bold",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "inline-flex items-center gap-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "w-3 h-3" }), reel.viewsCount]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "inline-flex items-center gap-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Heart, { className: "w-3 h-3 fill-white" }), reel.likesCount]
									})]
								})
							]
						}, reel.id))
					}), skillsQuery.hasNextPage && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex justify-center pt-1",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: skillsQuery.isFetchingNextPage,
							onClick: () => void skillsQuery.fetchNextPage(),
							className: "min-h-[38px] px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-800 inline-flex items-center gap-2 disabled:opacity-60 active:scale-[.97] transition-all shadow-sm",
							children: [skillsQuery.isFetchingNextPage && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3.5 h-3.5 animate-spin text-[#FF6B00]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Load More Skills" })]
						})
					})]
				}) : posts.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: `border rounded-[24px] px-6 py-9 sm:py-11 text-center shadow-[0_4px_18px_rgba(15,23,42,0.05)] ${isDarkArena ? "bg-[#0F172A] border-slate-800" : "bg-white border-slate-200/80"}`,
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mx-auto w-[132px] h-[92px] flex items-center justify-center mb-2.5 select-none",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
								viewBox: "0 0 140 96",
								fill: "none",
								xmlns: "http://www.w3.org/2000/svg",
								className: "w-full h-full overflow-visible",
								"aria-hidden": "true",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("defs", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("clipPath", {
										id: "empty-posts-inner-photo",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
											x: "46",
											y: "30",
											width: "46",
											height: "36",
											rx: "4"
										})
									}) }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ellipse", {
										cx: "63",
										cy: "52",
										rx: "48",
										ry: "33",
										transform: "rotate(-11 63 52)",
										fill: isDarkArena ? "rgba(255, 107, 0, 0.14)" : "#FBEFE4"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", {
										transform: "translate(53 51) rotate(-20)",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
											x: "-22",
											y: "-20",
											width: "44",
											height: "38",
											rx: "6",
											fill: isDarkArena ? "#1E293B" : "#FFFFFF",
											stroke: isDarkArena ? "#94A3B8" : "#5E6C80",
											strokeWidth: "2.1"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
											x: "-17",
											y: "-15",
											width: "34",
											height: "28",
											rx: "3",
											fill: isDarkArena ? "#0F172A" : "#E8EDF3"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", {
										transform: "translate(69 48) rotate(-5)",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
											x: "-29",
											y: "-24",
											width: "58",
											height: "48",
											rx: "7",
											fill: isDarkArena ? "#1E293B" : "#FFFFFF",
											stroke: isDarkArena ? "#CBD5E1" : "#526074",
											strokeWidth: "2.4"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", {
											transform: "translate(-69 -48)",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
												x: "46",
												y: "30",
												width: "46",
												height: "36",
												rx: "4",
												fill: isDarkArena ? "#0F172A" : "#F4F6FA"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", {
												clipPath: "url(#empty-posts-inner-photo)",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
													cx: "80",
													cy: "41",
													r: "4.5",
													fill: "#FF6B00"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
													d: "M44 68L61 44C62.2 42.3 64.8 42.3 66 44L76 58L82 50C83.2 48.5 85.4 48.6 86.5 50.1L95 68H44Z",
													fill: isDarkArena ? "#64748B" : "#6A788C"
												})]
											})]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
										d: "M99 17L102 8",
										stroke: "#FF6B00",
										strokeWidth: "2.5",
										strokeLinecap: "round"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
										d: "M106 23L114 16",
										stroke: "#FF6B00",
										strokeWidth: "2.5",
										strokeLinecap: "round"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
										d: "M111 32L120 30",
										stroke: "#FF6B00",
										strokeWidth: "2.5",
										strokeLinecap: "round"
									})
								]
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: `font-display text-[19px] sm:text-[20px] font-extrabold tracking-tight ${isDarkArena ? "text-white" : "text-[#0F172A]"}`,
							children: "No sports updates yet"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: `mt-1 text-[13.5px] sm:text-sm max-w-xs mx-auto ${isDarkArena ? "text-slate-400" : "text-[#64748B]"}`,
							children: profile.isSelf ? "You haven't shared any posts yet." : `${profile.name} hasn't shared any posts yet.`
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mt-4",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => {
									if (!customerUser) {
										navigate("/login");
										return;
									}
									setEditingPost(null);
									setCreatingPostOpen(true);
								},
								className: `inline-flex items-center justify-center gap-2 min-w-[235px] px-6 py-2.5 rounded-full border-[1.5px] text-[14px] font-bold tracking-tight active:scale-[.97] transition-all cursor-pointer ${isDarkArena ? "border-[#FF6B00] bg-transparent hover:bg-[#FF6B00]/10 text-[#FF8A3D]" : "border-[#F97316] bg-white hover:bg-orange-50 text-[#EA580C]"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CirclePlus, {
									className: `w-[18px] h-[18px] shrink-0 ${isDarkArena ? "text-[#FF8A3D]" : "text-[#F97316]"}`,
									strokeWidth: 2
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Create Your First Post" })]
							})
						})
					]
				}) : viewMode === "grid" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-3 gap-1.5 sm:gap-2",
					children: posts.map((post) => {
						const firstMedia = post.mediaItems?.[0];
						const hasMultiple = (post.mediaItems?.length || 0) > 1;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							role: "button",
							tabIndex: 0,
							onClick: () => setViewingPostId(post.id),
							onKeyDown: (e) => {
								if (e.key === "Enter" || e.key === " ") {
									e.preventDefault();
									setViewingPostId(post.id);
								}
							},
							className: "group relative aspect-square rounded-xl overflow-hidden bg-slate-900 border border-slate-200/90 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#FF6B00] transition-all",
							children: [
								firstMedia ? firstMedia.type === "video" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(VideoThumbnail, {
									videoUrl: firstMedia.url,
									thumbnailUrl: firstMedia.thumbnailUrl,
									alt: post.caption || "Video update thumbnail",
									maxWidth: 480,
									className: "w-full h-full",
									imgClassName: "w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200",
									fallbackClassName: "bg-slate-900 text-slate-400"
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppImage, {
									src: firstMedia.url,
									alt: post.caption || "Post media",
									variant: "post",
									maxWidth: 480,
									className: "w-full h-full",
									imgClassName: "w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200",
									fallbackClassName: "bg-slate-900 text-slate-400"
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "w-full h-full bg-gradient-to-br from-slate-900 via-slate-800 to-orange-950 p-2.5 flex flex-col justify-between text-left",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[9px] font-bold uppercase tracking-wider text-orange-400 truncate",
										children: post.sportType || post.category.replace(/_/g, " ")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[11px] font-medium text-white line-clamp-4 leading-snug",
										children: post.caption || post.linkedTournament?.name || post.linkedAcademy?.name || post.linkedTeam?.name || "Sports Update"
									})]
								}),
								(firstMedia?.type === "video" || hasMultiple) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-black/65 text-white flex items-center gap-1 pointer-events-none",
									children: firstMedia?.type === "video" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Film, { className: "w-3 h-3" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Layers, { className: "w-3 h-3" })
								}),
								profile.isSelf && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									onClick: (e) => e.stopPropagation(),
									className: "absolute top-1.5 left-1.5 flex items-center gap-1 z-10",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setEditingPost(post),
										"aria-label": "Edit post",
										title: "Edit post",
										className: "w-7 h-7 rounded-lg bg-black/70 hover:bg-black text-white flex items-center justify-center backdrop-blur-sm transition-colors",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pencil, { className: "w-3.5 h-3.5" })
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setDeleteConfirmPost(post),
										"aria-label": "Delete post",
										title: "Delete post",
										className: "w-7 h-7 rounded-lg bg-black/70 hover:bg-red-600 text-white flex items-center justify-center backdrop-blur-sm transition-colors",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" })
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent px-2 py-1.5 flex items-center gap-2.5 text-white text-[10px] font-bold opacity-95 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "inline-flex items-center gap-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Heart, { className: "w-3 h-3 fill-white" }), post.likesCount]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "inline-flex items-center gap-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, { className: "w-3 h-3 fill-white" }), post.commentsCount]
									})]
								})
							]
						}, post.id);
					})
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "space-y-4",
					children: posts.map((post) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PostCard, {
						post,
						onToggleLike: handleToggleLike,
						onToggleBookmark: handleToggleBookmark,
						onOpenComments: (p) => setCommentsPost(p),
						onShare: handleShare,
						onFollowAuthor: () => handleFollowToggle(true),
						onEdit: profile.isSelf ? (p) => setEditingPost(p) : void 0,
						onDelete: profile.isSelf ? (p) => setDeleteConfirmPost(p) : void 0,
						onReport: (p) => setReportTarget({
							targetType: "post",
							targetId: p.id,
							label: "Update"
						})
					}, post.id))
				})]
			}),
			unfollowSheetOpen && profile && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				onClick: (e) => {
					if (e.target === e.currentTarget) setUnfollowSheetOpen(false);
				},
				className: "fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-3 sm:p-4",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full max-w-sm bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "p-5 text-center space-y-2 border-b border-slate-100",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppImage, {
								src: profile.avatarUrl,
								name: profile.name,
								alt: profile.name,
								variant: "avatar",
								maxWidth: 128,
								showSkeleton: false,
								className: "w-12 h-12 rounded-2xl mx-auto font-bold text-base",
								fallbackClassName: "bg-slate-900 text-white"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm font-bold text-slate-900",
								children: profile.username ? `@${profile.username}` : profile.name
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => {
								setUnfollowSheetOpen(false);
								handleMuteToggle();
							},
							className: "w-full min-h-[46px] px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50 border-b border-slate-100 flex items-center justify-center gap-2 transition-colors",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(VolumeX, { className: "w-4 h-4 text-slate-500" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: profile.isMutedByMe ? "Unmute Updates" : "Mute Updates" })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => handleFollowToggle(true),
							className: "w-full min-h-[46px] px-4 text-sm font-bold text-red-600 hover:bg-red-50 border-b border-slate-100 flex items-center justify-center gap-2 transition-colors",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserMinus, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("follow.unfollow", "Unfollow") })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setUnfollowSheetOpen(false),
							className: "w-full min-h-[46px] px-4 text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-colors",
							children: t("common.cancel", "Cancel")
						})
					]
				})
			}),
			listModal && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				onClick: (e) => {
					if (e.target === e.currentTarget) setListModal(null);
				},
				className: "fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-2xl border border-slate-200 shadow-2xl max-h-[75vh] flex flex-col",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "px-4 py-3 border-b border-slate-200 flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "font-display font-bold text-base text-slate-900",
									children: listModal === "followers" ? t("follow.followers", "Followers") : t("follow.following", "Following")
								}), profile && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-xs font-semibold text-slate-500",
									children: [
										"(",
										listModal === "followers" ? profile.followersCount : profile.followingCount,
										")"
									]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								"aria-label": t("common.cancel", "Close"),
								onClick: () => setListModal(null),
								className: "p-2 rounded-lg hover:bg-slate-100 text-slate-500 transition-colors",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-5 h-5" })
							})]
						}),
						isLoggedIn && profile && !profile.isSelf && listModal === "following" && !loadingList && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: `px-4 py-2 border-b text-xs font-semibold flex items-center justify-between gap-2 ${listTargetFollowsMe ? "bg-emerald-50 border-emerald-100 text-emerald-800" : "bg-amber-50/80 border-amber-100 text-amber-800"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: listTargetFollowsMe ? `${profile.username ? `@${profile.username}` : profile.name} · ${t("follow.followsYou", "Follows you")}` : t("follow.notFollowingYou", "Not following you") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[11px] font-medium opacity-80",
								children: listTargetFollowsMe ? t("follow.pinnedAtTop", "Pinned at top") : `${profile.username ? `@${profile.username}` : profile.name} · ${t("follow.notFollowingYou", "Not following you")}`
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex-1 overflow-y-auto p-3 space-y-2",
							children: loadingList ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex justify-center py-8",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-5 h-5 animate-spin text-[#FF6B00]" })
							}) : listUsers.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500 text-center py-8",
								children: t("follow.noUsersYet", "No users yet.")
							}) : listUsers.map((u) => {
								const isSelfRow = customerUser?.id === u.id;
								const followStatus = u.followStatus || (u.isFollowedByMe ? "ACCEPTED" : "NONE");
								const isAcceptedFollow = followStatus === "ACCEPTED";
								const isPendingFollow = followStatus === "PENDING";
								const busyFollow = listFollowBusyId === u.id;
								const busyRemove = listRemoveBusyId === u.id;
								const isOwnFollowersModal = Boolean(profile?.isSelf && listModal === "followers");
								const isPinnedSelfRow = Boolean(profile && !profile.isSelf && listModal === "following" && isSelfRow && listTargetFollowsMe);
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: `flex items-center justify-between gap-2.5 p-2 rounded-xl transition-colors ${isPinnedSelfRow ? "bg-emerald-50/75 border border-emerald-200" : "hover:bg-slate-50"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
										to: u.username ? `/u/${encodeURIComponent(u.username)}` : `/users/${u.id}`,
										onClick: () => setListModal(null),
										className: "flex items-center gap-3 min-w-0 flex-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppImage, {
											src: u.avatarUrl,
											name: u.name,
											alt: u.name,
											variant: "avatar",
											maxWidth: 96,
											showSkeleton: false,
											className: "w-9 h-9 rounded-xl shrink-0 text-xs font-bold",
											fallbackClassName: "bg-slate-900 text-white"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "min-w-0",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-1.5 flex-wrap",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
														className: "text-sm font-bold text-slate-900 truncate",
														children: u.name
													}),
													isPinnedSelfRow && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "px-1.5 py-0.5 rounded bg-emerald-100 text-[10px] font-bold text-emerald-700 shrink-0",
														children: t("follow.youFollowsYou", "You · Follows you")
													}),
													!isSelfRow && !isOwnFollowersModal && u.followsMe && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "px-1.5 py-0.5 rounded bg-slate-100 text-[10px] font-semibold text-slate-600 shrink-0",
														children: t("follow.followsYou", "Follows you")
													})
												]
											}), u.username && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-xs font-mono text-slate-500 truncate",
												children: ["@", u.username]
											})]
										})]
									}), isOwnFollowersModal && !isSelfRow ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-1.5 shrink-0",
										children: [!isAcceptedFollow && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											disabled: busyFollow || busyRemove,
											onClick: () => handleToggleListUserFollow(u),
											className: `min-h-[36px] px-2.5 py-1 rounded-lg text-[11px] font-bold shrink-0 transition-all active:scale-[.97] ${isPendingFollow ? "border border-amber-300 bg-amber-50 text-amber-800" : "bg-gradient-to-r from-[#FF6B00] to-[#EA580C] text-white shadow-sm"}`,
											children: busyFollow ? "..." : isPendingFollow ? t("follow.requested", "Requested") : t("follow.followBack", "Follow Back")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											disabled: busyRemove || busyFollow,
											onClick: () => handleRemoveFollower(u),
											className: "min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-bold border border-red-200 bg-red-50/70 text-red-600 hover:bg-red-100 shrink-0 transition-all active:scale-[.97] disabled:opacity-50",
											children: busyRemove ? "..." : t("follow.remove", "Remove")
										})]
									}) : customerUser && !isSelfRow ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: busyFollow,
										onClick: () => handleToggleListUserFollow(u),
										className: `min-h-[36px] px-3 py-1 rounded-lg text-xs font-bold shrink-0 transition-all active:scale-[.97] ${isAcceptedFollow ? "border border-slate-300 bg-white text-slate-700 hover:bg-red-50 hover:text-red-600 hover:border-red-200" : isPendingFollow ? "border border-amber-300 bg-amber-50 text-amber-800" : "bg-gradient-to-r from-[#FF6B00] to-[#EA580C] text-white shadow-sm"}`,
										children: busyFollow ? "..." : isAcceptedFollow ? t("follow.unfollow", "Unfollow") : isPendingFollow ? t("follow.requested", "Requested") : u.followsMe ? t("follow.followBack", "Follow Back") : t("follow.follow", "Follow")
									}) : u.favoriteSport ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[11px] font-semibold text-[#FF6B00] shrink-0",
										children: u.favoriteSport
									}) : null]
								}, u.id);
							})
						})
					]
				})
			}),
			deleteConfirmPost && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				role: "dialog",
				"aria-modal": "true",
				onClick: (e) => {
					if (e.target === e.currentTarget && !deletingPost) setDeleteConfirmPost(null);
				},
				className: "fixed inset-0 z-[95] bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full max-w-sm bg-white rounded-2xl border border-slate-200 shadow-2xl p-5 space-y-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "font-display font-bold text-base text-slate-900",
						children: "Delete Post?"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-500 mt-1",
						children: "This will permanently remove the post and its uploaded media."
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-end gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: deletingPost,
							onClick: () => setDeleteConfirmPost(null),
							className: "min-h-[40px] px-4 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-all active:scale-[.97]",
							children: "Cancel"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: deletingPost,
							onClick: handleConfirmDeletePost,
							className: "min-h-[40px] px-4 rounded-xl bg-red-600 text-white text-xs font-bold hover:bg-red-700 disabled:opacity-50 inline-flex items-center gap-1.5 transition-all active:scale-[.97]",
							children: [deletingPost && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3.5 h-3.5 animate-spin" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Delete" })]
						})]
					})]
				})
			}),
			deleteConfirmReel && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				role: "dialog",
				"aria-modal": "true",
				onClick: (e) => {
					if (e.target === e.currentTarget && !deletingReel) setDeleteConfirmReel(null);
				},
				className: "fixed inset-0 z-[95] bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full max-w-sm bg-white rounded-2xl border border-slate-200 shadow-2xl p-5 space-y-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "font-display font-bold text-base text-slate-900",
						children: "Delete Skill Video?"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-slate-500 mt-1",
						children: "This will permanently remove the Skill video from your profile and feed."
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-end gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							disabled: deletingReel,
							onClick: () => setDeleteConfirmReel(null),
							className: "min-h-[40px] px-4 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition-all active:scale-[.97]",
							children: "Cancel"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: deletingReel,
							onClick: () => void handleConfirmDeleteReel(),
							className: "min-h-[40px] px-4 rounded-xl bg-red-600 text-white text-xs font-bold hover:bg-red-700 disabled:opacity-50 inline-flex items-center gap-1.5 transition-all active:scale-[.97]",
							children: [deletingReel && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3.5 h-3.5 animate-spin" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Delete" })]
						})]
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CreatePostModal, {
				open: creatingPostOpen || Boolean(editingPost),
				editingPost,
				onClose: () => {
					setCreatingPostOpen(false);
					setEditingPost(null);
				},
				onSaved: (saved, mode) => {
					if (mode === "create") {
						if (profile?.isSelf) {
							setPosts((prev) => [saved, ...prev]);
							setProfile((prev) => prev ? {
								...prev,
								postsCount: prev.postsCount + 1
							} : prev);
						}
						showToast("Post published.");
					} else {
						setPosts((prev) => prev.map((p) => p.id === saved.id ? saved : p));
						showToast("Post updated.");
					}
				}
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PostViewerModal, {
				open: Boolean(viewingPostId),
				postId: viewingPostId,
				onEditPost: profile.isSelf ? (p) => setEditingPost(p) : void 0,
				onDeletePost: profile.isSelf ? (p) => setDeleteConfirmPost(p) : void 0,
				onClose: () => setViewingPostId(null)
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(EditAccountProfileModal, {
				open: editProfileOpen,
				onClose: () => setEditProfileOpen(false),
				onSaved: async (msg, savedUsername) => {
					showToast(msg);
					await refreshCustomer();
					if (savedUsername && username && savedUsername !== username.toLowerCase()) navigate(`/u/${encodeURIComponent(savedUsername)}`, { replace: true });
					else await loadProfile();
				}
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MediaLightboxModal, {
				open: avatarLightboxOpen && Boolean(profile.avatarUrl),
				items: profile.avatarUrl ? [{
					url: profile.avatarUrl,
					caption: profile.name
				}] : [],
				title: profile.name,
				onClose: () => setAvatarLightboxOpen(false)
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MediaLightboxModal, {
				open: coverLightboxOpen && Boolean(profile.coverPhotoUrl),
				items: profile.coverPhotoUrl ? [{
					url: profile.coverPhotoUrl,
					caption: `${profile.name} cover photo`
				}] : [],
				title: `${profile.name} · Cover`,
				onClose: () => setCoverLightboxOpen(false)
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ImageCropEditModal, {
				open: Boolean(pendingCoverFile),
				file: pendingCoverFile,
				title: "Crop & Resize Cover Photo",
				defaultAspect: "2.5:1",
				allowedAspects: [
					"original",
					"16:9",
					"1.91:1",
					"2:1",
					"2.5:1",
					"3:1",
					"4:3"
				],
				showSizeSelector: true,
				applyButtonLabel: "Save Cover",
				onCancel: () => setPendingCoverFile(null),
				onSkipOriginal: (orig) => {
					setPendingCoverFile(null);
					handleSaveCroppedCover(orig);
				},
				onApply: (edited) => {
					setPendingCoverFile(null);
					handleSaveCroppedCover(edited);
				}
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CommentsSheetModal, {
				open: Boolean(commentsPost),
				postId: commentsPost?.id || "",
				postAuthorId: commentsPost?.authorUserId || "",
				onClose: () => setCommentsPost(null),
				onCommentsCountChange: (count) => {
					if (!commentsPost) return;
					setPosts((prev) => prev.map((p) => p.id === commentsPost.id ? {
						...p,
						commentsCount: count
					} : p));
				}
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShareContentModal, {
				open: Boolean(sharingPost),
				payload: sharingPost ? {
					mode: "post",
					post: sharingPost
				} : null,
				onClose: () => setSharingPost(null),
				onShared: (info) => {
					if (typeof info?.sharesCount === "number" && sharingPost) setPosts((prev) => prev.map((p) => p.id === sharingPost.id ? {
						...p,
						sharesCount: info.sharesCount
					} : p));
				}
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReportContentModal, {
				target: reportTarget,
				onClose: () => setReportTarget(null),
				onSubmitted: (msg) => showToast(msg)
			}),
			toastMsg && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-2xl border border-slate-700 flex items-center gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-4 h-4 text-emerald-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: toastMsg })]
			})
		]
	});
}
export { UserProfilePage };
