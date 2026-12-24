/* vankhan.org – calendar.js: phần lịch âm tương tác (chỉ tải ở trang chủ, Lịch âm, Giờ hoàng đạo).
   Cần lunar-calendar.js và window.VK_EVENTS (build chèn vào trang). */
(function () {
  'use strict';
  var LC = window.LunarCalendar, EV = window.VK_EVENTS || { lunar: [], solar: [] };
  if (!LC) return;
  var pad = LC.pad, CHI = LC.CHI, WD = LC.WEEKDAYS, $ = function (id) { return document.getElementById(id); };
  var IC = {
    left: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>',
    right: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>'
  };
  var n = new Date(), today = { d: n.getDate(), m: n.getMonth() + 1, y: n.getFullYear() };
  var sel = { d: today.d, m: today.m, y: today.y }, month = { m: today.m, y: today.y };
  function same(a, b) { return a.d === b.d && a.m === b.m && a.y === b.y; }
  function jdOf(s) { return LC.jdFromDate(s.d, s.m, s.y); }
  function lun(s) { return LC.solar2lunar(s.d, s.m, s.y); }
  function fmt(s) { return pad(s.d) + '/' + pad(s.m) + '/' + s.y; }
  function eventsOn(s, l) {
    var out = [];
    EV.lunar.forEach(function (e) { if (!l.leap && e.day === l.day && e.month === l.month) out.push(e); });
    if (EV.newYearEve && l.month === 12 && !l.leap && l.day === LC.lunarMonthLength(l)) out.push(EV.newYearEve);
    EV.solar.forEach(function (e) { if (e.day === s.d && e.month === s.m) out.push(e); });
    (EV.tiet || []).forEach(function (e) { if (LC.tietStart && LC.tietStart(jdOf(s), e.tiet)) out.push(e); });
    return out;
  }
  function evLink(e) { return e.prayer ? '<a href="/van-khan/' + e.prayer + '/">' + e.name + '</a>' : e.name; }

  /* ---- Trang chủ: ô hôm nay + ngày mùng 1/Rằm sắp tới ---- */
  var tw = $('today-widget');
  if (tw) {
    var l = lun(today), st = LC.dayStar(l.jd, l.month), h = LC.hours(l.jd);
    tw.innerHTML = '<div class="tm-date"><small>Th ' + today.m + '</small><b>' + today.d + '</b></div><div class="tm-info"><strong>' + WD[LC.weekday(l.jd)] + ', ' + fmt(today) + '</strong>Âm lịch ' + l.day + '/' + l.month + (l.leap ? ' nhuận' : '') + ' · năm ' + LC.canChiYear(l.year) + '<br><span class="badge ' + (st.good ? 'good' : 'bad') + '">' + (st.good ? 'Hoàng đạo' : 'Hắc đạo') + '</span> Giờ tốt: ' + h.good.map(function (i) { return CHI[i]; }).join(', ') + '</div>';
  }
  document.querySelectorAll('[data-next-lunar]').forEach(function (el) {
    var day = +el.dataset.nextLunar, base = jdOf(today);
    for (var jd = base; jd < base + 32; jd++) {
      var s = LC.jdToDate(jd), x = lun(s);
      if (x.day === day) {
        var diff = jd - base;
        el.textContent = (diff === 0 ? 'Hôm nay' : diff === 1 ? 'Ngày mai' : 'Còn ' + diff + ' ngày') + ' · ' + WD[LC.weekday(jd)] + ', ' + fmt(s) + ' (' + (day === 15 ? 'Rằm' : 'mùng 1') + ' ' + LC.lunarMonthName(x.month, x.leap) + ')';
        break;
      }
    }
  });

  /* ---- Trang Lịch âm ---- */
  var cal = $('cal-app');
  function dayPanel() {
    var l = lun(sel), jd = l.jd, st = LC.dayStar(jd, l.month), h = LC.hours(jd), ev = eventsOn(sel, l);
    var extra = (l.day === 1 || l.day === 15) && !ev.some(function (e) { return e.prayer; }) ? '<div class="day-event"><a href="/van-khan/' + (l.day === 1 ? 'mung-1' : 'ram') + '/">Xem văn khấn ' + (l.day === 1 ? 'mùng 1' : 'ngày Rằm') + ' ›</a></div>' : '';
    return '<section class="card" aria-label="Ngày đang xem"><div class="card-head day-head"><button class="icon-btn" data-c="day" data-d="-1" aria-label="Ngày trước">' + IC.left + '</button><h2>' + WD[LC.weekday(jdOf(sel))] + ', ' + fmt(sel) + '</h2><button class="icon-btn" data-c="day" data-d="1" aria-label="Ngày sau">' + IC.right + '</button></div>' +
      '<div class="day-big"><div><div class="lbl">Dương lịch</div><div class="num">' + sel.d + '</div><div class="sub">' + WD[LC.weekday(jd)] + '</div><div class="sub2">' + fmt(sel) + '</div></div>' +
      '<div class="lunar"><div class="lbl">Âm lịch</div><div class="num">' + l.day + '</div><div class="sub">' + LC.lunarMonthName(l.month, l.leap).replace(/^t/, 'T') + ' (' + (LC.lunarMonthLength(l) === 30 ? 'đủ' : 'thiếu') + ')</div><div class="sub2">Năm ' + LC.canChiYear(l.year) + '</div><span class="badge ' + (st.good ? 'good' : 'bad') + '">' + (st.good ? 'Ngày hoàng đạo' : 'Ngày hắc đạo') + '</span></div></div>' +
      (ev.length ? '<div class="day-event">' + ev.map(evLink).join(' · ') + '</div>' : '') + extra +
      '<div class="day-hours"><b>Giờ hoàng đạo:</b> ' + h.good.map(function (i) { return CHI[i] + ' (' + LC.hourRange(i) + ')'; }).join(', ') + '</div></section>';
  }
  function monthCard() {
    var y = month.y, m = month.m, first = LC.jdFromDate(1, m, y), off = (LC.weekday(first) + 6) % 7, start = first - off;
    var last = LC.jdFromDate(1, m === 12 ? 1 : m + 1, m === 12 ? y + 1 : y) - 1, cells = Math.ceil((off + last - first + 1) / 7) * 7;
    var l1 = lun({ d: 1, m: m, y: y }), le = lun(LC.jdToDate(last)), html = '';
    ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].forEach(function (x, i) { html += '<div class="cal-dow' + (i === 6 ? ' sun' : '') + '" aria-hidden="true">' + x + '</div>'; });
    for (var j = 0; j < cells; j++) {
      var jd = start + j, s = LC.jdToDate(jd), l = lun(s), good = LC.dayStar(jd, l.month).good, ev = eventsOn(s, l), c = 'cal-cell';
      if (s.m !== m) c += ' out';
      if (LC.weekday(jd) === 0) c += ' sun';
      if (good) c += ' good';
      if (ev.length) c += ' event';
      if (same(s, today)) c += ' today';
      if (same(s, sel)) c += ' selected';
      var en = ev.map(function (e) { return e.name; }).join(', ');
      html += '<button class="' + c + '" data-c="pick" data-jd="' + jd + '"' + (same(s, sel) ? ' aria-pressed="true"' : '') + (en ? ' title="' + en + '"' : '') + '><span class="sr-only">' + (same(s, today) ? 'Hôm nay, ' : '') + WD[LC.weekday(jd)] + ' ngày </span><span class="s">' + s.d + '</span><span class="sr-only"> tháng ' + s.m + ', âm lịch </span><span class="l' + (l.day === 1 ? ' first' : '') + '">' + (l.day === 1 ? l.day + '/' + l.month : l.day) + '</span><span class="sr-only">' + (l.day === 1 ? '' : ' tháng ' + l.month) + (good ? ', hoàng đạo' : '') + (en ? ', ' + en : '') + '</span></button>';
    }
    return '<section class="card" aria-label="Lịch tháng"><div class="cal-controls"><button data-c="month" data-d="-1" aria-label="Tháng trước">' + IC.left + '</button><h2 class="cal-title">Tháng ' + m + ' – ' + y + '<small>Âm lịch: ' + LC.lunarMonthName(l1.month, l1.leap) + (le.month !== l1.month ? ' – ' + LC.lunarMonthName(le.month, le.leap) : '') + ' năm ' + LC.canChiYear(le.year) + '</small></h2><button data-c="month" data-d="1" aria-label="Tháng sau">' + IC.right + '</button></div>' +
      '<div class="cal-grid" role="group" aria-label="Lịch tháng ' + m + '">' + html + '</div><div class="cal-legend"><span><i class="lg-good"></i>Ngày hoàng đạo</span><span><i class="lg-today"></i>Hôm nay</span><span><i class="lg-sel"></i>Đang xem</span><span><b style="color:var(--red)">1/11</b> Mùng 1</span><button class="btn ghost" data-c="today">Hôm nay</button></div></section>';
  }
  function infoCard() {
    var l = lun(sel), jd = l.jd, st = LC.dayStar(jd, l.month), dir = LC.directions(jd);
    var rows = [['Âm lịch', 'Ngày ' + l.day + ' ' + LC.lunarMonthName(l.month, l.leap) + ' năm ' + LC.canChiYear(l.year)], ['Bát tự', 'Ngày ' + LC.canChiDay(jd) + ', tháng ' + LC.canChiMonth(l.month, l.year) + ', năm ' + LC.canChiYear(l.year)], ['Sao trực', (st.good ? 'Hoàng đạo' : 'Hắc đạo') + ' – sao ' + st.name], ['Tiết khí', LC.tietKhi(jd)], ['Tuổi xung', 'Ngày ' + CHI[LC.dayChi(jd)] + ' xung tuổi ' + LC.clash(jd)], ['Xuất hành', 'Hỷ thần: ' + dir.hyThan + ' · Tài thần: ' + dir.taiThan]];
    return '<section class="card span"><div class="card-head"><h2>Thông tin ngày ' + fmt(sel) + '</h2></div><table class="dtable"><tbody>' + rows.map(function (r) { return '<tr><th scope="row">' + r[0] + '</th><td>' + r[1] + '</td></tr>'; }).join('') + '</tbody></table></section>';
  }
  function renderCal() { cal.innerHTML = '<div class="cal-layout">' + dayPanel() + monthCard() + infoCard() + '</div>'; }

  /* ---- Trang Giờ hoàng đạo ---- */
  var hw = $('hours-app');
  function renderHours() {
    var l = lun(sel), jd = l.jd, h = LC.hours(jd), isT = same(sel, today), cur = isT ? LC.hourIndex(new Date().getHours()) : -1, rows = '';
    for (var i = 0; i < 12; i++) {
      var g = h.good.indexOf(i) >= 0;
      rows += '<li class="' + (g ? 'good' : '') + (i === cur ? ' now' : '') + '"><span class="hc">' + CHI[i] + '</span><span class="ht"><b>Giờ ' + CHI[i] + ' · ' + LC.hourRange(i) + '</b><small>' + (i === cur ? 'Đang trong giờ này · ' : '') + (g ? 'Hoàng đạo – giờ tốt' : 'Hắc đạo') + '</small></span>' + (g ? '<span class="badge good">Tốt</span>' : '') + '</li>';
    }
    hw.innerHTML = '<section class="card"><div class="card-head day-head"><button class="icon-btn" data-c="day" data-d="-1" aria-label="Ngày trước">' + IC.left + '</button><h2>' + (isT ? 'Hôm nay · ' : '') + WD[LC.weekday(jd)] + ' ' + fmt(sel) + '</h2><button class="icon-btn" data-c="day" data-d="1" aria-label="Ngày sau">' + IC.right + '</button></div><div class="day-hours">Âm lịch ' + l.day + '/' + l.month + ' · Ngày ' + LC.canChiDay(jd) + '</div><ul class="hour-list">' + rows + '</ul></section>';
  }

  function render() { if (cal) renderCal(); if (hw) renderHours(); }
  [cal, hw].forEach(function (box) {
    if (!box) return;
    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-c]'); if (!b) return;
      var c = b.dataset.c;
      if (c === 'day') { sel = LC.jdToDate(jdOf(sel) + (+b.dataset.d)); month = { m: sel.m, y: sel.y }; }
      else if (c === 'month') { var m = month.m + (+b.dataset.d), y = month.y; if (m < 1) { m = 12; y--; } if (m > 12) { m = 1; y++; } month = { m: m, y: y }; }
      else if (c === 'today') { sel = { d: today.d, m: today.m, y: today.y }; month = { m: today.m, y: today.y }; }
      else if (c === 'pick') { sel = LC.jdToDate(+b.dataset.jd); month = { m: sel.m, y: sel.y }; }
      render();
      var f = c === 'pick' || c === 'today' ? box.querySelector('.cal-cell.selected') : box.querySelector('[data-c="' + c + '"][data-d="' + b.dataset.d + '"]');
      if (f) f.focus();
    });
  });
  render();
})();
