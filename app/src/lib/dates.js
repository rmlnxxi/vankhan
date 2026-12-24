// Ngày âm lịch, dịp lễ: cùng thuật toán và cùng quy tắc với web (src/build/build.js)
import LC from '../data/lunar-calendar';
import { EVENTS, prayer } from './content';

export { LC };

const pad = (n) => (n < 10 ? '0' : '') + n;
export const vnDate = (s) => pad(s.d) + '/' + pad(s.m) + '/' + s.y;
export const iso = (s) => s.y + '-' + pad(s.m) + '-' + pad(s.d);

// Hôm nay theo giờ Việt Nam (GMT+7), không phụ thuộc múi giờ máy
export function todayVN(now = new Date()) {
  const t = new Date(now.getTime() + 7 * 3600 * 1000);
  return { d: t.getUTCDate(), m: t.getUTCMonth() + 1, y: t.getUTCFullYear() };
}
export const jdOf = (s) => LC.jdFromDate(s.d, s.m, s.y);
export const todayJd = () => jdOf(todayVN());

export function dayInfo(jd) {
  const s = LC.jdToDate(jd);
  const l = LC.solar2lunar(s.d, s.m, s.y);
  const star = LC.dayStar(jd, l.month);
  const h = LC.hours(jd);
  return {
    jd,
    s,
    l,
    wd: LC.WEEKDAYS[LC.weekday(jd)],
    canDay: LC.canChiDay(jd),
    canMonth: LC.canChiMonth(l.month, l.year),
    canYear: LC.canChiYear(l.year),
    star,
    good: star.good,
    goodHours: h.good.map((i) => ({ chi: LC.CHI[i], range: LC.hourRange(i) })),
    badHours: h.bad.map((i) => ({ chi: LC.CHI[i], range: LC.hourRange(i) })),
    tiet: LC.tietKhi(jd),
    dir: LC.directions(jd),
    clash: LC.clash(jd),
    events: eventsOn(s, l),
  };
}

export const lunarLabel = (l) => 'Ngày ' + l.day + ' ' + LC.lunarMonthName(l.month, l.leap) + ' năm ' + LC.canChiYear(l.year);

export function eventsOn(s, l) {
  const out = [];
  EVENTS.lunar.forEach((e) => {
    if (!l.leap && e.day === l.day && e.month === l.month) out.push({ lunar: true, ...e });
  });
  if (l.month === 12 && !l.leap && l.day === LC.lunarMonthLength(l)) out.push({ lunar: true, ...EVENTS.newYearEve });
  EVENTS.solar.forEach((e) => {
    if (e.day === s.d && e.month === s.m) out.push(e);
  });
  (EVENTS.tiet || []).forEach((e) => {
    if (LC.tietStart && LC.tietStart(LC.jdFromDate(s.d, s.m, s.y), e.tiet)) out.push(e);
  });
  return out;
}

export function upcomingEvents(fromJd, days, max) {
  const list = [];
  for (let jd = fromJd; jd < fromJd + days && list.length < max; jd++) {
    const s = LC.jdToDate(jd);
    const l = LC.solar2lunar(s.d, s.m, s.y);
    eventsOn(s, l).forEach((e) => {
      if (list.length < max) list.push({ jd, s, l, e, diff: jd - fromJd });
    });
  }
  return list;
}

export const countdown = (diff) => (diff === 0 ? 'Hôm nay' : diff === 1 ? 'Ngày mai' : 'Còn ' + diff + ' ngày');

// Quy tắc ngày của bài khấn (dateRule) có rơi vào ngày jd không
export function occursOn(rule, jd) {
  const s = LC.jdToDate(jd);
  const l = LC.solar2lunar(s.d, s.m, s.y);
  if (rule.type === 'monthly') return l.day === rule.day;
  if (rule.type === 'solar') return s.d === rule.day && s.m === rule.month;
  if (rule.type === 'yearly') return !l.leap && l.day === rule.day && l.month === rule.month;
  if (rule.type === 'tiet') return !!LC.tietStart && LC.tietStart(jd, rule.tiet);
  if (rule.type === 'new-year-eve') {
    const n = LC.jdToDate(jd + 1);
    const ln = LC.solar2lunar(n.d, n.m, n.y);
    return ln.day === 1 && ln.month === 1 && !ln.leap;
  }
  return false;
}

