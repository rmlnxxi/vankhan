/*
 * lunar-calendar.js – Lịch âm Việt Nam (thuật toán Hồ Ngọc Đức, múi giờ +7)
 * Thuần logic, không phụ thuộc DOM → dùng lại được cho web, React Native, Capacitor.
 * Web: window.LunarCalendar · Node/RN: require('./lunar-calendar')
 */
(function (root) {
  'use strict';
  var PI = Math.PI, TZ = 7, INT = Math.floor;

  function jdFromDate(dd, mm, yy) {
    var a = INT((14 - mm) / 12), y = yy + 4800 - a, m = mm + 12 * a - 3;
    var jd = dd + INT((153 * m + 2) / 5) + 365 * y + INT(y / 4) - INT(y / 100) + INT(y / 400) - 32045;
    if (jd < 2299161) jd = dd + INT((153 * m + 2) / 5) + 365 * y + INT(y / 4) - 32083;
    return jd;
  }
  function jdToDate(jd) {
    var a, b, c;
    if (jd > 2299160) { a = jd + 32044; b = INT((4 * a + 3) / 146097); c = a - INT(b * 146097 / 4); }
    else { b = 0; c = jd + 32082; }
    var d = INT((4 * c + 3) / 1461), e = c - INT(1461 * d / 4), m = INT((5 * e + 2) / 153);
    return { d: e - INT((153 * m + 2) / 5) + 1, m: m + 3 - 12 * INT(m / 10), y: b * 100 + d - 4800 + INT(m / 10) };
  }
  function newMoon(k) {
    var T = k / 1236.85, T2 = T * T, T3 = T2 * T, dr = PI / 180;
    var Jd1 = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3;
    Jd1 += 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * dr);
    var M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3;
    var Mpr = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3;
    var F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;
    var C1 = (0.1734 - 0.000393 * T) * Math.sin(M * dr) + 0.0021 * Math.sin(2 * dr * M);
    C1 = C1 - 0.4068 * Math.sin(Mpr * dr) + 0.0161 * Math.sin(dr * 2 * Mpr);
    C1 -= 0.0004 * Math.sin(dr * 3 * Mpr);
    C1 = C1 + 0.0104 * Math.sin(dr * 2 * F) - 0.0051 * Math.sin(dr * (M + Mpr));
    C1 = C1 - 0.0074 * Math.sin(dr * (M - Mpr)) + 0.0004 * Math.sin(dr * (2 * F + M));
    C1 = C1 - 0.0004 * Math.sin(dr * (2 * F - M)) - 0.0006 * Math.sin(dr * (2 * F + Mpr));
    C1 = C1 + 0.0010 * Math.sin(dr * (2 * F - Mpr)) + 0.0005 * Math.sin(dr * (2 * Mpr + M));
    var dt = T < -11 ? 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3
                     : -0.000278 + 0.000265 * T + 0.000262 * T2;
    return Jd1 + C1 - dt;
  }
  function sunLongitude(jdn) {
    var T = (jdn - 2451545.0) / 36525, T2 = T * T, dr = PI / 180;
    var M = 357.52910 + 35999.05030 * T - 0.0001559 * T2 - 0.00000048 * T * T2;
    var L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2;
    var DL = (1.914600 - 0.004817 * T - 0.000014 * T2) * Math.sin(dr * M);
    DL = DL + (0.019993 - 0.000101 * T) * Math.sin(dr * 2 * M) + 0.000290 * Math.sin(dr * 3 * M);
    var L = (L0 + DL) * dr;
    return L - PI * 2 * INT(L / (PI * 2));
  }
  function getSunLong(dn) { return INT(sunLongitude(dn - 0.5 - TZ / 24) / PI * 6); }
  function getNewMoonDay(k) { return INT(newMoon(k) + 0.5 + TZ / 24); }
  function getLunarMonth11(yy) {
    var off = jdFromDate(31, 12, yy) - 2415021, k = INT(off / 29.530588853), nm = getNewMoonDay(k);
    if (getSunLong(nm) >= 9) nm = getNewMoonDay(k - 1);
    return nm;
  }
  function getLeapMonthOffset(a11) {
    var k = INT((a11 - 2415021.076998695) / 29.530588853 + 0.5), last, i = 1, arc = getSunLong(getNewMoonDay(k + i));
    do { last = arc; i++; arc = getSunLong(getNewMoonDay(k + i)); } while (arc !== last && i < 14);
    return i - 1;
  }

  var cache = {};
  /** Dương → Âm. Trả về {day, month, year, leap, jd, monthStart} */
  function solar2lunar(dd, mm, yy) {
    var key = dd + '/' + mm + '/' + yy;
    if (cache[key]) return cache[key];
    var dn = jdFromDate(dd, mm, yy), k = INT((dn - 2415021.076998695) / 29.530588853), ms = getNewMoonDay(k + 1);
    if (ms > dn) ms = getNewMoonDay(k);
    var a11 = getLunarMonth11(yy), b11 = a11, ly;
    if (a11 >= ms) { ly = yy; a11 = getLunarMonth11(yy - 1); } else { ly = yy + 1; b11 = getLunarMonth11(yy + 1); }
    var ld = dn - ms + 1, diff = INT((ms - a11) / 29), leap = 0, lm = diff + 11;
    if (b11 - a11 > 365) {
      var lmd = getLeapMonthOffset(a11);
      if (diff >= lmd) { lm = diff + 10; if (diff === lmd) leap = 1; }
    }
    if (lm > 12) lm -= 12;
    if (lm >= 11 && diff < 4) ly -= 1;
    return (cache[key] = { day: ld, month: lm, year: ly, leap: leap, jd: dn, monthStart: ms });
  }
  /** Âm → Dương. Trả về {d,m,y} hoặc null */
  function lunar2solar(ld, lm, ly, leap) {
    var a11, b11;
    if (lm < 11) { a11 = getLunarMonth11(ly - 1); b11 = getLunarMonth11(ly); }
    else { a11 = getLunarMonth11(ly); b11 = getLunarMonth11(ly + 1); }
    var k = INT(0.5 + (a11 - 2415021.076998695) / 29.530588853), off = lm - 11;
    if (off < 0) off += 12;
    if (b11 - a11 > 365) {
      var lo = getLeapMonthOffset(a11), lpm = lo - 2;
      if (lpm < 0) lpm += 12;
      if (leap && lm !== lpm) return null;
      if (leap || off >= lo) off += 1;
    } else if (leap) return null;
    return jdToDate(getNewMoonDay(k + off) + ld - 1);
  }
  function lunarMonthLength(l) {
    var nk = INT((l.monthStart - 2415021.076998695) / 29.530588853 + 0.5), next = getNewMoonDay(nk + 1);
    if (next <= l.monthStart) next = getNewMoonDay(nk + 2);
    return next - l.monthStart;
  }

  /* ---------- Can chi, hoàng đạo ---------- */
  var CAN = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'];
  var CHI = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
  var WEEKDAYS = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  var LUNAR_MONTHS = ['Giêng', 'Hai', 'Ba', 'Tư', 'Năm', 'Sáu', 'Bảy', 'Tám', 'Chín', 'Mười', 'Mười Một', 'Chạp'];
  var TIET_KHI = ['Xuân phân', 'Thanh minh', 'Cốc vũ', 'Lập hạ', 'Tiểu mãn', 'Mang chủng', 'Hạ chí', 'Tiểu thử', 'Đại thử', 'Lập thu', 'Xử thử', 'Bạch lộ', 'Thu phân', 'Hàn lộ', 'Sương giáng', 'Lập đông', 'Tiểu tuyết', 'Đại tuyết', 'Đông chí', 'Tiểu hàn', 'Đại hàn', 'Lập xuân', 'Vũ thủy', 'Kinh trập'];
  var GIO_HD = ['110100101100', '001101001011', '110011010010', '101100110100', '001011001101', '010010110011'];
  var THAN = [['Thanh Long', 1], ['Minh Đường', 1], ['Thiên Hình', 0], ['Chu Tước', 0], ['Kim Quỹ', 1], ['Thiên Đức', 1], ['Bạch Hổ', 0], ['Ngọc Đường', 1], ['Thiên Lao', 0], ['Huyền Vũ', 0], ['Tư Mệnh', 1], ['Câu Trần', 0]];
  var HY_THAN = ['Đông Bắc', 'Tây Bắc', 'Tây Nam', 'Chính Nam', 'Đông Nam', 'Đông Bắc', 'Tây Bắc', 'Tây Nam', 'Chính Nam', 'Đông Nam'];
  var TAI_THAN = ['Đông Nam', 'Đông Nam', 'Chính Đông', 'Chính Đông', 'Chính Bắc', 'Chính Nam', 'Tây Nam', 'Tây Nam', 'Chính Tây', 'Tây Bắc'];

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function weekday(jd) { return (jd + 1) % 7; }
  function dayChi(jd) { return (jd + 1) % 12; }
  function canChiDay(jd) { return CAN[(jd + 9) % 10] + ' ' + CHI[(jd + 1) % 12]; }
  function canChiMonth(lm, ly) { return CAN[(ly * 12 + lm + 3) % 10] + ' ' + CHI[(lm + 1) % 12]; }
  function canChiYear(y) { return CAN[(y + 6) % 10] + ' ' + CHI[(y + 8) % 12]; }
  /** Sao trực nhật: {name, good} */
  function dayStar(jd, lm) { var t = THAN[(dayChi(jd) - ((lm - 1) % 6) * 2 + 12) % 12]; return { name: t[0], good: t[1] === 1 }; }
  function tietKhi(jd) { return TIET_KHI[INT(sunLongitude(jd + 0.5 - TZ / 24) / PI * 12) % 24]; }
  /** Ngày jd có phải ngày đầu tiên của tiết khí `name` (vd. 'Thanh minh') không */
  function tietStart(jd, name) { return tietKhi(jd) === name && tietKhi(jd - 1) !== name; }
  /** Ngày dương lịch bắt đầu tiết khí `name` trong năm dương lịch y: {d, m, y} hoặc null */
  function tietDate(name, y) { for (var jd = jdFromDate(1, 1, y), e = jdFromDate(31, 12, y); jd <= e; jd++) if (tietStart(jd, name)) return jdToDate(jd); return null; }
  function hourRange(i) { return pad((i * 2 + 23) % 24) + 'h–' + pad((i * 2 + 1) % 24) + 'h'; }
  /** Giờ hoàng đạo/hắc đạo: {good:[chiIdx], bad:[chiIdx]} */
  function hours(jd) { return hoursByChi(dayChi(jd)); }
  /** Giờ hoàng đạo theo địa chi của ngày (0 = Tý … 11 = Hợi) */
  function hoursByChi(c) {
    var p = GIO_HD[c % 6], good = [], bad = [];
    for (var i = 0; i < 12; i++) (p.charAt(i) === '1' ? good : bad).push(i);
    return { good: good, bad: bad };
  }
  function hourIndex(h) { return INT(((h + 1) % 24) / 2); }
  function lunarMonthName(lm, leap) { return 'tháng ' + LUNAR_MONTHS[lm - 1] + (leap ? ' (nhuận)' : ''); }
  function directions(jd) { var c = (jd + 9) % 10; return { hyThan: HY_THAN[c], taiThan: TAI_THAN[c] }; }
  function clash(jd) { return CHI[(dayChi(jd) + 6) % 12]; }

  /** Cửu diệu (sao chiếu mệnh): tên, tốt/xấu (1 tốt, 0 trung bình, -1 xấu), ngày cúng hằng tháng (âm lịch), số đèn, hướng, màu bài vị, chữ trên bài vị */
  var SAO = [
    ['La Hầu', -1, 8, 9, 'Bắc', 'đỏ', 'Thiên cung Thần thủ La Hầu Tinh quân'],
    ['Thổ Tú', 0, 19, 5, 'Tây', 'vàng', 'Trung ương Mậu Kỷ Thổ đức Tinh quân'],
    ['Thủy Diệu', 0, 21, 7, 'Bắc', 'đen', 'Bắc phương Nhâm Quý Thủy đức Tinh quân'],
    ['Thái Bạch', -1, 15, 8, 'Tây', 'trắng', 'Tây phương Canh Tân Kim đức Thái Bạch Tinh quân'],
    ['Thái Dương', 1, 27, 12, 'Đông', 'vàng', 'Nhật cung Thái Dương Thiên tử Tinh quân'],
    ['Vân Hớn', 0, 29, 15, 'Nam', 'đỏ', 'Nam phương Bính Đinh Hỏa đức Tinh quân'],
    ['Kế Đô', -1, 18, 21, 'Tây', 'cam', 'Thiên cung Thần vĩ Kế Đô Tinh quân'],
    ['Thái Âm', 1, 26, 7, 'Tây', 'vàng', 'Nguyệt cung Thái Âm Hoàng hậu Tinh quân'],
    ['Mộc Đức', 1, 25, 20, 'Đông', 'xanh', 'Đông phương Giáp Ất Mộc đức Tinh quân']
  ].map(function (a) { return { name: a[0], good: a[1], day: a[2], lamps: a[3], dir: a[4], color: a[5], tablet: a[6] }; });
  // Thứ tự sao theo tuổi mụ chia 9 (dư 1…8, 0 → vị trí 9): nam bắt đầu từ La Hầu, nữ từ Kế Đô
  var SAO_NAM = [0, 1, 2, 3, 4, 5, 6, 7, 8], SAO_NU = [6, 5, 8, 7, 1, 0, 4, 3, 2];
  /** Sao chiếu mệnh của người sinh năm âm lịch `birthYear` trong năm âm lịch `year` */
  function saoChieuMenh(birthYear, year, female) { var age = year - birthYear + 1, r = (age - 1) % 9; return SAO[(female ? SAO_NU : SAO_NAM)[r]]; }

  var api = {
    jdFromDate: jdFromDate, jdToDate: jdToDate, solar2lunar: solar2lunar, lunar2solar: lunar2solar,
    lunarMonthLength: lunarMonthLength, weekday: weekday, canChiDay: canChiDay, canChiMonth: canChiMonth,
    canChiYear: canChiYear, dayStar: dayStar, tietKhi: tietKhi, hours: hours, hoursByChi: hoursByChi, hourRange: hourRange,
    hourIndex: hourIndex, lunarMonthName: lunarMonthName, directions: directions, clash: clash, dayChi: dayChi,
    pad: pad, tietStart: tietStart, tietDate: tietDate, saoChieuMenh: saoChieuMenh, SAO: SAO, CAN: CAN, CHI: CHI, WEEKDAYS: WEEKDAYS, LUNAR_MONTHS: LUNAR_MONTHS
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.LunarCalendar = api;
})(this);
