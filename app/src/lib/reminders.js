// Nhắc lịch bằng thông báo cục bộ (không cần máy chủ, chạy cả khi không có mạng).
// iOS chỉ giữ tối đa 64 thông báo hẹn giờ → mỗi lần mở app / đổi cài đặt, xóa hết rồi hẹn lại
// các thông báo gần nhất (tối đa MAX), như vậy luôn còn đủ cho vài tháng tới.
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { LC, countdown, nextLunarAnniversary, todayJd, upcomingEvents, vnDate } from './dates';
import { prayer } from './content';

const MAX = 60;
const CHANNEL = 'nhac-lich';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function ensurePermission(ask) {
  if (Platform.OS === 'web') return false;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Nhắc lịch cúng',
      // eslint-disable-next-line import/namespace -- có export (export * từ NotificationChannelManager.types), plugin import không lần ra
      importance: Notifications.AndroidImportance.HIGH,
    });
  }
  const cur = await Notifications.getPermissionsAsync();
  if (cur.status === 'granted') return true;
  if (!ask) return false;
  const res = await Notifications.requestPermissionsAsync();
  return res.status === 'granted';
}

// Ngày dương (theo giờ VN) + giờ → Date. Người dùng ở nước ngoài vẫn nhận theo giờ máy họ.
const at = (s, hour) => new Date(s.y, s.m - 1, s.d, hour, 0, 0);

// Danh sách thông báo dự kiến, sắp xếp theo thời gian (dùng cả để hiện "Sắp nhắc" trong app)
export function planReminders(settings, gioList, fromJd = todayJd(), days = 200) {
  const out = [];
  const add = (jd, hour, title, body, url) => {
    const s = LC.jdToDate(jd);
    out.push({ date: at(s, hour), s, title, body, url });
  };
  const H = settings.hour;

  const big = upcomingEvents(fromJd + 1, days, 40).filter((x) => x.e.prayer && prayer(x.e.prayer));
  // Ngày trùng dịp lớn (mùng 1 Tết, Rằm tháng Giêng, Rằm tháng Bảy…) đã có nhắc riêng
  const bigDays = new Set(settings.events ? big.map((x) => x.jd) : []);
  if (settings.monthly) {
    for (let jd = fromJd + 1; jd < fromJd + days; jd++) {
      const s = LC.jdToDate(jd);
      const l = LC.solar2lunar(s.d, s.m, s.y);
      if ((l.day === 1 || l.day === 15) && !bigDays.has(jd)) {
        const name = (l.day === 1 ? 'Mùng 1 ' : 'Rằm ') + LC.lunarMonthName(l.month, l.leap);
        add(jd - 1, H, 'Mai là ' + name, 'Ngày ' + vnDate(s) + '. Xem bài khấn, lễ vật cần chuẩn bị.', '/van-khan/' + (l.day === 1 ? 'mung-1' : 'ram'));
      }
    }
  }
  if (settings.events) {
    big.forEach((x) => {
      const p = prayer(x.e.prayer);
      const url = '/van-khan/' + p.slug;
      // Dịp lớn cần sắm sửa sớm: báo trước 3 ngày (hoặc 7 ngày với dịp lead ≥ 10) và tối hôm trước
      const early = (x.e.lead || 7) >= 10 ? 7 : 3;
      if (x.jd - early > fromJd) add(x.jd - early, 8, x.e.name + ': ' + countdown(early).toLowerCase(), vnDate(x.s) + '. Xem những thứ cần chuẩn bị.', url);
      add(x.jd - 1, H, 'Mai là ' + x.e.name, vnDate(x.s) + '. ' + (p.time ? 'Giờ cúng: ' + p.time : 'Xem bài khấn.'), url);
    });
  }
  if (settings.gio) {
    gioList.forEach((g) => {
      const n = nextLunarAnniversary(g.day, g.month, fromJd + 1);
      if (!n || n.jd >= fromJd + days) return;
      const when = vnDate(n.s) + ' (' + g.day + '/' + g.month + ' âm lịch)';
      if (n.jd - 3 > fromJd) add(n.jd - 3, 8, 'Còn 3 ngày đến giỗ ' + g.name, when + '. Chuẩn bị mâm cỗ, báo con cháu.', '/van-khan/ngay-gio');
      add(n.jd - 1, H, 'Mai là giỗ ' + g.name, when + '. Xem văn khấn ngày giỗ.', '/van-khan/ngay-gio');
    });
  }
  const now = Date.now();
  return out.filter((x) => x.date.getTime() > now).sort((a, b) => a.date - b.date);
}

export async function reschedule(state) {
  if (Platform.OS === 'web') return { scheduled: 0 };
  const ok = await ensurePermission(false);
  // Xóa các nhắc lịch đã hẹn (giữ lại thông báo gửi thử) rồi hẹn lại
  const old = await Notifications.getAllScheduledNotificationsAsync();
  for (const n of old) {
    const d = n.content && n.content.data;
    if (!d || d.kind !== 'test') await Notifications.cancelScheduledNotificationAsync(n.identifier);
  }
  if (!ok) return { scheduled: 0, denied: true };
  const plan = planReminders(state.remind, state.gio).slice(0, MAX);
  for (const x of plan) {
    await Notifications.scheduleNotificationAsync({
      content: { title: x.title, body: x.body, data: { url: x.url } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: x.date, channelId: CHANNEL },
    });
  }
  return { scheduled: plan.length };
}

// Gửi thử một thông báo sau vài giây (nút chỉ hiện khi chạy thử qua Expo Go / bản phát triển)
export async function sendTestNotification(seconds = 10) {
  const ok = await ensurePermission(true);
  if (!ok) return false;
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Mai là Mùng 1 tháng Chạp (thông báo thử)',
      body: 'Bấm vào đây để mở bài văn khấn mùng 1. Nhắc lịch thật sẽ trông như thế này.',
      data: { url: '/van-khan/mung-1', kind: 'test' },
    },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds, channelId: CHANNEL },
  });
  return true;
}