export function nextOccurrence(rule, fromJd) {
  if (!rule) return null;
  for (let jd = fromJd; jd < fromJd + 400; jd++) if (occursOn(rule, jd)) return jd;
  return null;
}

// Dịp có bài khấn sắp đến, kèm số ngày báo trước (lead) như khung "Sắp đến" ở trang chủ web
export function spotlight(fromJd) {
  const list = upcomingEvents(fromJd, 400, 60).filter((x) => x.e.prayer && prayer(x.e.prayer));
  return list.find((x) => x.diff <= (x.e.lead || 7)) || null;
}

// Ngày giỗ âm lịch: ngày dương của lần giỗ kế tiếp. Tháng thiếu (không có ngày 30) → lấy ngày cuối tháng.
export function nextLunarAnniversary(day, month, fromJd) {
  const f = LC.jdToDate(fromJd);
  const ly0 = LC.solar2lunar(f.d, f.m, f.y).year;
  for (let ly = ly0 - 1; ly <= ly0 + 2; ly++) {
    let d = day;
    let s = LC.lunar2solar(d, month, ly, 0);
    // lunar2solar trả ngày lệch tháng nếu tháng đó không có ngày 30
    while (d > 28) {
      const back = LC.solar2lunar(s.d, s.m, s.y);
      if (back.day === d && back.month === month) break;
      d--;
      s = LC.lunar2solar(d, month, ly, 0);
    }
    const jd = jdOf(s);
    if (jd >= fromJd) return { jd, s, l: LC.solar2lunar(s.d, s.m, s.y) };
  }
  return null;
}

// Lưới tháng dương lịch, tuần bắt đầu Thứ Hai
export function monthGrid(y, m) {
  const first = LC.jdFromDate(1, m, y);
  const wd = LC.weekday(first); // 0 = CN
  const start = first - ((wd + 6) % 7);
  const nextFirst = m === 12 ? LC.jdFromDate(1, 1, y + 1) : LC.jdFromDate(1, m + 1, y);
  const weeks = Math.ceil((nextFirst - start) / 7);
  const cells = [];
  for (let i = 0; i < weeks * 7; i++) {
    const jd = start + i;
    const s = LC.jdToDate(jd);
    const l = LC.solar2lunar(s.d, s.m, s.y);
    cells.push({ jd, s, l, inMonth: s.m === m, good: LC.dayStar(jd, l.month).good, hasEvent: eventsOn(s, l).length > 0 });
  }
  return cells;
}

// Các dịp trong một ngày (để hiện ở tab Lịch âm): ngày lễ + mùng 1/Rằm hằng tháng (nếu ngày đó chưa có lễ lớn)
export function occasionsOn(jd) {
  const s = LC.jdToDate(jd);
  const l = LC.solar2lunar(s.d, s.m, s.y);
  const list = eventsOn(s, l).map((e) => ({ name: e.name, prayer: e.prayer && prayer(e.prayer) ? e.prayer : null }));
  if ((l.day === 1 || l.day === 15) && !list.some((x) => x.prayer)) {
    const name = (l.day === 1 ? 'Mùng 1 ' : 'Rằm ') + LC.lunarMonthName(l.month, l.leap);
    list.unshift({ name, prayer: l.day === 1 ? 'mung-1' : 'ram' });
  }
  return list;
}

// Ngày giỗ (người dùng tự thêm) rơi vào ngày jd
export const giosOn = (jd, gioList) =>
  gioList.filter((g) => {
    const n = nextLunarAnniversary(g.day, g.month, jd);
    return n && n.jd === jd;
  });

// "Thứ Bảy, 30/01/2027"
export const wdDate = (jd) => LC.WEEKDAYS[LC.weekday(jd)] + ', ' + vnDate(LC.jdToDate(jd));
