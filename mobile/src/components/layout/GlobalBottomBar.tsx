import { useCallback, useEffect, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, usePathname } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Compass,
  Home,
  MessageCircle,
  PlaySquare,
  Plus,
} from 'lucide-react-native';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import {
  PRIMARY_TAB_ROUTES,
  usePrimaryPager,
  type PrimaryTabKey,
} from '../../context/PrimaryPagerContext';
import { messagesApi } from '../../services/messagesApi';
import { getSocketClient } from '../../socket/client';
import { useQueryClient } from '@tanstack/react-query';
import {
  CreateActionSheet,
  type CreateSheetAction,
} from '../community/CreateActionSheet';
import { CreateReelModal } from '../community/CreateReelModal';
import { HuddleStudioModal } from '../community/HuddleStudioModal';
import { PostStudioModal } from '../community/PostStudioModal';
import {
  closeActiveModalForm,
  closeCurrentFormRoute,
  isFormRoute,
  navigateToForm,
} from '../../utils/formManager';

const HIDDEN_PREFIXES = ['/login', '/register'];

function isBarHidden(pathname: string): boolean {
  const clean = pathname || '/';
  return HIDDEN_PREFIXES.some(
    (prefix) => clean === prefix || clean.startsWith(`${prefix}/`)
  );
}

const PILL_WIDTH = 40;
const ROW_PAD_H = 6;
const CENTER_SLOT_W = 68;

