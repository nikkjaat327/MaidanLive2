import { useEffect, useRef, useState } from 'react';
import {
  AppState,
  type AppStateStatus,
  BackHandler,
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { ErrorBoundaryProps, Stack, router, usePathname } from 'expo-router';
import { AuthProvider, useAuth } from '../src/context/AuthContext';
import { ThemeProvider, useTheme } from '../src/context/ThemeContext';
import { LanguageProvider, useLanguage } from '../src/context/LanguageContext';
import { LocationProvider } from '../src/context/LocationContext';
import { ToastProvider, useToast } from '../src/context/ToastContext';
import { PreferencesProvider } from '../src/context/PreferencesContext';
import { MiniPlayerProvider } from '../src/context/MiniPlayerContext';
import { StorySettingsProvider } from '../src/context/StorySettingsContext';
import {
  ChatShortcutsProvider,
  useChatShortcuts,
} from '../src/context/ChatShortcutsContext';
import {
  isPrimaryPathname,
  PrimaryPagerProvider,
  usePrimaryPager,
} from '../src/context/PrimaryPagerContext';
import { NearMeModal } from '../src/components/location/NearMeModal';
import { GlobalBottomBar } from '../src/components/layout/GlobalBottomBar';
import { PrimaryTabPager } from '../src/components/layout/PrimaryTabPager';
import { ChatRadialShortcutsOverlay } from '../src/components/chat/ChatRadialShortcutsOverlay';
import { ActiveAlarmOverlay } from '../src/components/chat/ActiveAlarmOverlay';
import { OfflineBanner } from '../src/components/common/OfflineBanner';
import { FloatingMiniPlayer } from '../src/components/common/FloatingMiniPlayer';
import { ApprovalCelebrationOverlay } from '../src/components/common/ApprovalCelebrationOverlay';
import { BiometricLockGate } from '../src/components/common/BiometricLockGate';
import {
  attachNotificationNavigationListeners,
  registerExpoPushToken,
} from '../src/services/pushService';
import { COLORS } from '../src/theme/colors';
import {
  clearUserScopedQueryCache,
  hydrateQueryClient,
  subscribeQueryClientPersistence,
} from '../src/utils/queryCachePersistence';

void SplashScreen.preventAutoHideAsync().catch(() => {});

export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  return (
    <SafeAreaProvider>
      <View style={errorStyles.container}>
        <Text style={errorStyles.title}>Something went wrong</Text>
        <Text style={errorStyles.message} numberOfLines={4}>
          {error?.message || 'An unexpected error occurred while rendering this screen.'}
        </Text>
        <View style={errorStyles.actions}>
          <Pressable onPress={() => void retry()} style={errorStyles.primaryBtn}>
            <Text style={errorStyles.primaryText}>Retry</Text>
          </Pressable>
          <Pressable
            onPress={() => router.replace('/(tabs)')}
            style={errorStyles.secondaryBtn}
          >
            <Text style={errorStyles.secondaryText}>Go Home</Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaProvider>
  );
}

const errorStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.lightBg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
  title: {
    color: COLORS.lightText,
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
  },
  message: {
    color: COLORS.lightMuted,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
    maxWidth: 340,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  primaryBtn: {
    backgroundColor: COLORS.brand,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 10,
  },
  primaryText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '700',
  },
  secondaryBtn: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.lightBorder,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 10,
  },
  secondaryText: {
    color: COLORS.lightText,
    fontSize: 14,
    fontWeight: '600',
  },
});

