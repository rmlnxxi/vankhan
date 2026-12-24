import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts, NotoSerif_400Regular, NotoSerif_700Bold } from '@expo-google-fonts/noto-serif';
import * as Notifications from 'expo-notifications';
import { StoreProvider, useStore } from '../lib/store';
import { reschedule } from '../lib/reminders';
import { C, F } from '../theme';

// Bấm vào thông báo nhắc lịch → mở đúng bài khấn
function useNotificationRoute() {
  const router = useRouter();
  useEffect(() => {
    if (Platform.OS === 'web') return undefined;
    const go = (n) => {
      const url = n.request.content.data && n.request.content.data.url;
      if (typeof url === 'string') {
        router.push(url);
        Notifications.clearLastNotificationResponse();
      }
    };
    const last = Notifications.getLastNotificationResponse();
    if (last && last.notification) go(last.notification);
    const sub = Notifications.addNotificationResponseReceivedListener((r) => go(r.notification));
    return () => sub.remove();
  }, [router]);
}

// Hẹn lại thông báo khi mở app và mỗi khi đổi cài đặt / ngày giỗ
function useReminderSync() {
  const { state, ready } = useStore();
  const timer = useRef(null);
  useEffect(() => {
    if (!ready) return undefined;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      reschedule(state).catch(() => {});
    }, 800);
    return () => clearTimeout(timer.current);
  }, [ready, state.remind, state.gio]); // eslint-disable-line react-hooks/exhaustive-deps
}

function Nav() {
  useNotificationRoute();
  useReminderSync();
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: C.brand },
        headerTintColor: '#fff',
        headerTitleStyle: { fontFamily: F.serifBold, fontSize: 17 },
        headerBackButtonDisplayMode: 'minimal',
        contentStyle: { backgroundColor: C.bg },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
    </Stack>
  );
}

export default function RootLayout() {
  const [loaded] = useFonts({ NotoSerif_400Regular, NotoSerif_700Bold });
  if (!loaded) return null;
  return (
    <StoreProvider>
      <StatusBar style="light" />
      <Nav />
    </StoreProvider>
  );
}
