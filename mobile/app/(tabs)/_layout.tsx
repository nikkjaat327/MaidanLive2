import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Tabs, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import {
  Compass,
  Home,
  MessageCircle,
  PlaySquare,
  Plus,
} from 'lucide-react-native';
import { useAuth } from '../../src/context/AuthContext';
import { messagesApi } from '../../src/services/messagesApi';
import { getSocketClient } from '../../src/socket/client';
import { COLORS } from '../../src/theme/colors';
import {
  CreateActionSheet,
  type CreateSheetAction,
} from '../../src/components/community/CreateActionSheet';

function MaidanBottomTabBar({
  state,
  navigation,
  onOpenCreate,
  unreadDmCount,
}: BottomTabBarProps & {
  onOpenCreate: () => void;
  unreadDmCount: number;
}) {
  const insets = useSafeAreaInsets();
  const activeRouteName = state.routes[state.index]?.name || 'index';
  const homeActive = activeRouteName === 'index';
  const skillsActive = activeRouteName === 'reels';

  return (
    <View
      style={[
        styles.barOuter,
        { paddingBottom: Math.max(8, insets.bottom) },
      ]}
    >
      <View style={styles.barRow}>
        {/* 1. Home */}
        <Pressable
          onPress={() => {
            if (!homeActive) {
              navigation.navigate('index');
            }
          }}
          style={styles.tabItem}
          accessibilityRole="tab"
          accessibilityState={{ selected: homeActive }}
          accessibilityLabel="Home"
        >
          {homeActive ? <View style={styles.activeTopPill} /> : null}
          <View style={[styles.iconWrap, homeActive && styles.iconWrapActive]}>
            <Home
              size={22}
              color={homeActive ? COLORS.brand : '#475569'}
              fill={homeActive ? 'rgba(255,107,0,0.22)' : 'transparent'}
              strokeWidth={homeActive ? 2.3 : 1.9}
            />
          </View>
          <Text
            style={[styles.tabLabel, homeActive && styles.tabLabelActive]}
            numberOfLines={1}
          >
            Home
          </Text>
        </Pressable>

        {/* 2. Explore -> /updates */}
        <Pressable
          onPress={() => router.push('/updates')}
          style={styles.tabItem}
          accessibilityRole="button"
          accessibilityLabel="Explore"
        >
          <View style={styles.iconWrap}>
            <Compass size={22} color="#475569" strokeWidth={1.9} />
          </View>
          <Text style={styles.tabLabel} numberOfLines={1}>
            Explore
          </Text>
        </Pressable>

        {/* 3. Center Floating Orange + Button */}
        <View style={styles.centerSlot}>
          <Pressable
            onPress={onOpenCreate}
            style={({ pressed }) => [
              styles.fabButton,
              pressed && styles.fabPressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Create"
          >
            <Plus size={27} color={COLORS.white} strokeWidth={2.6} />
          </Pressable>
        </View>

        {/* 4. Chat -> /messages */}
        <Pressable
          onPress={() => router.push('/messages')}
          style={styles.tabItem}
          accessibilityRole="button"
          accessibilityLabel="Chat"
        >
          <View style={styles.iconWrap}>
            <MessageCircle size={22} color="#475569" strokeWidth={1.9} />
            {unreadDmCount > 0 ? (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>
                  {unreadDmCount > 99 ? '99+' : unreadDmCount}
                </Text>
              </View>
            ) : null}
          </View>
          <Text style={styles.tabLabel} numberOfLines={1}>
            Chat
          </Text>
        </Pressable>

        {/* 5. Skills -> /(tabs)/reels */}
        <Pressable
          onPress={() => {
            if (!skillsActive) {
              navigation.navigate('reels');
            }
          }}
          style={styles.tabItem}
          accessibilityRole="tab"
          accessibilityState={{ selected: skillsActive }}
          accessibilityLabel="Skills"
        >
          {skillsActive ? <View style={styles.activeTopPill} /> : null}
          <View style={[styles.iconWrap, skillsActive && styles.iconWrapActive]}>
            <PlaySquare
              size={22}
              color={skillsActive ? COLORS.brand : '#475569'}
              fill={skillsActive ? 'rgba(255,107,0,0.2)' : 'transparent'}
              strokeWidth={skillsActive ? 2.3 : 1.9}
            />
          </View>
          <Text
            style={[styles.tabLabel, skillsActive && styles.tabLabelActive]}
            numberOfLines={1}
          >
            Skills
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

export default function TabsLayout() {
  const { user } = useAuth();
  const [createOpen, setCreateOpen] = useState(false);
  const [unreadDmCount, setUnreadDmCount] = useState(0);

  const loadUnread = useCallback(async () => {
    if (!user) {
      setUnreadDmCount(0);
      return;
    }
    try {
      const summary = await messagesApi.getUnreadDmSummary();
      setUnreadDmCount(summary.unreadUsersCount || summary.unreadCount || 0);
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
        router.push('/(tabs)/reels');
        break;
      case 'create_tournament':
        router.push('/(tabs)/tournaments');
        break;
      case 'create_team':
        router.push('/teams');
        break;
      case 'add_academy':
        router.push('/academies/register');
        break;
    }
  };

  return (
    <>
      <Tabs
        screenOptions={{ headerShown: false }}
        tabBar={(props) => (
          <MaidanBottomTabBar
            {...props}
            onOpenCreate={() => setCreateOpen(true)}
            unreadDmCount={unreadDmCount}
          />
        )}
      >
        <Tabs.Screen name="index" options={{ title: 'Home' }} />
        <Tabs.Screen name="live" options={{ title: 'Live' }} />
        <Tabs.Screen name="reels" options={{ title: 'Skills' }} />
        <Tabs.Screen name="tournaments" options={{ title: 'Tournaments' }} />
        <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
      </Tabs>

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
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 14,
  },
  barRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 62,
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
    backgroundColor: COLORS.brand,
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
    color: '#475569',
    letterSpacing: -0.1,
  },
  tabLabelActive: {
    color: COLORS.brand,
    fontWeight: '700',
  },
  badge: {
    position: 'absolute',
    top: -3,
    right: -4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: COLORS.brand,
    borderWidth: 1.5,
    borderColor: COLORS.white,
    paddingHorizontal: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: COLORS.white,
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
    backgroundColor: COLORS.brand,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#FF6B00',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.42,
    shadowRadius: 12,
    elevation: 10,
  },
  fabPressed: {
    transform: [{ scale: 0.94 }],
    backgroundColor: COLORS.brandOrangeDark,
  },
});
