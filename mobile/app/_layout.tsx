import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { ErrorBoundaryProps, Stack, router } from 'expo-router';
import { AuthProvider } from '../src/context/AuthContext';
import { ThemeProvider, useTheme } from '../src/context/ThemeContext';
import { LanguageProvider } from '../src/context/LanguageContext';
import { LocationProvider } from '../src/context/LocationContext';
import { ToastProvider } from '../src/context/ToastContext';
import { NearMeModal } from '../src/components/location/NearMeModal';
import { GlobalBottomBar } from '../src/components/layout/GlobalBottomBar';
import { COLORS } from '../src/theme/colors';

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
  const { colors, isDark } = useTheme();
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
      <View style={shellStyles.stackWrap}>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.bg },
            animation: 'slide_from_right',
          }}
        >
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="match/[id]" options={{ ...headerOpts, title: 'Match' }} />
          <Stack.Screen
            name="tournament/[id]"
            options={{ ...headerOpts, title: 'Tournament' }}
          />
          <Stack.Screen
            name="tournament/create"
            options={{ ...headerOpts, title: 'Create Tournament' }}
          />
          <Stack.Screen name="login" options={{ ...headerOpts, title: 'Sign In' }} />
          <Stack.Screen
            name="register"
            options={{ ...headerOpts, title: 'Create Account' }}
          />
          <Stack.Screen
            name="replays"
            options={{ ...headerOpts, title: 'Replays & Highlights' }}
          />
          <Stack.Screen name="search" options={{ ...headerOpts, title: 'Search' }} />
          <Stack.Screen
            name="calendar"
            options={{ ...headerOpts, title: 'Match Calendar' }}
          />
          <Stack.Screen
            name="leaderboards"
            options={{ ...headerOpts, title: 'Leaderboards' }}
          />
          <Stack.Screen name="teams/index" options={{ ...headerOpts, title: 'Teams' }} />
          <Stack.Screen name="teams/[id]" options={{ ...headerOpts, title: 'Team' }} />
          <Stack.Screen
            name="teams/invite/[code]"
            options={{ ...headerOpts, title: 'Team Invitation' }}
          />
          <Stack.Screen
            name="players/index"
            options={{ ...headerOpts, title: 'Players' }}
          />
          <Stack.Screen
            name="players/[id]"
            options={{ ...headerOpts, title: 'Player' }}
          />
          <Stack.Screen
            name="players/id/[identifier]"
            options={{ ...headerOpts, title: 'Player Card' }}
          />
          <Stack.Screen
            name="players/register"
            options={{ ...headerOpts, title: 'Player Registration' }}
          />
          <Stack.Screen
            name="my-player-id"
            options={{ ...headerOpts, title: 'My Player ID' }}
          />
          <Stack.Screen
            name="verified-player/[id]"
            options={{ ...headerOpts, title: 'Player Card' }}
          />
          <Stack.Screen
            name="academies/index"
            options={{ ...headerOpts, title: 'Sports Academies' }}
          />
          <Stack.Screen
            name="academies/[id]"
            options={{ ...headerOpts, title: 'Academy' }}
          />
          <Stack.Screen
            name="academies/register"
            options={{ ...headerOpts, title: 'Register Academy' }}
          />
          <Stack.Screen
            name="my-academy"
            options={{ ...headerOpts, title: 'My Academy' }}
          />
          <Stack.Screen
            name="following"
            options={{ ...headerOpts, title: 'Following' }}
          />
          <Stack.Screen
            name="updates/index"
            options={{ ...headerOpts, headerShown: false, title: 'Explore' }}
          />
          <Stack.Screen
            name="updates/[id]"
            options={{ ...headerOpts, title: 'Post' }}
          />
          <Stack.Screen
            name="groups/invite/[code]"
            options={{ ...headerOpts, title: 'Group Invitation' }}
          />
          <Stack.Screen
            name="messages"
            options={{ ...headerOpts, headerShown: false, title: 'Messages' }}
          />
          <Stack.Screen
            name="notifications"
            options={{ ...headerOpts, title: 'Notifications' }}
          />
          <Stack.Screen
            name="users/[id]"
            options={{ ...headerOpts, title: 'Profile' }}
          />
        </Stack>
      </View>
      <GlobalBottomBar />
      <NearMeModal />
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

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <LanguageProvider>
            <LocationProvider>
              <ToastProvider>
                <AuthProvider>
                  <ThemedAppShell />
                </AuthProvider>
              </ToastProvider>
            </LocationProvider>
          </LanguageProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
