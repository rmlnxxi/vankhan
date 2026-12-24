// Nhắc lịch bằng thông báo cục bộ (không cần máy chủ, chạy cả khi không có mạng).
// iOS chỉ giữ tối đa 64 thông báo hẹn giờ → mỗi lần mở app / đổi cài đặt, xóa hết rồi hẹn lại
// các thông báo gần nhất (tối đa MAX), như vậy luôn còn đủ cho vài tháng tới.
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { LC, iso, nextLunarAnniversary, todayJd, upcomingEvents, wdDate } from './dates';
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

// Bấm vào thông báo → tab Lịch âm, chọn sẵn ngày đó (hiện dịp, đồ cần chuẩn bị / ngày giỗ)
export const dayUrl = (s) => '/lich?d=' + iso(s);

// Danh sách thông báo dự kiến, sắp xếp theo thời gian (dùng cả để hiện "Sắp nhắc" trong app).
// Nội dung ngắn để không bị cắt: tiêu đề = khi nào + dịp gì / giỗ ai, dòng dưới = thứ, ngày.
export function planReminders(settings, gioList, fromJd = todayJd(), days = 200) {
  const out = [];
  const add = (atJd, hour, title, dayJd, extra) => {
    const s = LC.jdToDate(dayJd);
    out.push({ date: at(LC.jdToDate(atJd), hour), s, title, body: wdDate(dayJd) + (extra ? ' · ' + extra : ''), url: dayUrl(s) });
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
        add(jd - 1, H, 'Mai là ' + (l.day === 1 ? 'Mùng 1 ' : 'Rằm ') + LC.lunarMonthName(l.month, l.leap), jd);
      }
    }
  }
  if (settings.events) {
    big.forEach((x) => {
      // Dịp lớn cần sắm sửa sớm: báo trước 3 ngày (7 ngày với dịp lead ≥ 10) và tối hôm trước
      const early = (x.e.lead || 7) >= 10 ? 7 : 3;
      if (x.jd - early > fromJd) add(x.jd - early, 8, 'Còn ' + early + ' ngày: ' + x.e.name, x.jd, 'xem đồ cần chuẩn bị');
      add(x.jd - 1, H, 'Mai là ' + x.e.name, x.jd);
    });
  }
  if (settings.gio) {
    gioList.forEach((g) => {
      const n = nextLunarAnniversary(g.day, g.month, fromJd + 1);
      if (!n || n.jd >= fromJd + days) return;
      const lunar = 'âm lịch ' + g.day + '/' + g.month;
      if (n.jd - 3 > fromJd) add(n.jd - 3, 8, 'Còn 3 ngày: giỗ ' + g.name, n.jd, lunar);
      add(n.jd - 1, H, 'Mai là giỗ ' + g.name, n.jd, lunar);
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

// Gửi thử một thông báo sau vài giây (nút chỉ hiện khi chạy thử qua Expo Go / bản phát triển):
// nội dung giống hệt nhắc mùng 1 kế tiếp, bấm vào mở Lịch âm đúng ngày đó
export async function sendTestNotification(seconds = 10) {
  const ok = await ensurePermission(true);
  if (!ok) return false;
  let jd = todayJd() + 1;
  let s = LC.jdToDate(jd);
  let l = LC.solar2lunar(s.d, s.m, s.y);
  while (l.day !== 1) {
    jd++;
    s = LC.jdToDate(jd);
    l = LC.solar2lunar(s.d, s.m, s.y);
  }
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Mai là Mùng 1 ' + LC.lunarMonthName(l.month, l.leap),
      body: wdDate(jd) + ' · thông báo thử',
      data: { url: dayUrl(s), kind: 'test' },
    },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds, channelId: CHANNEL },
  });
  return true;
}
