import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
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
import { messagesApi } from '../../services/messagesApi';
import { getSocketClient } from '../../socket/client';
import {
  CreateActionSheet,
  type CreateSheetAction,
} from '../community/CreateActionSheet';

const HIDDEN_PREFIXES = ['/login', '/register'];

function isBarHidden(pathname: string): boolean {
  const clean = pathname || '/';
  return HIDDEN_PREFIXES.some(
    (prefix) => clean === prefix || clean.startsWith(`${prefix}/`)
  );
}

export function GlobalBottomBar() {
  const pathname = usePathname() || '/';
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { colors, isDark } = useTheme();
  const { tr } = useLanguage();
  const [createOpen, setCreateOpen] = useState(false);
  const [unreadDmCount, setUnreadDmCount] = useState(0);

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

  const exploreActive =
    pathname === '/updates' || pathname.startsWith('/updates/');
  const chatActive =
    pathname === '/messages' || pathname.startsWith('/messages/');
  const skillsActive =
    pathname === '/reels' ||
    pathname === '/(tabs)/reels' ||
    pathname.startsWith('/reels/');
  const homeActive =
    !exploreActive &&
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
      router.push('/login');
      return;
    }
    switch (action) {
      case 'quick_story':
        router.push('/updates?create=huddle');
        break;
      case 'create_post':
        router.push('/updates?create=post');
        break;
      case 'quick_photo':
        router.push('/updates?create=photo');
        break;
      case 'quick_text':
        router.push('/updates?create=text');
        break;
      case 'add_skill_drill':
      case 'quick_reel':
        router.replace('/(tabs)/reels');
        break;
      case 'create_tournament':
        router.push('/tournament/create');
        break;
      case 'create_team':
        router.push('/teams?create=1');
        break;
      case 'add_academy':
        router.push('/academies/register');
        break;
    }
  };

  const navigateTab = (target: 'home' | 'explore' | 'chat' | 'skills') => {
    if (target === 'home') {
      if (pathname !== '/' && pathname !== '/(tabs)') {
        router.replace('/(tabs)');
      }
      return;
    }
    if (target === 'explore') {
      if (!exploreActive) {
        router.replace('/updates');
      }
      return;
    }
    if (target === 'chat') {
      if (!chatActive) {
        router.replace('/messages');
      }
      return;
    }
    if (target === 'skills') {
      if (!skillsActive) {
        router.replace('/(tabs)/reels');
      }
    }
  };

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
        <View style={styles.barRow}>
          {/* 1. Home */}
          <Pressable
            onPress={() => navigateTab('home')}
            style={styles.tabItem}
            accessibilityRole="tab"
            accessibilityState={{ selected: homeActive }}
            accessibilityLabel="Home"
          >
            {homeActive ? (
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
            {exploreActive ? (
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
            {chatActive ? (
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
            {skillsActive ? (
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
    paddingHorizontal: 6,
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
    width: 40,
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
    width: 68,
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