export function GlobalBottomBar() {
  const pathname = usePathname() || '/';
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { colors, isDark } = useTheme();
  const { tr } = useLanguage();
  const pager = usePrimaryPager();
  const queryClient = useQueryClient();

  const [createOpen, setCreateOpen] = useState(false);
  const [reelModalOpen, setReelModalOpen] = useState(false);
  const [reelMode, setReelMode] = useState<'video' | 'drill'>('video');
  const [huddleModalOpen, setHuddleModalOpen] = useState(false);
  const [huddleInitialMode, setHuddleInitialMode] = useState<'pick' | 'text'>('pick');
  const [postModalOpen, setPostModalOpen] = useState(false);
  const [postInitialMode, setPostInitialMode] = useState<'default' | 'photo' | 'text'>('default');
  const [unreadDmCount, setUnreadDmCount] = useState(0);
  const [barRowWidth, setBarRowWidth] = useState(0);

  const loadUnread = useCallback(async () => {
    if (!user) {
      setUnreadDmCount(0);
      return;
    }
    try {
      const summary = await messagesApi.getUnreadDmSummary();
      const nextCount = Number(summary.unreadUsersCount ?? summary.unreadCount ?? 0);
      setUnreadDmCount(nextCount > 0 ? nextCount : 0);
    } catch {
      // Non-fatal
    }
  }, [user]);

  useEffect(() => {
    void loadUnread();
    if (!user) return;
    const socket = getSocketClient();
    const handleRefresh = () => void loadUnread();
    socket.on('dm:message', handleRefresh);
    socket.on('dm:seen', handleRefresh);
    const interval = setInterval(() => void loadUnread(), 45_000);
    return () => {
      socket.off('dm:message', handleRefresh);
      socket.off('dm:seen', handleRefresh);
      clearInterval(interval);
    };
  }, [user, loadUnread]);

  if (isBarHidden(pathname)) {
    return null;
  }

  const pagerActive = Boolean(pager?.isPagerVisible);

  const exploreActive = pagerActive
    ? pager?.activeTab === 'explore'
    : pathname === '/updates' || pathname.startsWith('/updates/');
  const chatActive = pagerActive
    ? pager?.activeTab === 'chat'
    : pathname === '/messages' || pathname.startsWith('/messages/');
  const skillsActive = pagerActive
    ? pager?.activeTab === 'skills'
    : pathname === '/reels' ||
      pathname === '/(tabs)/reels' ||
      pathname.startsWith('/reels/');
  const homeActive = pagerActive
    ? pager?.activeTab === 'home'
    : !exploreActive &&
      !chatActive &&
      !skillsActive &&
      (pathname === '/' ||
        pathname === '/index' ||
        pathname === '/(tabs)' ||
        pathname === '/(tabs)/index' ||
        pathname === '/live' ||
        pathname === '/tournaments' ||
        pathname === '/(tabs)/live' ||
        pathname === '/(tabs)/tournaments');

  const inactiveColor = isDark ? '#94A3B8' : '#475569';

  const handleSelectAction = (action: CreateSheetAction) => {
    if (!user && action !== 'quick_reel') {
      closeActiveModalForm();
      setReelModalOpen(false);
      setHuddleModalOpen(false);
      setPostModalOpen(false);
      router.push('/login');
      return;
    }

    const closeOtherGlobalModals = (keep?: 'reel' | 'huddle' | 'post') => {
      if (keep !== 'reel') setReelModalOpen(false);
      if (keep !== 'huddle') setHuddleModalOpen(false);
      if (keep !== 'post') setPostModalOpen(false);
    };

    const openModalForm = (target: 'reel' | 'huddle' | 'post') => {
      closeActiveModalForm();
      closeOtherGlobalModals(target);
      if (isFormRoute(pathname)) {
        closeCurrentFormRoute();
      }
      if (target === 'reel') setReelModalOpen(true);
      if (target === 'huddle') setHuddleModalOpen(true);
      if (target === 'post') setPostModalOpen(true);
    };

    switch (action) {
      case 'quick_story':
        setHuddleInitialMode('pick');
        openModalForm('huddle');
        break;
      case 'create_post':
        setPostInitialMode('default');
        openModalForm('post');
        break;
      case 'quick_photo':
        setPostInitialMode('photo');
        openModalForm('post');
        break;
      case 'quick_text':
        setHuddleInitialMode('text');
        openModalForm('huddle');
        break;
      case 'add_skill_drill':
        setReelMode('drill');
        openModalForm('reel');
        break;
      case 'quick_reel':
        setReelMode('video');
        openModalForm('reel');
        break;
      case 'create_tournament':
        closeOtherGlobalModals();
        navigateToForm('/tournament/create', pathname);
        break;
      case 'create_team':
        closeOtherGlobalModals();
        navigateToForm('/teams/create', pathname);
        break;
      case 'add_academy':
        closeOtherGlobalModals();
        navigateToForm('/academies/register', pathname);
        break;
    }
  };

  const navigateTab = (target: PrimaryTabKey) => {
    setCreateOpen(false);
    closeActiveModalForm();
    if (pagerActive && pager) {
      pager.goToTab(target, true);
      return;
    }
    if (pager) {
      pager.pendingTabRef.current = target;
    }
    router.replace(PRIMARY_TAB_ROUTES[target] as never);
  };

  // Compute live sliding top pill translateX tied directly to horizontal swipe offset
  const tabW = barRowWidth > 0 ? (barRowWidth - ROW_PAD_H * 2 - CENTER_SLOT_W) / 4 : 0;
  const pillCenters =
    tabW > 0
      ? [
          ROW_PAD_H + tabW * 0.5 - PILL_WIDTH / 2,
          ROW_PAD_H + tabW * 1.5 - PILL_WIDTH / 2,
          ROW_PAD_H + tabW * 2 + CENTER_SLOT_W + tabW * 0.5 - PILL_WIDTH / 2,
          ROW_PAD_H + tabW * 2 + CENTER_SLOT_W + tabW * 1.5 - PILL_WIDTH / 2,
        ]
      : null;

  const pageW = Math.max(1, pager?.pageWidth ?? 390);
  const slidingPillTranslateX =
    pager && pillCenters
      ? pager.scrollX.interpolate({
          inputRange: [0, pageW, pageW * 2, pageW * 3],
          outputRange: pillCenters,
          extrapolate: 'clamp',
        })
      : null;

  return (
    <>
      <View
        style={[
          styles.barOuter,
          {
            backgroundColor: colors.navBg,
            borderTopColor: colors.border,
            paddingBottom: Math.max(8, insets.bottom),
            shadowColor: isDark ? '#000000' : '#0F172A',
            shadowOpacity: isDark ? 0.4 : 0.08,
          },
        ]}
      >
        <View
          style={styles.barRow}
          onLayout={(e) => setBarRowWidth(e.nativeEvent.layout.width)}
        >
          {/* Live sliding top active indicator synchronized with Instagram-style pager drag */}
          {pagerActive && slidingPillTranslateX ? (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.slidingTopPill,
                {
                  backgroundColor: colors.brand,
                  transform: [{ translateX: slidingPillTranslateX }],
                },
              ]}
            />
          ) : null}

          {/* 1. Home */}
          <Pressable
            onPress={() => navigateTab('home')}
            style={styles.tabItem}
            accessibilityRole="tab"
            accessibilityState={{ selected: homeActive }}
            accessibilityLabel="Home"
          >
            {!pagerActive && homeActive ? (
              <View
                style={[styles.activeTopPill, { backgroundColor: colors.brand }]}
              />
            ) : null}
            <View style={[styles.iconWrap, homeActive && styles.iconWrapActive]}>
              <Home
                size={22}
                color={homeActive ? colors.brand : inactiveColor}
                fill={homeActive ? colors.brandSoft : 'transparent'}
                strokeWidth={homeActive ? 2.3 : 1.9}
              />
            </View>
            <Text
              style={[
                styles.tabLabel,
                { color: homeActive ? colors.brand : inactiveColor },
                homeActive && styles.tabLabelActive,
              ]}
              numberOfLines={1}
            >
              {tr('Home', 'होम')}
            </Text>
          </Pressable>

          {/* 2. Explore */}
          <Pressable
            onPress={() => navigateTab('explore')}
            style={styles.tabItem}
            accessibilityRole="tab"
            accessibilityState={{ selected: exploreActive }}
            accessibilityLabel="Explore"
          >
            {!pagerActive && exploreActive ? (
              <View
                style={[styles.activeTopPill, { backgroundColor: colors.brand }]}
              />
            ) : null}
            <View
              style={[styles.iconWrap, exploreActive && styles.iconWrapActive]}
            >
              <Compass
                size={22}
                color={exploreActive ? colors.brand : inactiveColor}
                fill={exploreActive ? colors.brandSoft : 'transparent'}
                strokeWidth={exploreActive ? 2.3 : 1.9}
              />
            </View>
            <Text
              style={[
                styles.tabLabel,
                { color: exploreActive ? colors.brand : inactiveColor },
                exploreActive && styles.tabLabelActive,
              ]}
              numberOfLines={1}
            >
              {tr('Explore', 'एक्सप्लोर')}
            </Text>
          </Pressable>

          {/* 3. Center Floating + Button */}
          <View style={styles.centerSlot}>
            <Pressable
              onPress={() => setCreateOpen(true)}
              style={({ pressed }) => [
                styles.fabButton,
                {
                  backgroundColor: pressed ? colors.brandDark : colors.brand,
                  shadowColor: colors.brand,
                },
                pressed && styles.fabPressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel="Create"
            >
              <Plus size={27} color="#FFFFFF" strokeWidth={2.6} />
            </Pressable>
          </View>

          {/* 4. Chat */}
          <Pressable
            onPress={() => navigateTab('chat')}
            style={styles.tabItem}
            accessibilityRole="tab"
            accessibilityState={{ selected: chatActive }}
            accessibilityLabel="Chat"
          >
            {!pagerActive && chatActive ? (
              <View
                style={[styles.activeTopPill, { backgroundColor: colors.brand }]}
              />
            ) : null}
            <View style={[styles.iconWrap, chatActive && styles.iconWrapActive]}>
              <MessageCircle
                size={22}
                color={chatActive ? colors.brand : inactiveColor}
                fill={chatActive ? colors.brandSoft : 'transparent'}
                strokeWidth={chatActive ? 2.3 : 1.9}
              />
              {unreadDmCount > 0 ? (
                <View
                  style={[
                    styles.badge,
                    {
                      backgroundColor: colors.brand,
                      borderColor: colors.navBg,
                    },
                  ]}
                >
                  <Text style={styles.badgeText}>
                    {unreadDmCount > 99 ? '99+' : unreadDmCount}
                  </Text>
                </View>
              ) : null}
            </View>
            <Text
              style={[
                styles.tabLabel,
                { color: chatActive ? colors.brand : inactiveColor },
                chatActive && styles.tabLabelActive,
              ]}
              numberOfLines={1}
            >
              {tr('Chat', 'चैट')}
            </Text>
          </Pressable>

          {/* 5. Skills */}
          <Pressable
            onPress={() => navigateTab('skills')}
            style={styles.tabItem}
            accessibilityRole="tab"
            accessibilityState={{ selected: skillsActive }}
            accessibilityLabel="Skills"
          >
            {!pagerActive && skillsActive ? (
              <View
                style={[styles.activeTopPill, { backgroundColor: colors.brand }]}
              />
            ) : null}
            <View
              style={[styles.iconWrap, skillsActive && styles.iconWrapActive]}
            >
              <PlaySquare
                size={22}
                color={skillsActive ? colors.brand : inactiveColor}
                fill={skillsActive ? colors.brandSoft : 'transparent'}
                strokeWidth={skillsActive ? 2.3 : 1.9}
              />
            </View>
            <Text
              style={[
                styles.tabLabel,
                { color: skillsActive ? colors.brand : inactiveColor },
                skillsActive && styles.tabLabelActive,
              ]}
              numberOfLines={1}
            >
              {tr('Skills', 'स्किल्स')}
            </Text>
          </Pressable>
        </View>
      </View>

      <CreateActionSheet
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSelect={handleSelectAction}
      />

      <CreateReelModal
        visible={reelModalOpen}
        mode={reelMode}
        onClose={() => setReelModalOpen(false)}
        onCreated={() => {
          void queryClient.invalidateQueries({ queryKey: ['reels-tab'] });
          if (pagerActive && pager) {
            pager.goToTab('skills', true);
          } else {
            if (pager) pager.pendingTabRef.current = 'skills';
            router.replace('/(tabs)/reels');
          }
        }}
      />

      <HuddleStudioModal
        open={huddleModalOpen}
        initialMode={huddleInitialMode}
        onClose={() => setHuddleModalOpen(false)}
        onCreated={() => {
          void queryClient.invalidateQueries({ queryKey: ['community-huddles'] });
          if (!exploreActive) {
            navigateTab('explore');
          }
        }}
      />

      <PostStudioModal
        open={postModalOpen}
        initialMode={postInitialMode}
        onClose={() => setPostModalOpen(false)}
        onSaved={() => {
          void queryClient.invalidateQueries({ queryKey: ['community-posts'] });
          if (!exploreActive) {
            navigateTab('explore');
          }
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  barOuter: {
    borderTopWidth: 1,
    shadowOffset: { width: 0, height: -4 },
    shadowRadius: 12,
    elevation: 16,
  },
  barRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 60,
    paddingHorizontal: ROW_PAD_H,
    position: 'relative',
  },
  slidingTopPill: {
    position: 'absolute',
    top: -1,
    left: 0,
    width: PILL_WIDTH,
    height: 3,
    borderBottomLeftRadius: 3,
    borderBottomRightRadius: 3,
    zIndex: 4,
  },
  tabItem: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    gap: 2,
  },
  activeTopPill: {
    position: 'absolute',
    top: -1,
    width: PILL_WIDTH,
    height: 3,
    borderBottomLeftRadius: 3,
    borderBottomRightRadius: 3,
  },
  iconWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    width: 34,
    height: 28,
  },
  iconWrapActive: {
    transform: [{ scale: 1.04 }],
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: -0.1,
  },
  tabLabelActive: {
    fontWeight: '700',
  },
  badge: {
    position: 'absolute',
    top: -3,
    right: -4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1.5,
    paddingHorizontal: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
  },
  centerSlot: {
    width: CENTER_SLOT_W,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fabButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.42,
    shadowRadius: 12,
    elevation: 10,
  },
  fabPressed: {
    transform: [{ scale: 0.94 }],
  },
});
