// Cập nhật bài qua mạng: không cần phát hành lại app khi sửa content/*.json trên web.
// - Lúc mở app: nếu đã tải bản mới hơn bản đóng gói thì nạp bản đó (trước khi hiện màn hình).
// - Sau đó (tối đa 6 tiếng/lần): tải version.json (~70 byte); có phiên bản mới thì tải content.json,
//   kiểm tra hợp lệ rồi lưu lại; bản mới được dùng từ lần mở app sau.
// Mất mạng, lỗi máy chủ, dữ liệu hỏng → bỏ qua, app vẫn dùng bản đang có.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CONTENT_INFO, FORMAT, applyContent, isValidContent, resetContent } from './content';

export const REMOTE = 'https://vankhan.org/app/';
const KEY = 'vk-content-v' + FORMAT;
const KEY_CHECK = 'vk-content-checked';
const EVERY = 6 * 3600 * 1000;

export async function loadCachedContent() {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return false;
    const d = JSON.parse(raw);
    if (!isValidContent(d) || !(d.builtAt > CONTENT_INFO.builtAt)) return false;
    applyContent(d, 'downloaded');
    return true;
  } catch {
    // Bản đã lưu hỏng: dùng lại bản đóng gói và xóa bản lỗi để lần sau tải lại
    try {
      resetContent();
    } catch {}
    AsyncStorage.removeItem(KEY).catch(() => {});
    return false;
  }
}

async function getJson(url, ms) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(url, { signal: ctl.signal, headers: { Accept: 'application/json' } });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.json();
  } finally {
    clearTimeout(t);
  }
}

// Trả về true nếu vừa tải được bản mới. Gọi chồng nhau (mở app + quay lại app) chỉ chạy một lần.
let running = null;
export function checkForContentUpdate(force = false) {
  if (!running) running = doCheck(force).finally(() => (running = null));
  return running;
}

async function doCheck(force) {
  try {
    const last = Number(await AsyncStorage.getItem(KEY_CHECK)) || 0;
    if (!force && Date.now() - last < EVERY) return false;
    const v = await getJson(REMOTE + 'version.json?t=' + Date.now(), 8000);
    await AsyncStorage.setItem(KEY_CHECK, String(Date.now()));
    if (!v || v.format !== FORMAT || v.version === CONTENT_INFO.version || !(v.builtAt > CONTENT_INFO.builtAt)) return false;
    const saved = await AsyncStorage.getItem(KEY);
    if (saved && JSON.parse(saved).version === v.version) return false; // đã tải, chờ lần mở sau
    const d = await getJson(REMOTE + 'content.json?v=' + v.version, 30000);
    if (!isValidContent(d) || d.version !== v.version) return false;
    await AsyncStorage.setItem(KEY, JSON.stringify(d));
    return true;
  } catch {
    return false;
  }
}
