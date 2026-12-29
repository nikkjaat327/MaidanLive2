import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { ErrorBoundaryProps, Stack, router } from 'expo-router';
import { AuthProvider } from '../src/context/AuthContext';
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
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
  },
  message: {
    color: COLORS.textSecondary,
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
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 10,
  },
  secondaryText: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '600',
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
        <AuthProvider>
          <StatusBar style="light" />
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: COLORS.bg },
              animation: 'slide_from_right',
            }}
          >
            <Stack.Screen name="(tabs)" />
            <Stack.Screen
              name="match/[id]"
              options={{
                headerShown: true,
                title: 'Match',
                headerStyle: { backgroundColor: COLORS.surface },
                headerTintColor: COLORS.textPrimary,
                headerShadowVisible: false,
              }}
            />
            <Stack.Screen
              name="tournament/[id]"
              options={{
                headerShown: true,
                title: 'Tournament',
                headerStyle: { backgroundColor: COLORS.surface },
                headerTintColor: COLORS.textPrimary,
                headerShadowVisible: false,
              }}
            />
            <Stack.Screen
              name="login"
              options={{
                headerShown: true,
                title: 'Sign In',
                headerStyle: { backgroundColor: COLORS.surface },
                headerTintColor: COLORS.textPrimary,
                headerShadowVisible: false,
              }}
            />
            <Stack.Screen
              name="register"
              options={{
                headerShown: true,
                title: 'Create Account',
                headerStyle: { backgroundColor: COLORS.surface },
                headerTintColor: COLORS.textPrimary,
                headerShadowVisible: false,
              }}
            />
            <Stack.Screen
              name="replays"
              options={{
                headerShown: true,
                title: 'Replays & Highlights',
                headerStyle: { backgroundColor: COLORS.surface },
                headerTintColor: COLORS.textPrimary,
                headerShadowVisible: false,
              }}
            />
            <Stack.Screen
              name="search"
              options={{
                headerShown: true,
                title: 'Search',
                headerStyle: { backgroundColor: COLORS.surface },
                headerTintColor: COLORS.textPrimary,
                headerShadowVisible: false,
              }}
            />
            <Stack.Screen
              name="calendar"
              options={{
                headerShown: true,
                title: 'Match Calendar',
                headerStyle: { backgroundColor: COLORS.surface },
                headerTintColor: COLORS.textPrimary,
                headerShadowVisible: false,
              }}
            />
            <Stack.Screen
              name="leaderboards"
              options={{
                headerShown: true,
                title: 'Leaderboards',
                headerStyle: { backgroundColor: COLORS.surface },
                headerTintColor: COLORS.textPrimary,
                headerShadowVisible: false,
              }}
            />
            <Stack.Screen
              name="teams/index"
              options={{
                headerShown: true,
                title: 'Teams',
                headerStyle: { backgroundColor: COLORS.surface },
                headerTintColor: COLORS.textPrimary,
                headerShadowVisible: false,
              }}
            />
            <Stack.Screen
              name="teams/[id]"
              options={{
                headerShown: true,
                title: 'Team',
                headerStyle: { backgroundColor: COLORS.surface },
                headerTintColor: COLORS.textPrimary,
                headerShadowVisible: false,
              }}
            />
            <Stack.Screen
              name="teams/invite/[code]"
              options={{
                headerShown: true,
                title: 'Team Invitation',
                headerStyle: { backgroundColor: COLORS.surface },
                headerTintColor: COLORS.textPrimary,
                headerShadowVisible: false,
              }}
            />
            <Stack.Screen
              name="players/index"
              options={{
                headerShown: true,
                title: 'Players',
                headerStyle: { backgroundColor: COLORS.surface },
                headerTintColor: COLORS.textPrimary,
                headerShadowVisible: false,
              }}
            />
            <Stack.Screen
              name="players/[id]"
              options={{
                headerShown: true,
                title: 'Player',
                headerStyle: { backgroundColor: COLORS.surface },
                headerTintColor: COLORS.textPrimary,
                headerShadowVisible: false,
              }}
            />
            <Stack.Screen
              name="players/id/[identifier]"
              options={{
                headerShown: true,
                title: 'Player Card',
                headerStyle: { backgroundColor: COLORS.surface },
                headerTintColor: COLORS.textPrimary,
                headerShadowVisible: false,
              }}
            />
            <Stack.Screen
              name="players/register"
              options={{
                headerShown: true,
                title: 'Player Registration',
                headerStyle: { backgroundColor: COLORS.surface },
                headerTintColor: COLORS.textPrimary,
                headerShadowVisible: false,
              }}
            />
            <Stack.Screen
              name="my-player-id"
              options={{
                headerShown: true,
                title: 'My Player ID',
                headerStyle: { backgroundColor: COLORS.surface },
                headerTintColor: COLORS.textPrimary,
                headerShadowVisible: false,
              }}
            />
            <Stack.Screen
              name="verified-player/[id]"
              options={{
                headerShown: true,
                title: 'Player Card',
                headerStyle: { backgroundColor: COLORS.surface },
                headerTintColor: COLORS.textPrimary,
                headerShadowVisible: false,
              }}
            />
            <Stack.Screen
              name="academies/index"
              options={{
                headerShown: true,
                title: 'Sports Academies',
                headerStyle: { backgroundColor: COLORS.surface },
                headerTintColor: COLORS.textPrimary,
                headerShadowVisible: false,
              }}
            />
            <Stack.Screen
              name="academies/[id]"
              options={{
                headerShown: true,
                title: 'Academy',
                headerStyle: { backgroundColor: COLORS.surface },
                headerTintColor: COLORS.textPrimary,
                headerShadowVisible: false,
              }}
            />
            <Stack.Screen
              name="academies/register"
              options={{
                headerShown: true,
                title: 'Register Academy',
                headerStyle: { backgroundColor: COLORS.surface },
                headerTintColor: COLORS.textPrimary,
                headerShadowVisible: false,
              }}
            />
            <Stack.Screen
              name="my-academy"
              options={{
                headerShown: true,
                title: 'My Academy',
                headerStyle: { backgroundColor: COLORS.surface },
                headerTintColor: COLORS.textPrimary,
                headerShadowVisible: false,
              }}
            />
            <Stack.Screen
              name="following"
              options={{
                headerShown: true,
                title: 'Following',
                headerStyle: { backgroundColor: COLORS.surface },
                headerTintColor: COLORS.textPrimary,
                headerShadowVisible: false,
              }}
            />
            <Stack.Screen
              name="updates/index"
              options={{
                headerShown: true,
                title: 'Community Updates',
                headerStyle: { backgroundColor: COLORS.surface },
                headerTintColor: COLORS.textPrimary,
                headerShadowVisible: false,
              }}
            />
            <Stack.Screen
              name="updates/[id]"
              options={{
                headerShown: true,
                title: 'Update',
                headerStyle: { backgroundColor: COLORS.surface },
                headerTintColor: COLORS.textPrimary,
                headerShadowVisible: false,
              }}
            />
            <Stack.Screen
              name="groups/invite/[code]"
              options={{
                headerShown: true,
                title: 'Group Invitation',
                headerStyle: { backgroundColor: COLORS.surface },
                headerTintColor: COLORS.textPrimary,
                headerShadowVisible: false,
              }}
            />
            <Stack.Screen
              name="messages"
              options={{
                headerShown: true,
                title: 'Messages',
                headerStyle: { backgroundColor: COLORS.surface },
                headerTintColor: COLORS.textPrimary,
                headerShadowVisible: false,
              }}
            />
            <Stack.Screen
              name="notifications"
              options={{
                headerShown: true,
                title: 'Notifications',
                headerStyle: { backgroundColor: COLORS.surface },
                headerTintColor: COLORS.textPrimary,
                headerShadowVisible: false,
              }}
            />
            <Stack.Screen
              name="users/[id]"
              options={{
                headerShown: true,
                title: 'Profile',
                headerStyle: { backgroundColor: COLORS.surface },
                headerTintColor: COLORS.textPrimary,
                headerShadowVisible: false,
              }}
            />
          </Stack>
        </AuthProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
