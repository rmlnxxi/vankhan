import { useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts, NotoSerif_400Regular, NotoSerif_700Bold } from '@expo-google-fonts/noto-serif';
import * as Notifications from 'expo-notifications';
import * as SplashScreen from 'expo-splash-screen';
import { StoreProvider, useStore } from '../lib/store';
import { reschedule } from '../lib/reminders';
import { checkForContentUpdate, loadCachedContent } from '../lib/update';
import { C, F } from '../theme';

// Giữ màn hình chờ (logo) đến khi nạp xong font và nội dung
SplashScreen.preventAutoHideAsync().catch(() => {});

// Bấm vào thông báo nhắc lịch → mở đúng bài khấn
function useNotificationRoute() {
  const router = useRouter();
  useEffect(() => {
    if (Platform.OS === 'web') return undefined;
    const go = (n) => {
      const url = n.request.content.data && n.request.content.data.url;
      if (typeof url === 'string') {
        router.push(url + (url.includes('?') ? '&' : '?') + 't=' + Date.now());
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

// Kiểm tra bài mới khi mở app và mỗi lần quay lại app (giới hạn 6 tiếng/lần trong update.js)
function useContentUpdate() {
  useEffect(() => {
    checkForContentUpdate();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && checkForContentUpdate());
    return () => sub.remove();
  }, []);
}

function Nav() {
  useNotificationRoute();
  useReminderSync();
  useContentUpdate();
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
  // Nạp bài đã tải về (nếu mới hơn bản đóng gói) trước khi vẽ màn hình nào
  const [contentReady, setContentReady] = useState(false);
  useEffect(() => {
    loadCachedContent().finally(() => setContentReady(true));
  }, []);
  const ready = loaded && contentReady;
  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);
  if (!ready) return null;
  return (
    <StoreProvider>
      <StatusBar style="light" />
      <Nav />
    </StoreProvider>
  );
}
