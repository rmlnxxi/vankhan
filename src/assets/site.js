/* vankhan.org – site.js: chỉ là tiện ích bổ sung, trang vẫn đọc đầy đủ khi không có JS. */
(function () {
  'use strict';
  var d = document, root = d.documentElement;

  /* Cỡ chữ bài khấn (lưu lựa chọn) */
  var FS = [0.95, 1.02, 1.1, 1.2, 1.32, 1.45], fi = 2;
  try { var v = localStorage.getItem('vk-fs'); if (v !== null && FS[+v]) fi = +v; } catch (e) {}
  root.style.setProperty('--prayer-size', FS[fi] + 'rem');

  /* Tab phiên bản bài khấn (Thần linh – Thổ địa / Gia tiên) */
  var seg = d.querySelector('.seg');
  if (seg) {
    var tabs = seg.querySelectorAll('a'), panels = d.querySelectorAll('.variant');
    var show = function (id, push) {
      var found = false;
      panels.forEach(function (p) { var on = p.id === id; p.hidden = !on; if (on) found = true; });
      if (!found) return false;
      tabs.forEach(function (t) { t.setAttribute('aria-selected', t.hash === '#' + id ? 'true' : 'false'); });
      if (push) history.replaceState(null, '', '#' + id);
      return true;
    };
    if (!show(location.hash.slice(1))) show(panels[0].id);
    seg.addEventListener('click', function (e) {
      var a = e.target.closest('a'); if (!a) return;
      e.preventDefault(); show(a.hash.slice(1), true);
    });
  }

  /* Nút A− / A+ */
  d.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act="fs"]'); if (!b) return;
    fi = Math.max(0, Math.min(FS.length - 1, fi + (+b.dataset.d)));
    root.style.setProperty('--prayer-size', FS[fi] + 'rem');
    try { localStorage.setItem('vk-fs', fi); } catch (er) {}
  });


  /* Menu (mobile) + nút tìm kiếm ở header */
  var menu = d.getElementById('menu'), hbtns = d.querySelectorAll('[data-act="menu"],[data-act="search"]');
  var setMenu = function (open, focusSearch) {
    if (!menu) return;
    menu.hidden = !open;
    hbtns.forEach(function (b) { b.setAttribute('aria-expanded', open ? 'true' : 'false'); });
    var mb = d.querySelector('[data-act="menu"]'); if (mb) mb.setAttribute('aria-label', open ? 'Đóng menu' : 'Mở menu');
    if (open && focusSearch) { var i = menu.querySelector('input'); if (i) i.focus(); }
  };
  d.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act="menu"],[data-act="search"]');
    if (b) { var open = menu.hidden || (b.dataset.act === 'search' && d.activeElement !== menu.querySelector('input')); setMenu(open, b.dataset.act === 'search' || window.innerWidth >= 1024); return; }
    if (menu && !menu.hidden && !e.target.closest('#menu')) setMenu(false);
  });
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu && !menu.hidden) { setMenu(false); var b = d.querySelector('[data-act="menu"]'); if (b) b.focus(); } });

  /* Tìm kiếm: gõ có dấu hoặc không dấu đều được (ong cong ong tao, tat nien…) */
  var norm = function (x) { return (' ' + x + ' ').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, ' '); };
  var DATA = null, loading = null, failed = false;
  var load = function (src) {
    if (DATA || loading) return loading;
    failed = false;
    loading = fetch(src).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (j) {
      DATA = j.map(function (o) { return { o: o, t: norm(o.t), a: norm(o.t + ' ' + o.x) }; });
    }).catch(function () { loading = null; failed = true; });
    return loading;
  };
  var esc = function (x) { return String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;'); };
  var search = function (q) {
    var nq = norm(q).trim(); if (!nq) return [];
    var toks = nq.split(' ');
    return DATA.map(function (it) {
      for (var i = 0; i < toks.length; i++) if (it.a.indexOf(' ' + toks[i]) < 0) return null;
      var sc = 0;
      if (it.t.indexOf(' ' + nq) >= 0) sc += 100;
      toks.forEach(function (t) { if (it.t.indexOf(' ' + t) >= 0) sc += 10; });
      if (it.o.k === 'Văn khấn') sc += 8;
      return { it: it, sc: sc - it.t.length / 40 };
    }).filter(Boolean).sort(function (a, b) { return b.sc - a.sc; }).slice(0, 8).map(function (r) { return r.it.o; });
  };
  d.querySelectorAll('[data-search]').forEach(function (form) {
    form.hidden = false;
    var inp = form.querySelector('input'), ul = form.querySelector('.sres'), cur = -1, res = [];
    var render = function () {
      var q = inp.value;
      if (!q.trim()) { ul.hidden = true; ul.innerHTML = ''; return; }
      if (!DATA) {
        if (failed) { ul.innerHTML = '<li class="none">Chưa tải được dữ liệu tìm kiếm, vui lòng kiểm tra mạng rồi thử lại.</li>'; ul.hidden = false; failed = false; return; }
        load(form.dataset.search).then(render); return;
      }
      res = search(q); cur = -1;
      ul.innerHTML = res.length ? res.map(function (o, i) { return '<li role="option" id="' + inp.id + '-o' + i + '"><a href="' + o.u + '"><small>' + esc(o.k) + '</small>' + esc(o.t) + '</a></li>'; }).join('')
        : '<li class="none">Không tìm thấy bài phù hợp. Thử từ khóa ngắn hơn, ví dụ: “ram”, “ong tao”, “than tai”.</li>';
      ul.hidden = false;
    };
    var mark = function () { ul.querySelectorAll('li').forEach(function (li, i) { li.classList.toggle('on', i === cur); }); if (cur >= 0) inp.setAttribute('aria-activedescendant', inp.id + '-o' + cur); else inp.removeAttribute('aria-activedescendant'); };
    inp.addEventListener('focus', function () { load(form.dataset.search); });
    inp.addEventListener('input', render);
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' && res.length) { cur = Math.min(res.length - 1, cur + 1); mark(); e.preventDefault(); }
      else if (e.key === 'ArrowUp' && res.length) { cur = Math.max(0, cur - 1); mark(); e.preventDefault(); }
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var go = function () { if (!DATA) return render(); var r = search(inp.value); if (r.length) location.href = r[Math.max(cur, 0)].u; };
      if (DATA) go(); else load(form.dataset.search).then(go);
    });
    var qp = new URLSearchParams(location.search).get('q');
    if (qp && form.classList.contains('big')) { inp.value = qp; render(); }
  });

  /* Ẩn ngày lễ đã qua, cập nhật số ngày còn lại */
  var t = new Date(); t.setHours(0, 0, 0, 0);
  d.querySelectorAll('[data-events]').forEach(function (list) {
    var max = +list.dataset.events || 5, shown = 0;
    list.querySelectorAll('[data-date]').forEach(function (li) {
      var p = li.dataset.date.split('-'), dt = new Date(+p[0], +p[1] - 1, +p[2]), diff = Math.round((dt - t) / 864e5);
      if (diff < 0 || shown >= max) { li.hidden = true; return; }
      li.hidden = false; shown++;
      var c = li.querySelector('.cd'); if (c) c.textContent = diff === 0 ? 'Hôm nay' : diff === 1 ? 'Ngày mai' : 'Còn ' + diff + ' ngày';
    });
  });

  /* Khung "Sắp đến" đầu bài khấn: cập nhật số ngày, ẩn khi dịp đã qua */
  d.querySelectorAll('.season[data-date]').forEach(function (el) {
    var p = el.dataset.date.split('-'), diff = Math.round((new Date(+p[0], +p[1] - 1, +p[2]) - t) / 864e5), c = el.querySelector('.cd');
    if (diff < 0) { el.hidden = true; return; }
    if (c) c.textContent = diff === 0 ? 'Hôm nay' : diff === 1 ? 'Ngày mai' : 'Còn ' + diff + ' ngày';
  });

  /* Đo lượt bấm link mua tham khảo (nếu có GA) */
  d.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-buy]');
    if (a && window.gtag) gtag('event', 'buy_click', { item_id: a.dataset.buy, link_url: a.href, page_path: location.pathname, transport_type: 'beacon' });
  });
})();
