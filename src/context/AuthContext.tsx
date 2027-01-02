import React, { createContext, useCallback, useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { AuthUser, NotificationData, PendingRegistrationState } from '../types/index.ts';
import { authService, type RegisterCustomerResult } from '../services/auth/authService.ts';
import {
  ADMIN_REFRESH_KEY,
  ADMIN_TOKEN_KEY,
  ADMIN_USER_CACHE_KEY,
  CUSTOMER_REFRESH_KEY,
  CUSTOMER_TOKEN_KEY,
  CUSTOMER_USER_CACHE_KEY,
  getJwtRemainingMs,
} from '../services/api/httpClient.ts';
import { platformOpsService } from '../services/platformOps/platformOpsService.ts';
import { communityService } from '../services/community/communityService.ts';
import { getSocketClient } from '../services/socket/socketClient.ts';
import { appQueryClient, clearPortalQueryCaches } from '../cache/queryClient.ts';
import { getAuthScopeKey, queryKeys } from '../cache/queryKeys.ts';
import { clearScrollRestorationCache } from '../hooks/useScrollRestoration.ts';
import { invalidateCachedImageUrl } from '../utils/imageCache.ts';
import {
  clearDeletedNotificationsCache,
  filterOutDeletedNotifications,
} from '../utils/deletedNotifications.ts';
import { resetInteractionQueues } from '../utils/interactionQueue.ts';
import { Capacitor } from '@capacitor/core';
import {
  clearNativeBackgroundNotifications,
  showNativeInstagramNotification,
  subscribeToWebPush,
  syncNativeBackgroundFeedConfig,
  syncNativePushRegistration,
  unsubscribeNativePushToken,
} from '../services/push/pushService.ts';
import { resolveNotificationTarget } from '../utils/notificationNav.ts';

interface LoginResult {
  user?: AuthUser;
  requires2FA?: boolean;
  message?: string;
}

interface AuthContextValue {
  customerUser: AuthUser | null;
  customerLoading: boolean;
  adminUser: AuthUser | null;
  adminLoading: boolean;
  authNotice: string | null;
  clearAuthNotice: () => void;
  unreadNotifications: number;
  adminUnreadNotifications: number;
  hasUnseenUpdates: boolean;
  clearUnseenUpdates: () => void;
  refreshNotifications: () => Promise<void>;
  adjustUnreadNotifications: (delta: number) => void;
  setUnreadNotificationsCount: (count: number) => void;
  refreshAdminNotifications: () => Promise<void>;
  updateCustomerUser: (user: AuthUser) => void;
  loginCustomer: (identifier: string, password: string, totpCode?: string) => Promise<LoginResult>;
  registerCustomer: (payload: {
    name: string;
    username: string;
    email: string;
    password: string;
    phone?: string;
    countryCode?: string;
    favoriteSport?: string;
    city?: string;
  }) => Promise<RegisterCustomerResult>;
  completeCustomerSession: (payload: {
    token: string;
    refreshToken?: string;
    user: AuthUser;
  }) => AuthUser;
  logoutCustomer: () => void;
  refreshCustomer: () => Promise<void>;
  loginAdmin: (email: string, password: string, totpCode?: string) => Promise<LoginResult>;
  bootstrapSuperAdmin: (payload: {
    name: string;
    email: string;
    password: string;
    setupKey?: string;
  }) => Promise<AuthUser>;
  logoutAdmin: () => void;
  refreshAdmin: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [customerUser, setCustomerUser] = useState<AuthUser | null>(() =>
    typeof window !== 'undefined' ? authService.getCustomerUserCache() : null
  );
  const [customerLoading, setCustomerLoading] = useState(true);
  const [adminUser, setAdminUser] = useState<AuthUser | null>(() =>
    typeof window !== 'undefined' ? authService.getAdminUserCache() : null
  );
  const [adminLoading, setAdminLoading] = useState(true);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [adminUnreadNotifications, setAdminUnreadNotifications] = useState(0);
  const [hasUnseenUpdates, setHasUnseenUpdates] = useState(false);

  const customerUserRef = useRef<AuthUser | null>(customerUser);
  customerUserRef.current = customerUser;
  const adminUserRef = useRef<AuthUser | null>(adminUser);
  adminUserRef.current = adminUser;
  const followingIdsRef = useRef<Set<string>>(new Set());

  const customerRefreshInFlightRef = useRef<Promise<void> | null>(null);
  const adminRefreshInFlightRef = useRef<Promise<void> | null>(null);
  const notifRefreshInFlightRef = useRef<Promise<void> | null>(null);
  const adminNotifRefreshInFlightRef = useRef<Promise<void> | null>(null);

  const clearAuthNotice = useCallback(() => setAuthNotice(null), []);
  const clearUnseenUpdates = useCallback(() => setHasUnseenUpdates(false), []);
  const adjustUnreadNotifications = useCallback((delta: number) => {
    setUnreadNotifications((prev) => Math.max(0, prev + delta));
  }, []);
  const setUnreadNotificationsCount = useCallback((count: number) => {
    setUnreadNotifications(Math.max(0, Math.floor(count)));
  }, []);

  const refreshNotifications = useCallback(async () => {
    if (notifRefreshInFlightRef.current) return notifRefreshInFlightRef.current;
    const promise = (async () => {
      const hasSession =
        Boolean(authService.getCustomerToken()) || Boolean(authService.getCustomerRefreshToken());
      if (!hasSession) {
        setUnreadNotifications(0);
        return;
      }
      try {
        const res = await platformOpsService.listNotifications('customer');
        const filteredList = filterOutDeletedNotifications(res.notifications || []);
        const removedCount = (res.notifications?.length || 0) - filteredList.length;
        const safeRes =
          removedCount > 0
            ? {
                ...res,
                notifications: filteredList,
                unreadCount: filteredList.filter(
                  (n) => !n.isRead && n.type !== 'DIRECT_MESSAGE'
                ).length,
              }
            : res;
        const activeUserId = customerUserRef.current?.id;
        if (activeUserId) {
          appQueryClient.setQueryData(
            queryKeys.notifications('customer', getAuthScopeKey('customer', activeUserId)),
            safeRes
          );
        }
        setUnreadNotifications(safeRes.unreadCount || 0);
      } catch {
        // Non-blocking
      }
    })().finally(() => {
      notifRefreshInFlightRef.current = null;
    });
    notifRefreshInFlightRef.current = promise;
    return promise;
  }, []);

  const refreshAdminNotifications = useCallback(async () => {
    if (adminNotifRefreshInFlightRef.current) return adminNotifRefreshInFlightRef.current;
    const promise = (async () => {
      const hasSession =
        Boolean(authService.getAdminToken()) || Boolean(authService.getAdminRefreshToken());
      if (!hasSession) {
        setAdminUnreadNotifications(0);
        return;
      }
      try {
        const res = await platformOpsService.listNotifications('admin');
        const activeAdminId = adminUserRef.current?.id;
        if (activeAdminId) {
          appQueryClient.setQueryData(
            queryKeys.notifications('admin', getAuthScopeKey('admin', activeAdminId)),
            res
          );
        }
        setAdminUnreadNotifications(res.unreadCount || 0);
      } catch {
        // Non-blocking
      }
    })().finally(() => {
      adminNotifRefreshInFlightRef.current = null;
    });
    adminNotifRefreshInFlightRef.current = promise;
    return promise;
  }, []);

  const refreshCustomer = useCallback(async () => {
    if (customerRefreshInFlightRef.current) return customerRefreshInFlightRef.current;
    const promise = (async () => {
      const token = await authService.ensureFreshCustomerToken();
      const refreshToken = authService.getCustomerRefreshToken();
      if (!token && !refreshToken) {
        clearPortalQueryCaches('customer', customerUserRef.current?.id);
        setCustomerUser(null);
        setUnreadNotifications(0);
        setCustomerLoading(false);
        return;
      }
      try {
        const user = await authService.fetchCustomerProfile();
        setCustomerUser(user);
        refreshNotifications();
      } catch (err) {
        const stillHasRefresh = Boolean(authService.getCustomerRefreshToken());
        const status = axios.isAxiosError(err) ? err.response?.status : undefined;
        if (!stillHasRefresh || status === 401 || status === 403) {
          if (!stillHasRefresh) {
            clearPortalQueryCaches('customer', customerUserRef.current?.id);
            authService.clearCustomerToken();
            setCustomerUser(null);
            setUnreadNotifications(0);
          }
        }
        // On network / 5xx error with an active refreshToken, preserve cached customerUser
      } finally {
        setCustomerLoading(false);
      }
    })().finally(() => {
      customerRefreshInFlightRef.current = null;
    });
    customerRefreshInFlightRef.current = promise;
    return promise;
  }, [refreshNotifications]);

  const refreshAdmin = useCallback(async () => {
    if (adminRefreshInFlightRef.current) return adminRefreshInFlightRef.current;
    const promise = (async () => {
      const token = await authService.ensureFreshAdminToken();
      const refreshToken = authService.getAdminRefreshToken();
      if (!token && !refreshToken) {
        clearPortalQueryCaches('admin', adminUserRef.current?.id);
        setAdminUser(null);
        setAdminUnreadNotifications(0);
        setAdminLoading(false);
        return;
      }
      try {
        const user = await authService.fetchAdminProfile();
        setAdminUser(user);
        refreshAdminNotifications();
      } catch (err) {
        const stillHasRefresh = Boolean(authService.getAdminRefreshToken());
        const status = axios.isAxiosError(err) ? err.response?.status : undefined;
        const invalidPortal = err instanceof Error && err.message === 'Invalid portal session.';
        if (invalidPortal || !stillHasRefresh || (status === 401 && !stillHasRefresh) || status === 403) {
          clearPortalQueryCaches('admin', adminUserRef.current?.id);
          authService.clearAdminToken();
          setAdminUser(null);
          setAdminUnreadNotifications(0);
        }
      } finally {
        setAdminLoading(false);
      }
    })().finally(() => {
      adminRefreshInFlightRef.current = null;
    });
    adminRefreshInFlightRef.current = promise;
    return promise;
  }, [refreshAdminNotifications]);

  useEffect(() => {
    refreshCustomer();
    refreshAdmin();
    // Preload notifications immediately on app open in parallel with profile refresh
    if (customerUserRef.current?.id) {
      void refreshNotifications();
    }
    if (adminUserRef.current?.id) {
      void refreshAdminNotifications();
    }

    const onAuthExpired = (ev: Event) => {
      const portal = (ev as CustomEvent<{ portal?: 'admin' | 'customer' }>)?.detail?.portal;
      if (portal === 'admin') {
        clearPortalQueryCaches('admin', adminUserRef.current?.id);
        clearScrollRestorationCache('/admin');
        authService.clearAdminToken();
        setAdminUser(null);
        setAdminUnreadNotifications(0);
      } else if (portal === 'customer') {
        resetInteractionQueues();
        clearDeletedNotificationsCache();
        clearPortalQueryCaches('customer', customerUserRef.current?.id);
        clearScrollRestorationCache('/');
        authService.clearCustomerToken();
        setCustomerUser(null);
        setUnreadNotifications(0);
        setAuthNotice('Your session expired. Please sign in again to continue.');
      }
    };

    const onWakeOrOnline = () => {
      const custRefresh = authService.getCustomerRefreshToken();
      const custToken = authService.getCustomerToken();
      if (custRefresh && (!custToken || getJwtRemainingMs(custToken) < 5 * 60_000)) {
        refreshCustomer();
      }
      const admRefresh = authService.getAdminRefreshToken();
      const admToken = authService.getAdminToken();
      if (admRefresh && (!admToken || getJwtRemainingMs(admToken) < 5 * 60_000)) {
        refreshAdmin();
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        onWakeOrOnline();
      }
    };

    const onStorageSync = (e: StorageEvent) => {
      if (e.key === CUSTOMER_REFRESH_KEY && !e.newValue) {
        resetInteractionQueues();
        clearDeletedNotificationsCache();
        clearPortalQueryCaches('customer', customerUserRef.current?.id);
        clearScrollRestorationCache();
        setCustomerUser(null);
        setUnreadNotifications(0);
      } else if (e.key === CUSTOMER_USER_CACHE_KEY) {
        try {
          setCustomerUser(e.newValue ? (JSON.parse(e.newValue) as AuthUser) : null);
        } catch {
          setCustomerUser(null);
        }
      } else if (e.key === CUSTOMER_TOKEN_KEY && e.newValue && !customerUserRef.current) {
        refreshCustomer();
      }

      if (e.key === ADMIN_REFRESH_KEY && !e.newValue) {
        clearPortalQueryCaches('admin', adminUserRef.current?.id);
        clearScrollRestorationCache('/admin');
        setAdminUser(null);
        setAdminUnreadNotifications(0);
      } else if (e.key === ADMIN_USER_CACHE_KEY) {
        try {
          setAdminUser(e.newValue ? (JSON.parse(e.newValue) as AuthUser) : null);
        } catch {
          setAdminUser(null);
        }
      } else if (e.key === ADMIN_TOKEN_KEY && e.newValue && !adminUserRef.current) {
        refreshAdmin();
      }
    };

    window.addEventListener('maidanlive:auth-expired', onAuthExpired);
    window.addEventListener('online', onWakeOrOnline);
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('storage', onStorageSync);

    return () => {
      window.removeEventListener('maidanlive:auth-expired', onAuthExpired);
      window.removeEventListener('online', onWakeOrOnline);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('storage', onStorageSync);
    };
  }, [refreshCustomer, refreshAdmin]);

  useEffect(() => {
    if (!customerUser) return;

    let disposed = false;
    const customerId = customerUser.id;
    const socket = getSocketClient();

    const joinCustomerRoom = () => {
      authService.ensureFreshCustomerToken().then((freshToken) => {
        if (disposed) return;
        const tok = freshToken || authService.getCustomerToken();
        if (tok) {
          socket.emit('user:join', tok);
        }
      });
    };

    joinCustomerRoom();

    const onNewNotification = (payload: NotificationData | { notification?: NotificationData }) => {
      const notif =
        payload && 'notification' in payload && payload.notification
          ? payload.notification
          : (payload as NotificationData);

      if (!notif) return;
      if (notif.type === 'DIRECT_MESSAGE') return;
      if (notif.userId && String(notif.userId) !== String(customerId)) return;

      setUnreadNotifications((c) => c + 1);
      refreshNotifications();

      if (typeof window !== 'undefined' && notif?.title) {
        window.dispatchEvent(
          new CustomEvent('maidanlive:notification', {
            detail: { portal: 'customer', notification: notif },
          })
        );
      }

      const isBackgrounded =
        typeof document !== 'undefined' && document.visibilityState !== 'visible';

      const livePrefs = customerUserRef.current?.notificationPreferences;
      if (
        notif?.title &&
        livePrefs?.browserPushEnabled !== false &&
        Capacitor.isNativePlatform() &&
        isBackgrounded
      ) {
        const channelId =
          notif.type === 'MATCH_LIVE'
            ? 'live_match_alerts'
            : notif.type === 'MATCH_REMINDER'
              ? 'upcoming_match_reminders'
              : 'general_notifications';
        void showNativeInstagramNotification({
          id: notif.id || `notif-${Date.now()}`,
          title: notif.title,
          body: notif.message || 'Tap to view on MaidanLive',
          url: resolveNotificationTarget(notif, 'customer'),
          tag: `notif-${notif.id || Date.now()}`,
          channelId,
        });
      } else if (
        notif?.title &&
        livePrefs?.browserPushEnabled !== false &&
        !Capacitor.isNativePlatform() &&
        typeof window !== 'undefined' &&
        'Notification' in window &&
        window.Notification.permission === 'granted' &&
        isBackgrounded
      ) {
        try {
          new window.Notification(notif.title, {
            body: notif.message,
            icon: '/pwa-192x192.png',
            tag: `notif-${notif.id || Date.now()}`,
          });
        } catch {
          // Ignore browser notification restrictions
        }
      }
    };

    communityService
      .listFollowing(customerId, true)
      .then((users) => {
        if (!disposed) {
          followingIdsRef.current = new Set(users.map((u) => String(u.id)));
        }
      })
      .catch(() => {});

    const onFollowChanged = (payload: {
      followerUserId?: string;
      targetUserId?: string;
      followStatus?: string;
    }) => {
      if (!payload) return;
      const targetId = String(payload.targetUserId || '');
      if (String(payload.followerUserId || '') === String(customerId) && targetId) {
        if (payload.followStatus === 'ACCEPTED') {
          followingIdsRef.current.add(targetId);
        } else {
          followingIdsRef.current.delete(targetId);
        }
      }
      if (targetId === String(customerId)) {
        void appQueryClient.invalidateQueries({ queryKey: ['userPrivate', 'followRequests'] });
        void appQueryClient.invalidateQueries({ queryKey: ['userProfile'] });
      }
    };

    const markFollowedUpdateUnseen = (authorUserId?: string) => {
      if (!authorUserId || String(authorUserId) === String(customerId)) return;
      if (!followingIdsRef.current.has(String(authorUserId))) return;
      if (typeof window !== 'undefined' && window.location.pathname.startsWith('/updates')) {
        return;
      }
      setHasUnseenUpdates(true);
    };

    const onCommunityPostApproved = (payload: {
      post?: { authorUserId?: string };
      authorUserId?: string;
    }) => {
      const authorId = payload?.post?.authorUserId || payload?.authorUserId;
      markFollowedUpdateUnseen(authorId);
    };

    const onCommunityHuddleNew = (payload: {
      authorUserId?: string;
      huddle?: { authorUserId?: string };
    }) => {
      const authorId = payload?.authorUserId || payload?.huddle?.authorUserId;
      markFollowedUpdateUnseen(authorId);
    };

    const onCustomerProfileUpdated = (payload: {
      userId?: string;
      name?: string;
      username?: string;
      avatarUrl?: string;
    }) => {
      if (!payload || String(payload.userId || '') !== String(customerId)) return;
      const prevAvatar = customerUserRef.current?.avatarUrl;
      if (prevAvatar && prevAvatar !== payload.avatarUrl) {
        invalidateCachedImageUrl(prevAvatar);
      }
      if (payload.avatarUrl) {
        invalidateCachedImageUrl(payload.avatarUrl);
      }
      setCustomerUser((prev) => {
        if (!prev) return prev;
        const next: AuthUser = {
          ...prev,
          ...(typeof payload.name === 'string' && payload.name.trim()
            ? { name: payload.name.trim() }
            : {}),
          ...(typeof payload.username === 'string' && payload.username.trim()
            ? { username: payload.username.trim() }
            : {}),
          ...(typeof payload.avatarUrl === 'string' ? { avatarUrl: payload.avatarUrl } : {}),
        };
        authService.saveCustomerUserCache(next);
        return next;
      });
    };

    const onCelebrationNew = (payload: any) => {
      if (typeof window !== 'undefined' && payload) {
        window.dispatchEvent(
          new CustomEvent('maidanlive:celebration', {
            detail: { portal: 'customer', celebration: payload },
          })
        );
        window.dispatchEvent(new CustomEvent('maidanlive:profile-summary-changed'));
      }
    };

    const onEnquiryMessage = (payload: any) => {
      if (typeof window !== 'undefined' && payload) {
        window.dispatchEvent(
          new CustomEvent('maidanlive:enquiry-message', { detail: payload })
        );
        window.dispatchEvent(new CustomEvent('maidanlive:profile-summary-changed'));
      }
    };

    const onEnquiryRead = (payload: any) => {
      if (typeof window !== 'undefined' && payload) {
        window.dispatchEvent(
          new CustomEvent('maidanlive:enquiry-read', { detail: payload })
        );
        window.dispatchEvent(new CustomEvent('maidanlive:profile-summary-changed'));
      }
    };

    const onDmMessageNotify = (payload: {
      conversationId?: string;
      conversationType?: 'direct' | 'group';
      groupName?: string;
      message?: {
        id?: string;
        senderUserId?: string;
        messageType?: string;
        text?: string;
      };
      senderName?: string;
      senderAvatar?: string;
      conversationStatus?: string;
      mutedUserIds?: string[];
      archivedUserIds?: string[];
      shouldNotifyPeer?: boolean;
      isArchivedForPeer?: boolean;
      isMutedForPeer?: boolean;
    }) => {
      const msg = payload?.message;
      const convId = String(payload?.conversationId || '');
      if (!msg || !convId) return;
      if (msg.messageType === 'system') return;
      if (String(msg.senderUserId || '') === String(customerId)) return;
      const isMutedForMe =
        Boolean(payload.isMutedForPeer) ||
        (Array.isArray(payload.mutedUserIds) && payload.mutedUserIds.includes(String(customerId)));
      const isArchivedForMe =
        Boolean(payload.isArchivedForPeer) ||
        (Array.isArray(payload.archivedUserIds) && payload.archivedUserIds.includes(String(customerId)));
      if (isArchivedForMe || isMutedForMe || payload.shouldNotifyPeer === false) {
        return;
      }
      if (customerUserRef.current?.notificationPreferences?.directMessages === false) return;

      const isCurrentlyViewingThisChat =
        typeof window !== 'undefined' &&
        document.visibilityState === 'visible' &&
        window.location.pathname === `/messages/${convId}`;
      if (isCurrentlyViewingThisChat) return;

      const preview =
        msg.text ||
        (msg.messageType === 'shared_huddle'
          ? 'Shared a Huddle'
          : msg.messageType === 'huddle_mention'
            ? 'Mentioned you in their Huddle'
            : msg.messageType === 'shared_post'
            ? 'Shared a post'
            : msg.messageType === 'shared_reel'
              ? 'Shared a Skill'
              : msg.messageType === 'shared_match'
              ? 'Shared a match'
              : msg.messageType === 'shared_tournament'
                ? 'Shared a tournament'
                : msg.messageType === 'shared_academy'
                  ? 'Shared an academy'
                  : msg.messageType === 'shared_player'
                    ? 'Shared a player ID'
                    : msg.messageType === 'group_invite'
                      ? 'Shared a group invite'
                      : msg.messageType === 'audio'
                        ? 'Sent a voice note'
                        : msg.messageType === 'image'
                          ? 'Sent a photo'
                          : msg.messageType === 'video'
                            ? 'Sent a video'
                            : 'New message');
      const senderLabel = payload.senderName || 'New message';
      const title =
        payload.conversationType === 'group' && payload.groupName
          ? `${senderLabel} · ${payload.groupName}`
          : payload.conversationStatus === 'REQUEST'
            ? `Message request from ${senderLabel}`
            : senderLabel;

      const dmNotif: NotificationData = {
        id: `dm-${msg.id || Date.now()}`,
        userId: String(customerId),
        type: 'DIRECT_MESSAGE',
        title,
        message: preview,
        entityType: 'DirectConversation',
        entityId: convId,
        link: `/messages/${convId}`,
        isRead: false,
        createdAt: new Date().toISOString(),
      };

      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('maidanlive:notification', {
            detail: { portal: 'customer', notification: dmNotif },
          })
        );
      }

      const isAppBackgrounded =
        typeof document !== 'undefined' && document.visibilityState !== 'visible';

      const dmPushEnabled =
        customerUserRef.current?.notificationPreferences?.browserPushEnabled !== false;
      if (
        dmPushEnabled &&
        Capacitor.isNativePlatform() &&
        (isAppBackgrounded || window.location.pathname !== `/messages/${convId}`)
      ) {
        void showNativeInstagramNotification({
          id: dmNotif.id,
          title,
          body: preview,
          url: `/messages/${convId}`,
          tag: `dm-${convId}`,
          channelId: 'chat_messages',
          senderAvatar: payload.senderAvatar,
        });
      } else if (
        dmPushEnabled &&
        !Capacitor.isNativePlatform() &&
        typeof window !== 'undefined' &&
        'Notification' in window &&
        window.Notification.permission === 'granted' &&
        isAppBackgrounded
      ) {
        try {
          new window.Notification(title, {
            body: preview,
            icon: payload.senderAvatar || '/pwa-192x192.png',
            tag: `dm-${convId}`,
          });
        } catch {
          // Ignore browser notification restrictions
        }
      }
    };

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        joinCustomerRoom();
        socket.emit('user:heartbeat');
      }
    };

    const heartbeatTimer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        socket.emit('user:heartbeat');
      }
    }, 30_000);

    const onNotificationUpdated = (payload?: NotificationData) => {
      if (!payload) return;
      const notifId = String(payload.id || payload._id || '');
      if (!notifId) return;
      appQueryClient.setQueriesData<{ notifications: NotificationData[]; unreadCount?: number }>(
        { queryKey: ['notifications'] },
        (prev) => {
          if (!prev) return prev;
          const nextList = (prev.notifications || []).map((item) => {
            const itemId = String(item.id || item._id || '');
            if (itemId !== notifId) return item;
            return { ...item, ...payload, id: itemId };
          });
          return { ...prev, notifications: nextList };
        }
      );
      if (payload.type === 'FOLLOW_REQUEST') {
        void appQueryClient.invalidateQueries({ queryKey: ['userPrivate', 'followRequests'] });
      }
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('maidanlive:notification-updated', { detail: { notification: payload } })
        );
      }
      refreshNotifications();
    };

    const onNotificationDeleted = (payload?: { id?: string; unreadCount?: number }) => {
      if (typeof payload?.unreadCount === 'number') {
        setUnreadNotifications(Math.max(0, payload.unreadCount));
      } else {
        void refreshNotifications();
      }
    };

    socket.on('connect', joinCustomerRoom);
    socket.io?.on?.('reconnect', joinCustomerRoom);
    socket.on('notification:new', onNewNotification);
    socket.on('notification:updated', onNotificationUpdated);
    socket.on('notification:deleted', onNotificationDeleted);
    socket.on('dm:message', onDmMessageNotify);
    socket.on('community:follow-changed', onFollowChanged);
    socket.on('community:post:approved', onCommunityPostApproved);
    socket.on('community:huddle:new', onCommunityHuddleNew);
    socket.on('user:profile-updated', onCustomerProfileUpdated);
    socket.on('celebration:new', onCelebrationNew);
    socket.on('enquiry:message', onEnquiryMessage);
    socket.on('enquiry:read', onEnquiryRead);
    window.addEventListener('online', joinCustomerRoom);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      disposed = true;
      window.clearInterval(heartbeatTimer);
      socket.off('connect', joinCustomerRoom);
      socket.io?.off?.('reconnect', joinCustomerRoom);
      socket.off('notification:new', onNewNotification);
      socket.off('notification:updated', onNotificationUpdated);
      socket.off('notification:deleted', onNotificationDeleted);
      socket.off('dm:message', onDmMessageNotify);
      socket.off('community:follow-changed', onFollowChanged);
      socket.off('community:post:approved', onCommunityPostApproved);
      socket.off('community:huddle:new', onCommunityHuddleNew);
      socket.off('user:profile-updated', onCustomerProfileUpdated);
      socket.off('celebration:new', onCelebrationNew);
      socket.off('enquiry:message', onEnquiryMessage);
      socket.off('enquiry:read', onEnquiryRead);
      window.removeEventListener('online', joinCustomerRoom);
      document.removeEventListener('visibilitychange', onVisibility);
      if (adminUserRef.current?.id !== customerId) {
        socket.emit('user:leave', { userId: customerId });
      }
    };
  }, [customerUser?.id, refreshNotifications]);

  useEffect(() => {
    if (!customerUser?.id) return;
    const enabled = customerUser.notificationPreferences?.browserPushEnabled !== false;
    if (Capacitor.isNativePlatform()) {
      if (enabled) {
        void syncNativePushRegistration('customer', {
          requestIfNeeded: true,
          syncOnly: true,
          userId: customerUser.id,
        });
        void syncNativeBackgroundFeedConfig('customer', customerUser.id);
      } else {
        void clearNativeBackgroundNotifications();
      }
      return;
    }
    if (
      enabled &&
      typeof window !== 'undefined' &&
      'Notification' in window &&
      window.Notification.permission === 'granted'
    ) {
      void subscribeToWebPush('customer').catch(() => {});
    }
  }, [customerUser?.id, customerUser?.notificationPreferences?.browserPushEnabled]);

  useEffect(() => {
    if (!adminUser) return;

    let disposed = false;
    const adminId = adminUser.id;
    const socket = getSocketClient();
    const joinAdminRoom = () => {
      authService.ensureFreshAdminToken().then((freshToken) => {
        if (disposed) return;
        const tok = freshToken || authService.getAdminToken();
        if (tok) {
          socket.emit('user:join', tok);
        }
      });
    };

    joinAdminRoom();

    const onNewAdminNotification = (
      payload?: NotificationData | { notification?: NotificationData }
    ) => {
      const notif =
        payload && 'notification' in payload && payload.notification
          ? payload.notification
          : (payload as NotificationData | undefined);

      if (!notif) return;
      if (notif.type === 'DIRECT_MESSAGE') return;
      if (notif.userId && String(notif.userId) !== String(adminId)) return;

      refreshAdminNotifications();

      if (typeof window !== 'undefined' && notif?.title) {
        window.dispatchEvent(
          new CustomEvent('maidanlive:notification', {
            detail: { portal: 'admin', notification: notif },
          })
        );
      }
    };

    const onAdminProfileUpdated = (payload: {
      userId?: string;
      name?: string;
      username?: string;
      avatarUrl?: string;
    }) => {
      if (!payload || String(payload.userId || '') !== String(adminId)) return;
      setAdminUser((prev) => {
        if (!prev) return prev;
        const next: AuthUser = {
          ...prev,
          ...(typeof payload.name === 'string' && payload.name.trim()
            ? { name: payload.name.trim() }
            : {}),
          ...(typeof payload.username === 'string' && payload.username.trim()
            ? { username: payload.username.trim() }
            : {}),
          ...(typeof payload.avatarUrl === 'string' ? { avatarUrl: payload.avatarUrl } : {}),
        };
        authService.saveAdminUserCache(next);
        return next;
      });
    };

    const onAdminNotificationDeleted = () => {
      void refreshAdminNotifications();
    };

    socket.on('connect', joinAdminRoom);
    socket.io?.on?.('reconnect', joinAdminRoom);
    socket.on('notification:new', onNewAdminNotification);
    socket.on('notification:deleted', onAdminNotificationDeleted);
    socket.on('user:profile-updated', onAdminProfileUpdated);
    return () => {
      disposed = true;
      socket.off('connect', joinAdminRoom);
      socket.io?.off?.('reconnect', joinAdminRoom);
      socket.off('notification:new', onNewAdminNotification);
      socket.off('notification:deleted', onAdminNotificationDeleted);
      socket.off('user:profile-updated', onAdminProfileUpdated);
      if (customerUserRef.current?.id !== adminId) {
        socket.emit('user:leave', { userId: adminId });
      }
    };
  }, [adminUser?.id, refreshAdminNotifications]);

  useEffect(() => {
    if (!adminUser?.id) return;
    void syncNativePushRegistration('admin', {
      requestIfNeeded: adminUser.notificationPreferences?.browserPushEnabled !== false,
      syncOnly: true,
    });
  }, [adminUser?.id, adminUser?.notificationPreferences?.browserPushEnabled]);

  const updateCustomerUser = useCallback((user: AuthUser) => {
    authService.saveCustomerUserCache(user);
    setCustomerUser(user);
  }, []);

  const loginCustomer = useCallback(
    async (identifier: string, password: string, totpCode?: string): Promise<LoginResult> => {
      const res = await authService.loginCustomer({
        identifier,
        email: identifier,
        password,
        totpCode,
      });
      if (res.requires2FA) {
        return { requires2FA: true, message: res.message };
      }
      const prevId = customerUserRef.current?.id;
      if (prevId && prevId !== res.user.id) {
        resetInteractionQueues();
        clearDeletedNotificationsCache();
        clearPortalQueryCaches('customer', prevId);
      }
      authService.saveCustomerToken(res.token);
      authService.saveCustomerUserCache(res.user);
      setAuthNotice(null);
      setCustomerUser(res.user);
      refreshNotifications();
      return { user: res.user };
    },
    [refreshNotifications]
  );

  const completeCustomerSession = useCallback(
    (payload: { token: string; refreshToken?: string; user: AuthUser }) => {
      resetInteractionQueues();
      clearDeletedNotificationsCache();
      clearPortalQueryCaches('customer', customerUserRef.current?.id);
      authService.saveCustomerToken(payload.token);
      if (payload.refreshToken) {
        authService.saveCustomerRefreshToken(payload.refreshToken);
      }
      authService.saveCustomerUserCache(payload.user);
      authService.clearPendingVerificationToken();
      setAuthNotice(null);
      setCustomerUser(payload.user);
      setUnreadNotifications(0);
      return payload.user;
    },
    []
  );

  const registerCustomer = useCallback(
    async (payload: {
      name: string;
      username: string;
      email: string;
      password: string;
      phone?: string;
      countryCode?: string;
      favoriteSport?: string;
      city?: string;
    }): Promise<RegisterCustomerResult> => {
      const res = await authService.registerCustomer(payload);
      if (res.token && res.user && !res.requiresVerification) {
        completeCustomerSession({
          token: res.token,
          refreshToken: res.refreshToken,
          user: res.user,
        });
      }
      return res;
    },
    [completeCustomerSession]
  );

  const logoutCustomer = useCallback(() => {
    const leavingId = customerUserRef.current?.id;
    if (leavingId && adminUserRef.current?.id !== leavingId) {
      getSocketClient().emit('user:leave', { userId: leavingId });
    }
    resetInteractionQueues();
    clearDeletedNotificationsCache();
    followingIdsRef.current.clear();
    setHasUnseenUpdates(false);
    clearPortalQueryCaches('customer', leavingId);
    clearScrollRestorationCache();
    unsubscribeNativePushToken('customer').catch(() => {});
    authService.logoutSession('customer').catch(() => {});
    authService.clearCustomerToken();
    setAuthNotice(null);
    setCustomerUser(null);
    setUnreadNotifications(0);
  }, []);

  const loginAdmin = useCallback(
    async (email: string, password: string, totpCode?: string): Promise<LoginResult> => {
      const res = await authService.loginAdmin({ email, password, totpCode });
      if (res.requires2FA) {
        return { requires2FA: true, message: res.message };
      }
      const prevAdminId = adminUserRef.current?.id;
      if (prevAdminId && prevAdminId !== res.user.id) {
        clearPortalQueryCaches('admin', prevAdminId);
      }
      authService.saveAdminToken(res.token);
      authService.saveAdminUserCache(res.user);
      setAdminUser(res.user);
      refreshAdminNotifications();
      return { user: res.user };
    },
    [refreshAdminNotifications]
  );

  const bootstrapSuperAdmin = useCallback(
    async (payload: { name: string; email: string; password: string; setupKey?: string }) => {
      const res = await authService.bootstrapSuperAdmin(payload);
      clearPortalQueryCaches('admin', adminUserRef.current?.id);
      authService.saveAdminToken(res.token);
      authService.saveAdminUserCache(res.user);
      setAdminUser(res.user);
      setAdminUnreadNotifications(0);
      return res.user;
    },
    []
  );

  const logoutAdmin = useCallback(() => {
    const leavingId = adminUserRef.current?.id;
    if (leavingId && customerUserRef.current?.id !== leavingId) {
      getSocketClient().emit('user:leave', { userId: leavingId });
    }
    clearPortalQueryCaches('admin', leavingId);
    clearScrollRestorationCache('/admin');
    unsubscribeNativePushToken('admin').catch(() => {});
    authService.logoutSession('admin').catch(() => {});
    authService.clearAdminToken();
    setAdminUser(null);
    setAdminUnreadNotifications(0);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        customerUser,
        customerLoading,
        adminUser,
        adminLoading,
        authNotice,
        clearAuthNotice,
        unreadNotifications,
        adminUnreadNotifications,
        hasUnseenUpdates,
        clearUnseenUpdates,
        refreshNotifications,
        adjustUnreadNotifications,
        setUnreadNotificationsCount,
        refreshAdminNotifications,
        updateCustomerUser,
        loginCustomer,
        registerCustomer,
        completeCustomerSession,
        logoutCustomer,
        refreshCustomer,
        loginAdmin,
        bootstrapSuperAdmin,
        logoutAdmin,
        refreshAdmin,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
