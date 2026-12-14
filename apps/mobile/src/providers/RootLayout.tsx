import '@/i18n';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ToastHost } from '@/components/ui';
import { RepositoryProvider } from '@/repositories/RepositoryProvider';

import { LocaleSync } from './LocaleSync';
import { useAppFonts } from '@/theme/fonts';
import { colors } from '@/theme/tokens';

void SplashScreen.preventAutoHideAsync();

/** Sheets in the design (G09, G11, G24) open as form sheets over the screen that triggered them. */
const SHEETS = ['confirm-payment/[dueId]', 'record-payment/[dueId]', 'calendar/new', 'plan-limit'] as const;

export function RootLayout() {
  const { loaded, error } = useAppFonts();
  const [queryClient] = useState(() => new QueryClient());

  useEffect(() => {
    if (loaded || error) void SplashScreen.hideAsync();
  }, [loaded, error]);

  if (!loaded && !error) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <RepositoryProvider>
            <LocaleSync />
            <StatusBar style="dark" />
            <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
              {SHEETS.map((name) => (
                <Stack.Screen key={name} name={name} options={{
                    presentation: 'formSheet',
                    sheetCornerRadius: 28,
                    // Content height, on white: the default detent is full height, which on Android hid the screen
                    // behind and left the ivory stack background under the sheet body (device check, spec 002).
                    sheetAllowedDetents: 'fitToContents',
                    contentStyle: { backgroundColor: colors.surface },
                  }}
                />
              ))}
              <Stack.Screen name="paywall" options={{ presentation: 'modal' }} />
            </Stack>
            <ToastHost />
          </RepositoryProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