function ThemedAppShell() {
  const { colors, isDark, hydrated } = useTheme();
  const { tr } = useLanguage();
  const { user } = useAuth();
  const { showToast } = useToast();
  const { coachmarkActive } = useChatShortcuts();
  const pager = usePrimaryPager();
  const queryClient = useQueryClient();
  const pathname = usePathname() || '/';
  const isPrimaryRoute = isPrimaryPathname(pathname) !== null;
  const lastBackPressRef = useRef(0);
  const prevUserIdRef = useRef<string | null>(null);
  const activeTabRef = useRef(pager?.activeTab || 'home');
  activeTabRef.current = pager?.activeTab || 'home';
  const isPrimaryRef = useRef(isPrimaryRoute);
  isPrimaryRef.current = isPrimaryRoute;
  const coachmarkRef = useRef(coachmarkActive);
  coachmarkRef.current = coachmarkActive;

  useEffect(() => {
    if (hydrated) {
      void SplashScreen.hideAsync().catch(() => {});
    }
  }, [hydrated]);

  // Prevent keyboard from randomly auto-opening when minimizing & reopening the app on Home / non-chat tabs
  useEffect(() => {
    let timers: ReturnType<typeof setTimeout>[] = [];
    const clearTimers = () => {
      timers.forEach((t) => clearTimeout(t));
      timers = [];
    };
    const sub = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      clearTimers();
      if (nextState === 'background' || nextState === 'inactive') {
        Keyboard.dismiss();
        return;
      }
      if (nextState === 'active' && isPrimaryRef.current && activeTabRef.current !== 'chat') {
        Keyboard.dismiss();
        timers.push(setTimeout(() => Keyboard.dismiss(), 120));
        timers.push(setTimeout(() => Keyboard.dismiss(), 340));
      }
    });
    return () => {
      clearTimers();
      sub.remove();
    };
  }, []);

  useEffect(() => {
    const detach = attachNotificationNavigationListeners(
      (targetUrl) => {
        try {
          router.push(targetUrl as never);
        } catch {
          router.push('/notifications');
        }
      },
      (action, _noteId, ok, msg) => {
        if (ok) {
          showToast(
            action === 'approve'
              ? tr('Reminder set on your phone!', 'आपके फ़ोन पर रिमाइंडर सेट हो गया!')
              : tr('Alarm reminder rejected.', 'अलार्म रिमाइंडर मना कर दिया गया।'),
            'ok',
            2800
          );
        } else {
          showToast(
            msg || tr('Unable to update reminder.', 'रिमाइंडर अपडेट नहीं हो सका।'),
            'err',
            3000
          );
        }
      }
    );
    return detach;
  }, [showToast, tr]);

  useEffect(() => {
    const currentId = user?.id || null;
    if (prevUserIdRef.current && prevUserIdRef.current !== currentId) {
      void clearUserScopedQueryCache(queryClient);
    }
    prevUserIdRef.current = currentId;
    if (!currentId) return;
    void registerExpoPushToken();
  }, [queryClient, user?.id]);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (coachmarkRef.current) {
        return true;
      }
      if (!isPrimaryRoute && router.canGoBack()) {
        router.back();
        return true;
      }
      const isHome = pathname === '/' || pathname === '/(tabs)' || pathname === '/(tabs)/index';
      if (!isHome) {
        router.replace('/(tabs)');
        return true;
      }
      const now = Date.now();
      if (now - lastBackPressRef.current < 2000) {
        BackHandler.exitApp();
        return true;
      }
      lastBackPressRef.current = now;
      showToast(tr('Press back again to exit', 'बाहर निकलने के लिए फिर से बैक दबाएं'), 'ok', 2000);
      return true;
    });
    return () => sub.remove();
  }, [isPrimaryRoute, pathname, showToast, tr]);

  const headerOpts = {
    headerShown: true,
    headerStyle: { backgroundColor: colors.headerBg },
    headerTintColor: colors.text,
    headerTitleStyle: { color: colors.text, fontWeight: '800' as const },
    headerShadowVisible: false,
  };

  return (
    <View style={[shellStyles.root, { backgroundColor: colors.bg }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <OfflineBanner />

      {/* Instagram-style side-by-side horizontal pager for Home <-> Explore <-> Chat <-> Skills */}
      <PrimaryTabPager visible={isPrimaryRoute} />

      {/* Stack router for Profile, Live, Tournaments, Match, Detail pages, Modals */}
      <View style={isPrimaryRoute ? shellStyles.hiddenStack : shellStyles.stackWrap}>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.bg },
            animation: 'slide_from_right',
          }}
        >
          <Stack.Screen name="(tabs)" />
          <Stack.Screen
            name="match/[id]"
            options={{ ...headerOpts, title: tr('Match', 'मैच') }}
          />
          <Stack.Screen
            name="tournament/[id]"
            options={{ ...headerOpts, title: tr('Tournament', 'टूर्नामेंट') }}
          />
          <Stack.Screen
            name="tournament/create"
            options={{ ...headerOpts, title: tr('Create Tournament', 'टूर्नामेंट बनाएं') }}
          />
          <Stack.Screen
            name="login"
            options={{ ...headerOpts, title: tr('Sign In', 'साइन इन') }}
          />
          <Stack.Screen
            name="register"
            options={{ ...headerOpts, title: tr('Create Account', 'अकाउंट बनाएं') }}
          />
          <Stack.Screen
            name="replays"
            options={{ ...headerOpts, title: tr('Replays & Highlights', 'रीप्ले और हाइलाइट्स') }}
          />
          <Stack.Screen
            name="search"
            options={{ ...headerOpts, title: tr('Search', 'खोजें') }}
          />
          <Stack.Screen
            name="calendar"
            options={{ ...headerOpts, title: tr('Match Calendar', 'मैच कैलेंडर') }}
          />
          <Stack.Screen
            name="leaderboards"
            options={{ ...headerOpts, title: tr('Leaderboards', 'लीडरबोर्ड') }}
          />
          <Stack.Screen
            name="teams/index"
            options={{ ...headerOpts, title: tr('Teams', 'टीमें') }}
          />
          <Stack.Screen
            name="teams/create"
            options={{ ...headerOpts, title: tr('Create Team', 'टीम बनाएं') }}
          />
          <Stack.Screen
            name="teams/[id]"
            options={{ ...headerOpts, title: tr('Team', 'टीम') }}
          />
          <Stack.Screen
            name="teams/invite/[code]"
            options={{ ...headerOpts, title: tr('Team Invitation', 'टीम आमंत्रण') }}
          />
          <Stack.Screen
            name="players/index"
            options={{ ...headerOpts, title: tr('Players', 'खिलाड़ी') }}
          />
          <Stack.Screen
            name="players/[id]"
            options={{ ...headerOpts, title: tr('Player', 'खिलाड़ी') }}
          />
          <Stack.Screen
            name="players/id/[identifier]"
            options={{ ...headerOpts, title: tr('Player Card', 'प्लेयर कार्ड') }}
          />
          <Stack.Screen
            name="players/register"
            options={{ ...headerOpts, title: tr('Player Registration', 'खिलाड़ी पंजीकरण') }}
          />
          <Stack.Screen
            name="my-player-id"
            options={{ ...headerOpts, title: tr('My Player ID', 'मेरी प्लेयर आईडी') }}
          />
          <Stack.Screen
            name="verified-player/[id]"
            options={{ ...headerOpts, title: tr('Player Card', 'प्लेयर कार्ड') }}
          />
          <Stack.Screen
            name="academies/index"
            options={{ ...headerOpts, title: tr('Sports Academies', 'स्पोर्ट्स एकेडमी') }}
          />
          <Stack.Screen
            name="academies/[id]"
            options={{ ...headerOpts, title: tr('Academy', 'एकेडमी') }}
          />
          <Stack.Screen
            name="academies/register"
            options={{ ...headerOpts, title: tr('Register Academy', 'एकेडमी पंजीकृत करें') }}
          />
          <Stack.Screen
            name="my-academy"
            options={{ ...headerOpts, title: tr('My Academy', 'मेरी एकेडमी') }}
          />
          <Stack.Screen
            name="following"
            options={{ ...headerOpts, title: tr('Following', 'फ़ॉलोइंग') }}
          />
          <Stack.Screen
            name="updates/index"
            options={{ ...headerOpts, headerShown: false, title: tr('Explore', 'एक्सप्लोर') }}
          />
          <Stack.Screen
            name="updates/[id]"
            options={{ ...headerOpts, title: tr('Post', 'पोस्ट') }}
          />
          <Stack.Screen
            name="groups/invite/[code]"
            options={{ ...headerOpts, title: tr('Group Invitation', 'ग्रुप आमंत्रण') }}
          />
          <Stack.Screen
            name="messages"
            options={{ ...headerOpts, headerShown: false, title: tr('Messages', 'मैसेज') }}
          />
          <Stack.Screen
            name="notifications"
            options={{ ...headerOpts, title: tr('Notifications', 'सूचनाएं') }}
          />
          <Stack.Screen
            name="users/[id]"
            options={{ ...headerOpts, title: tr('Profile', 'प्रोफ़ाइल') }}
          />
          <Stack.Screen
            name="skills/[id]"
            options={{ ...headerOpts, headerShown: false, title: tr('Skills', 'स्किल्स') }}
          />
          <Stack.Screen
            name="qr-scanner"
            options={{ ...headerOpts, headerShown: false, title: tr('Scan QR', 'QR स्कैन करें') }}
          />
          <Stack.Screen
            name="studio"
            options={{ ...headerOpts, headerShown: false, title: tr('Studio', 'स्टूडियो') }}
          />
          <Stack.Screen
            name="story-settings"
            options={{ ...headerOpts, title: tr('Story Settings', 'स्टोरी सेटिंग्स') }}
          />
          <Stack.Screen
            name="grounds"
            options={{ ...headerOpts, title: tr('Open Grounds', 'ओपन ग्राउंड') }}
          />
        </Stack>
      </View>

      <FloatingMiniPlayer />
      <GlobalBottomBar />
      <ChatRadialShortcutsOverlay />
      <ActiveAlarmOverlay />
      <NearMeModal />
      <ApprovalCelebrationOverlay />
      <BiometricLockGate />
    </View>
  );
}

const shellStyles = StyleSheet.create({
  root: {
    flex: 1,
  },
  stackWrap: {
    flex: 1,
  },
  hiddenStack: {
    display: 'none',
  },
});

export default function RootLayout() {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: 1,
            staleTime: 30_000,
          },
        },
      })
  );

  useEffect(() => {
    void hydrateQueryClient(queryClient);
    return subscribeQueryClientPersistence(queryClient);
  }, [queryClient]);

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <LanguageProvider>
            <LocationProvider>
              <ToastProvider>
                <PreferencesProvider>
                  <MiniPlayerProvider>
                    <AuthProvider>
                      <ChatShortcutsProvider>
                        <StorySettingsProvider>
                          <PrimaryPagerProvider>
                            <ThemedAppShell />
                          </PrimaryPagerProvider>
                        </StorySettingsProvider>
                      </ChatShortcutsProvider>
                    </AuthProvider>
                  </MiniPlayerProvider>
                </PreferencesProvider>
              </ToastProvider>
            </LocationProvider>
          </LanguageProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
