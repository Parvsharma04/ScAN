import { useEffect, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ApiError } from '@/api/client';
import { Toast } from '@/components';
import { useSession } from '@/stores/session';
import { useSettings } from '@/stores/settings';
import { useTheme } from '@/theme';

/** Screens anyone can see without a session. */
const PUBLIC_ROUTES = ['index', 'onboarding', 'login', 'privacy'];

function makeQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        // Don't retry things that won't fix themselves (bad request, not found, signed out).
        retry: (count, error) =>
          count < 2 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
      },
    },
  });
}

export default function RootLayout() {
  const [queryClient] = useState(makeQueryClient);
  const { colors, dark } = useTheme();
  const ready = useSession((s) => s.ready);
  const token = useSession((s) => s.token);
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    void useSettings.getState().load();
    void useSession.getState().load();
  }, []);

  // Signed out (or session expired) while inside the app: go back to the start.
  useEffect(() => {
    if (!ready) return;
    const route = segments[0] ?? 'index';
    if (!token && !PUBLIC_ROUTES.includes(route)) {
      queryClient.clear();
      router.replace('/onboarding');
    }
  }, [ready, token, segments, router, queryClient]);

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <StatusBar style={dark ? 'light' : 'dark'} />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.background },
            headerStyle: { backgroundColor: colors.background },
            headerTintColor: colors.primary,
            headerTitleStyle: { color: colors.text },
            headerShadowVisible: false,
          }}
        >
          <Stack.Screen name="add" options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom' }} />
          <Stack.Screen name="item/[id]" options={{ headerShown: true, title: 'Edit item' }} />
          <Stack.Screen name="recipe/[id]" options={{ headerShown: true, title: '' }} />
          <Stack.Screen name="cooking/[id]" options={{ headerShown: true, title: 'Cooking' }} />
          <Stack.Screen name="account" options={{ headerShown: true, title: 'You' }} />
          <Stack.Screen name="login" options={{ headerShown: true, title: '' }} />
          <Stack.Screen name="privacy" options={{ headerShown: true, title: 'Privacy policy' }} />
        </Stack>
        <Toast />
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
