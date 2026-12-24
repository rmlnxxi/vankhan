#!/usr/bin/env node
/*
 * build.js – Sinh website tĩnh (HTML thuần cho từng trang) từ content/*.json.
 * Không phụ thuộc thư viện ngoài. Chạy: npm run build  →  dist/
 * Env: SITE_URL (mặc định https://vankhan.org), BUILD_DATE (YYYY-MM-DD, mặc định hôm nay)
 */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const LC = require('../lib/lunar-calendar.js');

const ROOT = path.resolve(__dirname, '../..');
const DIST = path.join(ROOT, 'dist');
const read = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, 'content', f), 'utf8'));
const CATS = read('categories.json');
const PRAYERS = read('prayers.json');
const ARTICLES = read('articles.json');
const EVENTS = read('events.json');
const SHOP = read('shop.json').items;
const GUIDES = read('guides.json').map((g) => Object.assign({ kind: 'guide' }, g));

// Google Analytics 4: mã đo lường (G-XXXXXXXXXX). Để trống thì không gắn GA.
const GA_ID = process.env.GA_ID || 'G-M2EGN5QSH8';
const SITE = { url: (process.env.SITE_URL || 'https://vankhan.org').replace(/\/$/, ''), name: 'Văn Khấn' };
const bd = process.env.BUILD_DATE ? process.env.BUILD_DATE.split('-').map(Number) : null;
const vn = new Date(Date.now() + 7 * 3600e3); // giờ Việt Nam (GMT+7), không phụ thuộc múi giờ máy build
const TODAY = bd ? { d: bd[2], m: bd[1], y: bd[0] } : { d: vn.getUTCDate(), m: vn.getUTCMonth() + 1, y: vn.getUTCFullYear() };
const TODAY_JD = LC.jdFromDate(TODAY.d, TODAY.m, TODAY.y);
const TODAY_ISO = iso(TODAY);

/* ---------------- Helpers ---------------- */
function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function pad(n) { return (n < 10 ? '0' : '') + n; }
function iso(s) { return s.y + '-' + pad(s.m) + '-' + pad(s.d); }
function vnDate(s) { return pad(s.d) + '/' + pad(s.m) + '/' + s.y; }
function vnIso(isoStr) { const [y, m, d] = isoStr.split('-'); return d + '/' + m + '/' + y; }
const byCat = (id) => CATS.find((c) => c.id === id);
const prayer = (slug) => PRAYERS.find((p) => p.slug === slug);
const prayerUrl = (p) => '/van-khan/' + p.slug + '/';
const articleUrl = (a) => (a.kind === 'guide' ? '/hoi-dap/' + a.slug + '/' : '/van-khan/' + a.parent + '/' + a.slug + '/');
// Bài phụ của bài khấn + bài hỏi đáp có nhắc tới bài khấn đó
const articlesFor = (slug) => ARTICLES.filter((a) => a.parent === slug || (a.alsoFor || []).includes(slug)).concat(GUIDES.filter((g) => g.for.includes(slug)));
const mainPrayer = (a) => prayer(a.kind === 'guide' ? a.for[0] : a.parent);
// Văn bản có liên kết nội bộ dạng [chữ](/duong-dan/)
const LINKS = [];
function md(t, from) { return buyTokens(esc(t), from).replace(/\[([^\]]+)\]\((\/[a-z0-9\-\/#]*)\)/g, (m, txt, href) => { LINKS.push({ from, href }); return '<a href="' + href + '">' + txt + '</a>'; }); }
// {mua:id} trong nội dung → link mua tham khảo (affiliate) ngay dưới dòng đó; món chưa có url thì bỏ qua
const BUY_USED = new Set();
function buyLink(id, from) {
  const x = SHOP.find((y) => y.id === id);
  if (!x) { warnings.push((from || '') + ': {mua:' + id + '} không có trong shop.json'); return ''; }
  if (!x.url) return '';
  BUY_USED.add(id);
  return '<a class="buy" data-buy="' + id + '" href="' + esc(x.url) + '" rel="sponsored nofollow noopener" target="_blank">' + ic('bag') + '<span>Tham khảo ' + esc(x.name.charAt(0).toLowerCase() + x.name.slice(1)) + ' trên Shopee</span></a>';
}
const buyTokens = (h, from) => h.replace(/\s*\{mua:([a-z0-9-]+)\}/g, (m, id) => buyLink(id, from));
const blocksHtml = (blocks, from) => blocks.map((b) => b.h2 ? '<h2>' + esc(b.h2) + '</h2>' : b.p ? '<p>' + md(b.p, from) + '</p>' : b.ul ? '<ul>' + b.ul.map((li) => '<li>' + md(li, from) + '</li>').join('') + '</ul>' : b.tip ? '<p class="tip"><strong>Lưu ý:</strong> ' + md(b.tip, from) + '</p>' : '').join('\n');
const ldJson = (o) => '<script type="application/ld+json">' + JSON.stringify(o).replace(/</g, '\\u003c') + '</script>';

const ICONS = {
  moon: '<path d="M20 14.5A8 8 0 119.5 4a6.5 6.5 0 0010.5 10.5z"/>',
  lantern: '<path d="M12 2v2"/><rect x="6" y="4" width="12" height="15" rx="6"/><path d="M10 4.5v14M14 4.5v14M10 21h4"/>',
  coin: '<circle cx="12" cy="12" r="9"/><rect x="9.5" y="9.5" width="5" height="5"/>',
  lotus: '<path d="M12 20c-4 0-8-2-9-6 3 0 6 1 9 4 3-3 6-4 9-4-1 4-5 6-9 6z"/><path d="M12 18c-2-2-3-5-3-8 1 1 2 1.5 3 3 1-1.5 2-2 3-3 0 3-1 6-3 8z"/>',
  incense: '<path d="M6 17h12l-1 4H7z"/><path d="M9 17V9M12 17V6M15 17V9"/><path d="M12 2.5c.9.8.9 1.6 0 2.4"/>',
  house: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
  book: '<path d="M4 5a2 2 0 012-2h13v14H6a2 2 0 00-2 2z"/><path d="M4 19a2 2 0 002 2h13v-4"/><path d="M9 7h6"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  star: '<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/>',
  right: '<path d="M9 6l6 6-6 6"/>',
  bag: '<path d="M5 8h14l-1 12H6L5 8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
  baby: '<circle cx="12" cy="8" r="4.5"/><path d="M10.3 8.2h.01M13.7 8.2h.01M10.8 10.2c.7.5 1.7.5 2.4 0"/><path d="M5 21c.6-3.9 3.4-6.5 7-6.5s6.4 2.6 7 6.5"/>',
  temple: '<path d="M2.5 9.5L12 4l9.5 5.5"/><path d="M5 9v1.5h14V9"/><path d="M6.5 10.5V19M17.5 10.5V19M10 19v-5h4v5"/><path d="M3.5 19.5h17"/>',
  tray: '<path d="M3 16h18M5 16a7 7 0 0114 0"/><path d="M12 6.5v2.5M4 19h16"/>',
  alert: '<path d="M12 3.5l9 16H3z"/><path d="M12 10v4.5M12 17.2v.1"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.3a2.6 2.6 0 015 .9c0 1.8-2.5 2.2-2.5 3.8M12 17.2v.1"/>',
  map: '<path d="M9 4L3 6.5v13L9 17l6 2.5 6-2.5v-13L15 6.5z"/><path d="M9 4v13M15 6.5v13"/>'
};
const ic = (n) => '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONS[n] + '</svg>';
const articleIcon = (a) => (a.kind === 'guide' ? 'help' : a.slug === 'kieng-ky' ? 'alert' : 'tray');

/* ---------------- Validation (giữ dữ liệu sạch) ---------------- */
const warnings = [];
function check(cond, msg) { if (!cond) warnings.push(msg); }
(function validate() {
  const slugs = new Set();
  PRAYERS.forEach((p) => {
    check(!slugs.has(p.slug), 'Trùng slug bài khấn: ' + p.slug); slugs.add(p.slug);
    check(/^[a-z0-9-]+$/.test(p.slug), 'Slug không hợp lệ: ' + p.slug);
    check(byCat(p.category), p.slug + ': danh mục không tồn tại ' + p.category);
    (p.related || []).forEach((r) => check(prayer(r), p.slug + ': related không tồn tại ' + r));
    check(p.description.length <= 160, p.slug + ': description dài ' + p.description.length + ' ký tự (nên ≤ 160)');
    check((p.seoTitle + ' | Văn Khấn').length <= 70, p.slug + ': title dài ' + (p.seoTitle + ' | Văn Khấn').length + ' ký tự (nên ≤ 70)');
  });
  ARTICLES.forEach((a) => {
    check(prayer(a.parent), 'Bài viết ' + a.slug + ': parent không tồn tại ' + a.parent);
    check(a.description.length <= 160, articleUrl(a) + ': description dài ' + a.description.length);
    check((a.seoTitle + ' | Văn Khấn').length <= 70, articleUrl(a) + ': title dài ' + (a.seoTitle + ' | Văn Khấn').length);
  });
  const gs = new Set();
  GUIDES.forEach((g) => {
    check(!gs.has(g.slug), 'Trùng slug hỏi đáp: ' + g.slug); gs.add(g.slug);
    check(g.for.length && g.for.every(prayer), articleUrl(g) + ': for có bài khấn không tồn tại');
    check(g.description.length <= 160, articleUrl(g) + ': description dài ' + g.description.length);
    check((g.seoTitle + ' | Văn Khấn').length <= 70, articleUrl(g) + ': title dài ' + (g.seoTitle + ' | Văn Khấn').length);
  });
  EVENTS.lunar.concat([EVENTS.newYearEve], EVENTS.solar, EVENTS.tiet || []).forEach((e) => { if (e.prayer) check(prayer(e.prayer), 'Ngày lễ ' + e.name + ': bài khấn không tồn tại ' + e.prayer); });
})();

/* ---------------- Assets ---------------- */
// GA nạp sau khi trang tải xong (không ảnh hưởng tốc độ), chỉ chạy trên tên miền thật
const gaInline = () => "if(/(^|\\.)vankhan\\.org$/.test(location.hostname)){window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments)};gtag('js',new Date());gtag('config','" + GA_ID + "');" +
  "addEventListener('load',function(){setTimeout(function(){var s=document.createElement('script');s.async=1;s.src='https://www.googletagmanager.com/gtag/js?id=" + GA_ID + "';document.head.appendChild(s)},1500)})}";
const ASSET_VER = {};
function copyAssets() {
  const dir = path.join(DIST, 'assets');
  fs.mkdirSync(dir, { recursive: true });
  const files = { 'site.css': 'src/assets/site.css', 'site.js': 'src/assets/site.js', 'calendar.js': 'src/assets/calendar.js', 'lunar-calendar.js': 'src/lib/lunar-calendar.js' };
  Object.entries(files).forEach(([name, src]) => {
    const buf = fs.readFileSync(path.join(ROOT, src));
    ASSET_VER[name] = crypto.createHash('md5').update(buf).digest('hex').slice(0, 8);
    fs.writeFileSync(path.join(dir, name), buf);
  });
  const st = path.join(ROOT, 'static');
  if (fs.existsSync(st)) fs.cpSync(st, DIST, { recursive: true });
}
const asset = (name) => '/assets/' + name + '?v=' + ASSET_VER[name];
// CSS nhúng thẳng vào từng trang (~7KB nén): bỏ một lượt tải chặn hiển thị, chữ hiện sớm hơn trên mạng chậm
const SITE_CSS = fs.readFileSync(path.join(ROOT, 'src/assets/site.css'), 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s*\n\s*/g, '').replace(/\s*([{};])\s*/g, '$1').replace(/;}/g, '}').trim();
if (/<\/style/i.test(SITE_CSS)) throw new Error('site.css chứa </style');
fs.rmSync(DIST, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
copyAssets();

/* ---------------- Tìm kiếm (dữ liệu tạo lúc build, JS chỉ lọc) ---------------- */
const SEARCH = PRAYERS.map((p) => ({ t: p.title, u: prayerUrl(p), k: 'Văn khấn', x: [p.occasion, byCat(p.category).name, p.slug.replace(/-/g, ' ')].concat(p.variants.map((v) => v.label)).join(' ') }))
  .concat(ARTICLES.map((a) => ({ t: a.title, u: articleUrl(a), k: a.slug === 'kieng-ky' ? 'Kiêng kỵ' : 'Mâm cúng', x: [a.short, prayer(a.parent).title].join(' ') })))
  .concat(GUIDES.map((g) => ({ t: g.title, u: articleUrl(g), k: 'Hỏi đáp', x: g.short })));
const SEARCH_JSON = JSON.stringify(SEARCH), SEARCH_VER = crypto.createHash('md5').update(SEARCH_JSON).digest('hex').slice(0, 8);
function searchBox(id, big) {
  return '<form class="search' + (big ? ' big' : '') + '" role="search" action="/van-khan/" data-search="/assets/search.json?v=' + SEARCH_VER + '" hidden><label class="sr-only" for="' + id + '">Tìm bài văn khấn</label>' + ic('search') +
    '<input id="' + id + '" type="search" name="q" placeholder="Tìm bài khấn, VD: ong tao, tat nien" autocomplete="off" enterkeyhint="go" aria-autocomplete="list" aria-controls="' + id + '-r"><ul class="sres" id="' + id + '-r" role="listbox" hidden></ul></form>';
}

/* ---------------- Layout ---------------- */
const NAV = [
  { key: 'van-khan', href: '/van-khan/', label: 'Văn khấn', tab: 'Văn khấn', icon: 'book' },
  { key: 'lich-am', href: '/lich-am/', label: 'Lịch âm', tab: 'Lịch âm', icon: 'calendar' },
  { key: 'gio-hoang-dao', href: '/gio-hoang-dao/', label: 'Giờ hoàng đạo', tab: 'Giờ tốt', icon: 'clock' },
  { key: 'ngay-le', href: '/ngay-le/', label: 'Ngày lễ', tab: 'Ngày lễ', icon: 'star' },
  { key: 'hoi-dap', href: '/hoi-dap/', label: 'Hỏi đáp' } // chỉ hiện ở menu trên (PC); tabbar mobile giữ 4 mục
];
const ORG = { '@type': 'Organization', name: SITE.name, url: SITE.url + '/', logo: { '@type': 'ImageObject', url: SITE.url + '/logo.png', width: 512, height: 512 } };

function crumbsHtml(crumbs) {
  if (!crumbs) return '';
  return '<nav class="crumbs" aria-label="Breadcrumb"><ol>' + crumbs.map((c, i) => '<li>' + (i < crumbs.length - 1 ? '<a href="' + c.path + '">' + esc(c.name) + '</a>' : '<span aria-current="page">' + esc(c.name) + '</span>') + '</li>').join('') + '</ol></nav>';
}
function crumbsLd(crumbs) {
  return { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: SITE.url + c.path })) };
}

function layout(o) {
  const url = SITE.url + o.path;
  const title = o.path === '/' ? o.title : o.title + ' | ' + SITE.name;
  const ld = (o.jsonld || []).concat(o.crumbs ? [crumbsLd(o.crumbs)] : []);
  const navLinks = (cls) => NAV.filter((x) => cls !== 'tab' || x.tab).map((n) => '<a href="' + n.href + '"' + (o.section === n.key ? ' aria-current="page"' : '') + '>' + (cls === 'tab' ? ic(n.icon) + '<span>' + n.tab + '</span>' : n.label) + '</a>').join('');
  const footPrayers = (slugs) => slugs.map((s) => '<li><a href="' + prayerUrl(prayer(s)) + '">' + esc(prayer(s).title) + '</a></li>').join('');
  return `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(o.description)}">
<link rel="canonical" href="${url}">
${o.noindex ? '<meta name="robots" content="noindex, follow">' : '<meta name="robots" content="index, follow, max-image-preview:large">'}
<meta property="og:site_name" content="${SITE.name}">
<meta property="og:locale" content="vi_VN">
<meta property="og:type" content="${o.type === 'article' ? 'article' : 'website'}">
<meta property="og:title" content="${esc(o.title)}">
<meta property="og:description" content="${esc(o.description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE.url}${o.image || '/og-default.png'}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
${o.type === 'article' ? `<meta property="article:published_time" content="${o.published}">\n<meta property="article:modified_time" content="${o.updated}">\n` : ''}<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#7A3B1E">
<script>document.documentElement.className+=' js';(function(){try{var n=performance.getEntriesByType&&performance.getEntriesByType('navigation')[0],r=n?n.type==='reload':performance.navigation&&performance.navigation.type===1;if(r&&!location.hash&&'scrollRestoration'in history){history.scrollRestoration='manual';addEventListener('load',function(){scrollTo(0,0);setTimeout(function(){history.scrollRestoration='auto'},0)})}}catch(e){}})()</script>
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<style>${SITE_CSS}</style>
${ld.map(ldJson).join('\n')}
</head>
<body>
<a class="skip" href="#main">Bỏ qua, tới nội dung chính</a>
<header class="site-header">
  <div class="wrap hdr">
    <a class="logo" href="/"><svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="7" fill="#5A2913"/><path d="M16 4.5c3.2 4 3.2 7.4 0 10.5-3.2-3.1-3.2-6.5 0-10.5z" fill="#E9B95B"/><rect x="14" y="15" width="4" height="12" rx="1" fill="#FAF6EF"/><rect x="9" y="26" width="14" height="2.5" rx="1" fill="#C8963E"/></svg><span class="logo-t">Văn Khấn<small>vankhan.org</small></span></a>
    <nav class="topnav" aria-label="Menu chính">${navLinks('top')}</nav>
    <div class="hbtns"><button type="button" class="hbtn" data-act="search" aria-label="Tìm bài văn khấn" aria-controls="menu" aria-expanded="false">${ic('search')}</button><button type="button" class="hbtn menu-btn" data-act="menu" aria-label="Mở menu" aria-controls="menu" aria-expanded="false">${ic('menu')}</button></div>
  </div>
  <div class="menu" id="menu" hidden><div class="wrap">
    ${searchBox('mq')}
    <nav class="menu-nav" aria-label="Menu">${NAV.map((n) => '<a href="' + n.href + '"' + (o.section === n.key ? ' aria-current="page"' : '') + '>' + ic(n.icon || 'help') + n.label + '</a>').join('')}</nav>
    <p class="menu-h">Văn khấn theo dịp</p>
    <nav class="menu-cats" aria-label="Danh mục văn khấn">${CATS.map((c) => '<a href="/van-khan/#' + c.id + '">' + esc(c.short) + '</a>').join('')}</nav>
  </div></div>
</header>
<main id="main" class="wrap${o.narrow ? ' narrow' : ''}">
${crumbsHtml(o.crumbs)}
${o.body}
</main>
<footer class="site-footer">
  <div class="wrap fgrid">
    <div class="about"><h2>Văn Khấn</h2><p>Tuyển tập bài văn khấn truyền thống Việt Nam, trình bày rõ ràng, dễ đọc, kèm lễ vật và những điều cần lưu ý.</p><p><a href="/gioi-thieu/">Giới thiệu</a> · <a href="/lien-he/">Liên hệ</a> · <a href="/chinh-sach-bao-mat/">Chính sách bảo mật</a></p></div>
    <div><h2>Văn khấn hàng tháng</h2><ul>${footPrayers(['mung-1', 'ram', 'than-tai', 'le-chua'])}</ul></div>
    <div><h2>Lễ Tết trong năm</h2><ul>${footPrayers(['ong-cong-ong-tao', 'tat-nien', 'giao-thua', 'mung-1-tet', 'ram-thang-7'])}</ul></div>
    <div><h2>Tra cứu</h2><ul><li><a href="/van-khan/">Tất cả bài văn khấn</a></li><li><a href="/hoi-dap/">Hỏi đáp thờ cúng</a></li><li><a href="/lich-am/">Lịch âm hôm nay</a></li><li><a href="/gio-hoang-dao/">Giờ hoàng đạo</a></li><li><a href="/ngay-le/">Ngày lễ, Tết âm lịch</a></li></ul></div>
  </div>
  <div class="fbottom">© ${TODAY.y} vankhan.org · Nội dung mang tính tham khảo theo phong tục truyền thống Việt Nam</div>
</footer>
<nav class="tabbar" aria-label="Điều hướng nhanh">${navLinks('tab')}</nav>
${(o.inlineScript ? '<script>' + o.inlineScript + '</script>\n' : '')}${(o.scripts || []).map((s) => '<script src="' + asset(s) + '" defer></script>').join('\n')}
<script src="${asset('site.js')}" defer></script>${GA_ID ? '\n<script>' + gaInline() + '</script>' : ''}
</body>
</html>
`;
}

/* ---------------- Ngày cúng sắp tới (tính lúc build) ---------------- */
function nextDates(rule) {
  if (!rule) return null;
  const rows = [];
  const solarRow = (s, label) => ({ label, s, jd: LC.jdFromDate(s.d, s.m, s.y) });
  if (rule.type === 'monthly') {
    for (let jd = TODAY_JD; jd < TODAY_JD + 400 && rows.length < 12; jd++) {
      const s = LC.jdToDate(jd), l = LC.solar2lunar(s.d, s.m, s.y);
      if (l.day === rule.day) rows.push(solarRow(s, (rule.day === 15 ? 'Rằm ' : 'Mùng 1 ') + LC.lunarMonthName(l.month, l.leap) + ' năm ' + LC.canChiYear(l.year)));
    }
    return { title: 'Lịch ' + (rule.day === 15 ? 'ngày Rằm' : 'mùng 1') + ' âm lịch 12 tháng tới', rows };
  }
  if (rule.type === 'solar') {
    for (let y = TODAY.y; y < TODAY.y + 6 && rows.length < 3; y++) {
      const s = { d: rule.day, m: rule.month, y }, l = LC.solar2lunar(s.d, s.m, s.y);
      if (LC.jdFromDate(s.d, s.m, s.y) >= TODAY_JD) rows.push(solarRow(s, rule.label + ' ' + y + ' (âm lịch ' + l.day + ' ' + LC.lunarMonthName(l.month, l.leap) + ' năm ' + LC.canChiYear(l.year) + ')'));
    }
    return { title: rule.title || rule.label + ' các năm tới', rows };
  }
  if (rule.type === 'tiet') {
    for (let y = TODAY.y; y < TODAY.y + 6 && rows.length < 3; y++) {
      const s = LC.tietDate(rule.tiet, y); if (!s) continue;
      const l = LC.solar2lunar(s.d, s.m, s.y);
      if (LC.jdFromDate(s.d, s.m, s.y) >= TODAY_JD) rows.push(solarRow(s, rule.label + ' ' + y + ' (âm lịch ' + l.day + ' ' + LC.lunarMonthName(l.month, l.leap) + ')'));
    }
    return { title: rule.label + ' các năm tới là ngày nào?', rows };
  }
  const ly0 = LC.solar2lunar(TODAY.d, TODAY.m, TODAY.y).year;
  for (let ly = ly0; ly < ly0 + 6 && rows.length < 3; ly++) {
    let s, label;
    if (rule.type === 'yearly') { s = LC.lunar2solar(rule.day, rule.month, ly, 0); label = rule.label + ' năm ' + LC.canChiYear(ly); }
    else { const tet = LC.lunar2solar(1, 1, ly + 1, 0); s = LC.jdToDate(LC.jdFromDate(tet.d, tet.m, tet.y) - 1); const ll = LC.solar2lunar(s.d, s.m, s.y); label = rule.row ? rule.row + ' năm ' + LC.canChiYear(ly) + ' (' + ll.day + ' tháng Chạp)' : 'Giao thừa ' + LC.canChiYear(ly) + ' → ' + LC.canChiYear(ly + 1); }
    if (s && LC.jdFromDate(s.d, s.m, s.y) >= TODAY_JD) rows.push(solarRow(s, label));
  }
  return { title: rule.label + ' các năm tới là ngày nào?', rows };
}
// Làm mới bài khấn theo dịp (cho Google): trước dịp N ngày (mùng 1, Rằm: seoLead.monthly; dịp khác: seoLead.other)
// bài đổi tiêu đề/mô tả có ngày cụ thể, có khung "Sắp đến" ở đầu bài; hết dịp tự trả về như cũ.
// Ngày cập nhật (sitemap, dateModified) = ngày bài thực sự đổi (bắt đầu khoảng làm mới, hoặc ngày sau dịp vừa qua).
function occursOn(rule, jd) {
  const s = LC.jdToDate(jd), l = LC.solar2lunar(s.d, s.m, s.y);
  if (rule.type === 'monthly') return l.day === rule.day;
  if (rule.type === 'solar') return s.d === rule.day && s.m === rule.month;
  if (rule.type === 'yearly') return !l.leap && l.day === rule.day && l.month === rule.month;
  if (rule.type === 'new-year-eve') { const n = LC.jdToDate(jd + 1), ln = LC.solar2lunar(n.d, n.m, n.y); return ln.day === 1 && ln.month === 1 && !ln.leap; }
  if (rule.type === 'tiet') return LC.tietStart(jd, rule.tiet);
  return false;
}
function seasonFor(p) {
  const rule = p.dateRule; if (!rule) return null;
  const SL = EVENTS.seoLead || { monthly: 1, other: 7 };
  const lead = rule.type === 'monthly' ? SL.monthly : SL.other;
  let next = null, prev = null;
  for (let jd = TODAY_JD; jd < TODAY_JD + 400; jd++) if (occursOn(rule, jd)) { next = jd; break; }
  for (let jd = TODAY_JD - 1; jd > TODAY_JD - 400; jd--) if (occursOn(rule, jd)) { prev = jd; break; }
  const iso2 = (jd) => iso(LC.jdToDate(jd));
  const active = next !== null && next - TODAY_JD <= lead;
  const changed = active ? next - lead : prev !== null ? prev + 1 : null;
  const updated = changed !== null && iso2(changed) > p.updated ? iso2(changed) : p.updated;
  if (!active) return { active: false, updated };
  const s = LC.jdToDate(next), l = LC.solar2lunar(s.d, s.m, s.y), n1 = LC.jdToDate(next + 1);
  const canchi = LC.canChiYear(LC.solar2lunar(n1.d, n1.m, n1.y).year);
  const wd = LC.WEEKDAYS[LC.weekday(next)];
  let name, title;
  if (rule.type === 'monthly') {
    name = (rule.day === 15 ? 'Rằm ' : 'Mùng 1 ') + LC.lunarMonthName(l.month, l.leap);
    title = 'Văn khấn ' + (rule.day === 15 ? 'Rằm ' : 'mùng 1 ') + LC.lunarMonthName(l.month, l.leap) + ' năm ' + LC.canChiYear(l.year) + ' (' + vnDate(s) + ')';
  } else {
    name = rule.label;
    title = (p.seasonTitle || p.title).replace('{y}', s.y).replace('{canchi}', canchi) + ' (' + wd + ' ' + s.d + '/' + s.m + ')';
  }
  if ((title + ' | Văn Khấn').length > 70) title = p.seoTitle;
  const lead1 = name + ': ' + wd + ', ' + vnDate(s) + (rule.type === 'new-year-eve' ? ' (' + l.day + ' tháng Chạp)' : '') + '. ';
  let description = lead1 + p.description;
  if (description.length > 160) description = description.slice(0, 157).replace(/\s+\S*$/, '') + '…';
  return { active: true, updated, title, description, name, s, l, diff: next - TODAY_JD, wd };
}
function seasonBox(p, se) {
  if (!se || !se.active) return '';
  return '<section class="season no-print" aria-labelledby="season-h" data-date="' + iso(se.s) + '"><p class="spot-k">Sắp đến · <span class="cd">' + (se.diff === 0 ? 'Hôm nay' : se.diff === 1 ? 'Ngày mai' : 'Còn ' + se.diff + ' ngày') + '</span></p>' +
    '<h2 id="season-h">' + esc(se.name) + ': <time datetime="' + iso(se.s) + '">' + se.wd + ', ' + vnDate(se.s) + '</time></h2>' +
    (p.dateRule.type === 'solar' ? '' : '<p class="spot-w">Âm lịch: ngày ' + se.l.day + ' ' + LC.lunarMonthName(se.l.month, se.l.leap) + ' năm ' + LC.canChiYear(se.l.year) + '</p>') +
    (p.prep ? '<h3 class="spot-h">Cần chuẩn bị</h3><ul class="spot-prep">' + p.prep.map((t) => '<li>' + md(t, prayerUrl(p)) + '</li>').join('') + '</ul>' : '') +
    (p.time ? '<p class="spot-t"><b>Giờ cúng:</b> ' + esc(p.time) + '</p>' : '') + '</section>';
}
// Bảng giờ hoàng đạo, hướng Hỷ thần/Tài thần mùng 1–3 Tết sắp tới (bài xuất hành); qua mùng 3 thì chuyển sang Tết năm sau
function xuatHanhSection() {
  let ly = LC.solar2lunar(TODAY.d, TODAY.m, TODAY.y).year, t = LC.lunar2solar(1, 1, ly, 0);
  if (LC.jdFromDate(t.d, t.m, t.y) + 2 < TODAY_JD) { ly++; t = LC.lunar2solar(1, 1, ly, 0); }
  const jd0 = LC.jdFromDate(t.d, t.m, t.y);
  const rows = [0, 1, 2].map((i) => {
    const jd = jd0 + i, s = LC.jdToDate(jd), st = LC.dayStar(jd, 1), dir = LC.directions(jd);
    return '<tr><th scope="row">Mùng ' + (i + 1) + '<small>' + LC.WEEKDAYS[LC.weekday(jd)] + ', <time datetime="' + iso(s) + '">' + vnDate(s) + '</time></small><small>Ngày ' + LC.canChiDay(jd) + ', ' + (st.good ? 'hoàng đạo' : 'hắc đạo') + ' (' + st.name + ')</small><small>Xung tuổi ' + LC.clash(jd) + '</small></th>' +
      '<td data-l="Giờ hoàng đạo">' + LC.hours(jd).good.map((k) => LC.CHI[k] + ' (' + LC.hourRange(k) + ')').join(', ') + '</td>' +
      '<td data-l="Hướng tốt">Hỷ thần: ' + dir.hyThan + '<br>Tài thần: ' + dir.taiThan + '</td></tr>';
  }).join('');
  return '<section class="section no-print" aria-labelledby="xh-h"><h2 id="xh-h">Giờ và hướng xuất hành Tết ' + LC.canChiYear(ly) + ' ' + ly + '</h2><div class="tbl-wrap"><table class="dtable xh"><caption>Tính theo lịch âm Việt Nam (GMT+7) và cách tính truyền thống, chỉ để tham khảo. Ngày khác xem ở <a href="/lich-am/">Lịch âm</a>.</caption><thead><tr><th scope="col">Ngày</th><th scope="col">Giờ hoàng đạo</th><th scope="col">Hướng tốt</th></tr></thead><tbody>' + rows + '</tbody></table></div></section>';
}
// Năm âm lịch cần xem sao: từ tháng Một (11) âm lịch đã tính sang năm mới sắp tới
function saoYear() { const l = LC.solar2lunar(TODAY.d, TODAY.m, TODAY.y); return l.year + (l.month >= 11 ? 1 : 0); }
const SAO_TAG = (g) => g > 0 ? '<span class="sao-t good">Tốt</span>' : g < 0 ? '<span class="sao-t bad">Xấu</span>' : '<span class="sao-t">Trung bình</span>';
// Bảng sao chiếu mệnh theo năm sinh (tuổi mụ 11–90) và cách cúng từng sao (bài cúng sao giải hạn)
function saoHanSection() {
  const Y = saoYear(), yrs = [];
  for (let b = Y - 10; b >= Y - 89; b--) yrs.push(b);
  const by = (sao, f) => yrs.filter((b) => LC.saoChieuMenh(b, Y, f) === sao).sort((a, b) => a - b).join(', ');
  const order = LC.SAO.slice().sort((a, b) => b.good - a.good);
  const rows1 = order.map((x) => '<tr><th scope="row">' + x.name + ' ' + SAO_TAG(x.good) + '</th><td data-l="Nam sinh năm">' + by(x, false) + '</td><td data-l="Nữ sinh năm">' + by(x, true) + '</td></tr>').join('');
  const rows2 = order.map((x) => '<tr><th scope="row">' + x.name + '</th><td data-l="Ngày cúng hằng tháng">Ngày ' + x.day + ' âm lịch</td><td data-l="Số đèn, nến">' + x.lamps + ' ngọn</td><td data-l="Hướng">' + x.dir + '</td><td data-l="Bài vị">Giấy ' + x.color + ': “' + x.tablet + '”</td></tr>').join('');
  const opts = yrs.slice().sort((a, b) => a - b).map((b) => '<option value="' + b + '" data-m="' + LC.SAO.indexOf(LC.saoChieuMenh(b, Y, false)) + '" data-f="' + LC.SAO.indexOf(LC.saoChieuMenh(b, Y, true)) + '"' + (b === Y - 35 ? ' selected' : '') + '>' + b + ' – ' + LC.canChiYear(b) + '</option>').join('');
  const cy = LC.canChiYear(Y) + ' ' + Y;
  return '<section class="section no-print" aria-labelledby="sh-h"><h2 id="sh-h">Sao chiếu mệnh năm ' + cy + '</h2>' +
    '<p>Tính theo tuổi mụ (năm ' + Y + ' trừ năm sinh âm lịch, cộng 1), áp dụng từ 11 tuổi. Người sinh vào tháng 1, tháng 2 dương lịch mà trước Tết thì lấy năm sinh âm lịch là năm trước.</p>' +
    '<div class="sao-q" id="sao-q" hidden><label>Năm sinh âm lịch <select id="sao-y">' + opts + '</select></label><span class="sao-g" role="radiogroup" aria-label="Giới tính"><label><input type="radio" name="sao-g" value="m" checked> Nam</label><label><input type="radio" name="sao-g" value="f"> Nữ</label></span><p class="sao-r" id="sao-r" aria-live="polite"></p></div>' +
    '<div class="tbl-wrap"><table class="dtable sh"><caption>Tuổi mụ 11–90 trong năm ' + cy + '. Tốt: Thái Dương, Thái Âm, Mộc Đức; xấu: La Hầu, Kế Đô, Thái Bạch; còn lại trung bình.</caption><thead><tr><th scope="col">Sao</th><th scope="col">Nam sinh năm</th><th scope="col">Nữ sinh năm</th></tr></thead><tbody>' + rows1 + '</tbody></table></div>' +
    '<h3 id="cach-cung-sao" class="sao-h3">Ngày cúng, số đèn và bài vị từng sao</h3><div class="tbl-wrap"><table class="dtable sh sh2"><caption>Theo sách văn khấn dân gian; các nguồn có chỗ ghi khác nhau, chỉ để tham khảo.</caption><thead><tr><th scope="col">Sao</th><th scope="col">Ngày cúng hằng tháng</th><th scope="col">Số đèn, nến</th><th scope="col">Hướng</th><th scope="col">Bài vị</th></tr></thead><tbody>' + rows2 + '</tbody></table></div>' +
    '<script>(function(){var S=' + JSON.stringify(LC.SAO.map((x) => [x.name, x.good, x.day, x.lamps, x.dir])) + ',q=document.getElementById("sao-q"),y=document.getElementById("sao-y"),r=document.getElementById("sao-r"),Y=' + Y + ';q.hidden=false;function u(){var o=y.options[y.selectedIndex],f=q.querySelector("input:checked").value==="f",s=S[+o.getAttribute(f?"data-f":"data-m")];r.innerHTML="Năm "+Y+", "+(f?"nữ":"nam")+" sinh năm "+o.value+" ("+(Y-o.value+1)+" tuổi mụ) gặp sao <b>"+s[0]+"</b> ("+(s[1]>0?"tốt":s[1]<0?"xấu":"trung bình")+"). Cúng ngày "+s[2]+" âm lịch hằng tháng, thắp "+s[3]+" ngọn đèn, khấn quay về hướng "+s[4]+".";}y.onchange=u;q.querySelectorAll("input").forEach(function(i){i.onchange=u});u();})();</script>' +
    '</section>';
}
// Dòng "Còn N ngày · Thứ…, dd/mm/yyyy (mùng 1/Rằm tháng …)" tính sẵn lúc build, cùng định dạng với calendar.js
// (JS chỉ cập nhật lại nếu ngày đã đổi) để trang không bị xô lệch khi JS chạy
function nextLunarText(day) {
  for (let jd = TODAY_JD; jd < TODAY_JD + 32; jd++) {
    const s = LC.jdToDate(jd), x = LC.solar2lunar(s.d, s.m, s.y);
    if (x.day === day) {
      const diff = jd - TODAY_JD;
      return (diff === 0 ? 'Hôm nay' : diff === 1 ? 'Ngày mai' : 'Còn ' + diff + ' ngày') + ' · ' + LC.WEEKDAYS[LC.weekday(jd)] + ', ' + vnDate(s) + ' (' + (day === 15 ? 'Rằm' : 'mùng 1') + ' ' + LC.lunarMonthName(x.month, x.leap) + ')';
    }
  }
  return '';
}
function datesTable(nd, firstCol) {
  return '<div class="tbl-wrap"><table class="dtable dates"><caption>Quy đổi theo lịch âm Việt Nam (GMT+7). Cập nhật ' + vnDate(TODAY) + '.</caption><thead><tr><th scope="col">' + firstCol + '</th><th scope="col">Dương lịch</th><th scope="col">Thứ</th></tr></thead><tbody>' +
    nd.rows.map((r) => '<tr><th scope="row">' + esc(r.label) + '</th><td><time datetime="' + iso(r.s) + '">' + vnDate(r.s) + '</time></td><td>' + LC.WEEKDAYS[LC.weekday(r.jd)] + '</td></tr>').join('') + '</tbody></table></div>';
}

/* ---------------- Ngày lễ ---------------- */
function eventsOn(s, l) {
  const out = [];
  EVENTS.lunar.forEach((e) => { if (!l.leap && e.day === l.day && e.month === l.month) out.push(Object.assign({ lunar: true }, e)); });
  if (l.month === 12 && !l.leap && l.day === LC.lunarMonthLength(l)) out.push(Object.assign({ lunar: true }, EVENTS.newYearEve));
  EVENTS.solar.forEach((e) => { if (e.day === s.d && e.month === s.m) out.push(e); });
  (EVENTS.tiet || []).forEach((e) => { if (LC.tietStart(LC.jdFromDate(s.d, s.m, s.y), e.tiet)) out.push(e); });
  return out;
}
function upcomingEvents(days, max) {
  const list = [];
  for (let jd = TODAY_JD; jd < TODAY_JD + days && list.length < max; jd++) {
    const s = LC.jdToDate(jd), l = LC.solar2lunar(s.d, s.m, s.y);
    eventsOn(s, l).forEach((e) => { if (list.length < max) list.push({ s, l, e, diff: jd - TODAY_JD }); });
  }
  return list;
}
function eventsList(max, showN) {
  const list = upcomingEvents(420, max);
  return '<ul class="ev-list" data-events="' + showN + '">' + list.map((x, i) =>
    '<li data-date="' + iso(x.s) + '"' + (i >= showN ? ' hidden' : '') + '><div class="ev-date" aria-hidden="true"><b>Th ' + x.s.m + '</b><span>' + x.s.d + '</span></div><div class="ev-info"><strong>' + esc(x.e.name) + '</strong><span class="muted"><time datetime="' + iso(x.s) + '">' + vnDate(x.s) + '</time>' + (x.e.lunar ? ' · âm ' + x.l.day + '/' + x.l.month : '') + ' · <span class="cd">' + (x.diff === 0 ? 'Hôm nay' : x.diff === 1 ? 'Ngày mai' : 'Còn ' + x.diff + ' ngày') + '</span></span>' +
    (x.e.prayer ? '<br><a class="chip" href="' + prayerUrl(prayer(x.e.prayer)) + '" title="' + esc(prayer(x.e.prayer).title) + '">Bài khấn ›</a>' : '') + '</div></li>').join('') + '</ul>';
}
// Khối "Sắp đến" ở trang chủ: dựng sẵn cho mọi dịp có bài khấn trong ~13 tháng tới.
// Mỗi khối hiện từ (ngày lễ − lead) đến hết ngày lễ; JS chọn khối theo ngày trên máy người xem,
// HTML lúc build hiện sẵn khối đúng với ngày build (Google đọc được).
function spotlights() {
  const list = upcomingEvents(400, 60).filter((x) => x.e.prayer);
  let active = -1;
  list.forEach((x, i) => { if (active < 0 && x.diff <= (x.e.lead || 7)) active = i; });
  return list.map((x, i) => {
    const p = prayer(x.e.prayer), lead = x.e.lead || 7, from = LC.jdToDate(LC.jdFromDate(x.s.d, x.s.m, x.s.y) - lead);
    const subs = articlesFor(p.slug).filter((a) => a.parent === p.slug), gs = articlesFor(p.slug).filter((a) => a.kind === 'guide').slice(0, 2);
    const when = (x.e.lunar ? 'Ngày ' + x.l.day + ' ' + LC.lunarMonthName(x.l.month, x.l.leap) + ' âm lịch · ' : '') + LC.WEEKDAYS[LC.weekday(LC.jdFromDate(x.s.d, x.s.m, x.s.y))] + ', ' + vnDate(x.s);
    const img = p.image ? '<img class="spot-img" src="' + imgUrl(p, 480) + '" width="480" height="360" alt="" decoding="async"' + (i === active ? '' : ' loading="lazy"') + '>' : '';
    return '<section class="spot" aria-labelledby="sp-' + i + '" data-from="' + iso(from) + '" data-date="' + iso(x.s) + '"' + (i === active ? '' : ' hidden') + '>' + img +
      '<div class="spot-b"><p class="spot-k">Sắp đến · <span class="cd">' + (x.diff === 0 ? 'Hôm nay' : x.diff === 1 ? 'Ngày mai' : 'Còn ' + x.diff + ' ngày') + '</span></p>' +
      '<h2 id="sp-' + i + '">' + esc(x.e.name) + '</h2><p class="spot-w"><time datetime="' + iso(x.s) + '">' + when + '</time></p>' +
      (p.prep ? '<h3 class="spot-h">Cần chuẩn bị</h3><ul class="spot-prep">' + p.prep.map((t) => '<li>' + md(t, '/') + '</li>').join('') + '</ul>' : '') +
      (p.time ? '<p class="spot-t"><b>Giờ cúng:</b> ' + esc(p.time) + '</p>' : '') +
      '<a class="spot-main" href="' + prayerUrl(p) + '">' + esc(p.title) + ic('right') + '</a>' +
      (subs.length + gs.length ? '<ul class="spot-l">' + subs.concat(gs).map((a) => '<li><a href="' + articleUrl(a) + '" title="' + esc(a.title) + '">' + esc(a.short || a.title) + '</a></li>').join('') + '</ul>' : '') +
      '</div></section>';
  }).join('');
}
// Chạy ngay sau khối (trước lần vẽ đầu) để không xô trang: hiện dịp gần nhất đang trong thời gian báo trước
const SPOT_JS = "(function(){var t=new Date();t.setHours(0,0,0,0);var D=function(s){var p=s.split('-');return new Date(+p[0],+p[1]-1,+p[2])},k=0;" +
  "document.querySelectorAll('.spot').forEach(function(e){var d=D(e.dataset.date),on=!k&&D(e.dataset.from)<=t&&d>=t;if(on){k=1;var n=Math.round((d-t)/864e5),c=e.querySelector('.cd');" +
  "c.textContent=n===0?'Hôm nay':n===1?'Ngày mai':'Còn '+n+' ngày';var i=e.querySelector('img[loading]');if(i)i.removeAttribute('loading')}e.hidden=!on})})();";
const eventsInline = () => 'window.VK_EVENTS=' + JSON.stringify(EVENTS) + ';';

/* ---------------- Components ---------------- */

function prayerRow(p, withArticles) {
  const arts = withArticles ? articlesFor(p.slug).filter((a) => a.parent === p.slug) : [];
  return '<li><a class="row" href="' + prayerUrl(p) + '"><span class="pt"><b>' + esc(p.title) + '</b><small>' + esc(p.occasion) + '</small></span><span class="chev">' + ic('right') + '</span></a>' +
    (arts.length ? '<div class="sub">' + arts.map((a) => '<a class="chip" href="' + articleUrl(a) + '">' + esc(a.slug === 'kieng-ky' ? 'Kiêng kỵ' : 'Mâm cúng') + '</a>').join('') + '</div>' : '') + '</li>';
}
// Bài viết liên quan: danh sách gọn (tiêu đề ngắn), 4–6 bài
function relatedArticles(slugs, exclude, max) {
  const out = [];
  const push = (a) => { if (a && !out.includes(a) && !(exclude || []).includes(a) && out.length < max) out.push(a); };
  // 1) bài phụ của chính trang, 2) tối đa 3 bài hỏi đáp của trang, 3) bài phụ của các dịp liên quan
  if (slugs[0]) { articlesFor(slugs[0]).filter((a) => a.parent === slugs[0]).forEach(push); articlesFor(slugs[0]).filter((a) => a.kind === 'guide').slice(0, 3).forEach(push); }
  slugs.forEach((s) => articlesFor(s).filter((a) => a.parent === s).forEach(push));
  slugs.forEach((s) => articlesFor(s).forEach(push));
  const soon = (a) => { const nd = nextDates(mainPrayer(a).dateRule); return nd && nd.rows[0] ? nd.rows[0].jd : 1e9; };
  ARTICLES.slice().sort((x, y) => soon(x) - soon(y)).forEach(push);
  return out;
}
function articleList(list) {
  return '<ul class="alist">' + list.map((a) => '<li><a href="' + articleUrl(a) + '" title="' + esc(a.title) + '">' + ic(articleIcon(a)) + '<span>' + esc(a.short || a.title) + '</span></a></li>').join('') + '</ul>';
}
// Ảnh minh họa (Wikimedia Commons) kèm ghi nguồn
// Tên file ảnh: image.base (bài phụ, hỏi đáp) hoặc slug bài khấn
const imgBase = (p) => p.image.base || p.slug;
const imgUrl = (p, w) => '/images/' + imgBase(p) + '-' + w + '.webp';
function figureHtml(p) {
  const im = p.image; if (!im) return '';
  return '<figure class="fig"><img src="' + imgUrl(p, 800) + '" srcset="' + imgUrl(p, 480) + ' 480w, ' + imgUrl(p, 800) + ' 800w" sizes="(min-width: 768px) 300px, calc(100vw - 32px)" width="800" height="' + Math.round(800 * im.ratio) + '" alt="' + esc(im.alt) + '" fetchpriority="high">' +
    '<figcaption>' + esc(im.caption) + '<span class="credit">' + (im.ai ? 'Ảnh minh họa tạo bằng AI' : 'Ảnh: ' + esc(im.author) + ' / <a href="' + esc(im.page) + '" rel="nofollow noopener" target="_blank">Wikimedia Commons</a> (' + (im.licenseUrl ? '<a href="' + esc(im.licenseUrl) + '" rel="nofollow noopener" target="_blank">' + esc(im.license) + '</a>' : esc(im.license)) + ')') + '</span></figcaption></figure>';
}
const ogImage = (p) => (p && p.image ? '/images/' + imgBase(p) + '-og.jpg' : '/og-default.png');
function articleLd(o) {
  return { '@context': 'https://schema.org', '@type': 'Article', headline: o.title, description: o.description, inLanguage: 'vi', datePublished: o.published, dateModified: o.updated, mainEntityOfPage: SITE.url + o.path, image: SITE.url + (o.image || '/og-default.png'), author: ORG, publisher: ORG };
}

/* ---------------- Pages ---------------- */
const pages = []; // {path, html, lastmod, noindex}
const BUY_NOTE = '<p class="buy-note">Các link “Tham khảo… trên Shopee” là link liên kết: Văn Khấn có thể nhận một khoản hoa hồng nhỏ khi bạn mua, giá của bạn không thay đổi.</p>';
function add(path_, html, lastmod, noindex) {
  if (html.includes('class="buy"')) html = html.includes('</article>') ? html.replace('</article>', BUY_NOTE + '</article>') : html.replace('</main>', '<div class="wrap">' + BUY_NOTE + '</div></main>'); pages.push({ path: path_, html, lastmod: lastmod || TODAY_ISO, noindex }); }
const C_HOME = { name: 'Trang chủ', path: '/' }, C_VK = { name: 'Văn khấn', path: '/van-khan/' };

// Bài văn khấn
PRAYERS.forEach((p) => {
  const cat = byCat(p.category), multi = p.variants.length > 1, nd = nextDates(p.dateRule);
  const crumbs = [C_HOME, C_VK, { name: p.title, path: prayerUrl(p) }];
  const se = seasonFor(p), upd = se ? se.updated : p.updated;
  const facts = [['Thời điểm', p.occasion], ['Giờ cúng', p.time]].concat(p.offerings ? [['Lễ vật', p.offerings]] : []).concat(nd && nd.rows[0] ? [['Lần tới', nd.rows[0].label + ': ' + LC.WEEKDAYS[LC.weekday(nd.rows[0].jd)] + ', ' + vnDate(nd.rows[0].s)]] : []);
  const variants = p.variants.map((v, i) =>
    '<section class="variant" id="' + v.id + '" aria-labelledby="' + v.id + '-h">' +
    '<div class="v-head"><h2 id="' + v.id + '-h">' + esc(multi ? v.title : 'Nội dung bài văn khấn') + '</h2><div class="fs"><button type="button" data-act="fs" data-d="-1" aria-label="A− giảm cỡ chữ">A−</button><button type="button" data-act="fs" data-d="1" aria-label="A+ tăng cỡ chữ">A+</button></div></div>' +
    (v.note ? '<p class="v-note">' + esc(v.note) + '</p>' : '') +
    '<div class="prayer-text">' + v.text.map((t) => '<p' + (/^Nam mô/.test(t) ? ' class="c"' : '') + '>' + esc(t).replace(/\n/g, '<br>') + '</p>').join('') + '</div></section>').join('');
  const arts = relatedArticles([p.slug].concat(p.related || []), [], 6);
  const related = (p.related || []).map(prayer).concat(PRAYERS.filter((x) => x.category === p.category && x.slug !== p.slug && !(p.related || []).includes(x.slug)));
  const sources = (p.sources || []).map((s) => '<li>' + (s.url ? '<a href="' + esc(s.url) + '" rel="nofollow noopener" target="_blank">' + esc(s.name) + '</a>' : esc(s.name)) + '</li>').join('');
  const body = `<article>
<header class="page-head"><a class="chip" href="/van-khan/#${cat.id}">${esc(cat.short)}</a><h1>${esc(p.title)}</h1><p class="lead">${esc(p.intro)}</p><p class="updated">Cập nhật: <time datetime="${upd}">${vnIso(upd)}</time></p></header>
${seasonBox(p, se)}
${p.meaning ? '<section class="meaning" aria-labelledby="mean-h">' + figureHtml(p) + '<h2 id="mean-h">' + esc(p.meaningTitle) + '</h2>' + p.meaning.map((t) => '<p>' + esc(t) + '</p>').join('') + '</section>' : figureHtml(p)}
<dl class="card facts">${facts.map((f) => '<div><dt>' + f[0] + '</dt><dd>' + esc(f[1]) + '</dd></div>').join('')}</dl>
${p.xuatHanh ? xuatHanhSection() : ''}${p.saoHan ? saoHanSection() : ''}
${p.buy ? (() => { const l = p.buy.map((id) => buyLink(id, prayerUrl(p))).join(''); return l ? '<div class="buy-row no-print"><b>' + ic('bag') + 'Đồ lễ, đồ thờ tham khảo</b><small>Xem mẫu và giá trên Shopee</small><div class="buy-l">' + l + '</div></div>' : ''; })() : ''}
${p.regional ? '<p class="region">' + ic('map') + '<span><b>Phong tục mỗi nơi một khác.</b> ' + esc(p.regional) + ' Dưới đây là bài khấn phổ biến, đầy đủ và được nhiều người sử dụng nhất; bạn có thể điều chỉnh lời khấn cho hợp với phong tục gia đình, địa phương mình.</span></p>' : ''}
${multi ? '<nav class="seg" role="tablist" aria-label="Chọn bài khấn">' + p.variants.map((v, i) => '<a role="tab" href="#' + v.id + '" aria-controls="' + v.id + '" aria-selected="' + (i === 0) + '">' + esc(v.label) + '</a>').join('') + '</nav>' : ''}
${variants}
${sources ? '<aside class="sources" aria-label="Nguồn tham khảo"><b>Nguồn tham khảo:</b> <ul>' + sources + '</ul></aside>' : ''}
${arts.length ? '<section class="section no-print" aria-labelledby="art-h"><h2 id="art-h">Bài viết liên quan</h2>' + articleList(arts) + '</section>' : ''}
${nd && nd.rows.length ? '<section class="section no-print" aria-labelledby="dates-h"><h2 id="dates-h">' + esc(nd.title) + '</h2>' + datesTable(nd, p.dateRule.type === 'monthly' ? 'Ngày âm lịch' : 'Dịp') + '</section>' : ''}
${p.faq && p.faq.length ? '<section class="section faq no-print" aria-labelledby="faq-h"><h2 id="faq-h">Câu hỏi thường gặp</h2>' + p.faq.map((f) => '<h3>' + esc(f.q) + '</h3><p>' + esc(f.a) + '</p>').join('') + '</section>' : ''}
<section class="section no-print" aria-labelledby="rel-h"><h2 id="rel-h">Bài văn khấn liên quan</h2><ul class="plist">${related.slice(0, 4).map((r) => prayerRow(r)).join('')}</ul></section>
</article>`;
  const meta = { path: prayerUrl(p), title: se && se.active ? se.title : p.seoTitle, description: se && se.active ? se.description : p.description, published: p.published, updated: upd, image: ogImage(p) };
  add(prayerUrl(p), layout(Object.assign({}, meta, { type: 'article', section: 'van-khan', crumbs, narrow: true, body, jsonld: [articleLd(Object.assign({ title: p.title }, meta))] })), upd);
});

// Bài viết phụ: mâm cúng, kiêng kỵ
ARTICLES.forEach((a) => {
  const parent = prayer(a.parent);
  const crumbs = [C_HOME, C_VK, { name: parent.title, path: prayerUrl(parent) }, { name: a.title, path: articleUrl(a) }];
  const blocks = blocksHtml(a.blocks, articleUrl(a));
  const siblings = relatedArticles([a.parent].concat(a.alsoFor || [], parent.related || []), [a], 6);
  const others = (parent.related || []).map(prayer);
  const body = `<article>
<header class="page-head"><a class="chip" href="${prayerUrl(parent)}">${esc(parent.title)}</a><h1>${esc(a.title)}</h1><p class="updated">Cập nhật: <time datetime="${a.updated}">${vnIso(a.updated)}</time></p></header>
<div class="article-body">${figureHtml(a)}${blocks}</div>
<aside class="cta"><b>${esc(parent.title)}</b><p>Xem bài văn khấn đầy đủ, trình bày rõ ràng, dễ đọc trên điện thoại.</p><a class="btn" href="${prayerUrl(parent)}">Xem bài văn khấn ${ic('right')}</a></aside>
${siblings.length ? '<section class="section" aria-labelledby="more-h"><h2 id="more-h">Bài viết liên quan</h2>' + articleList(siblings) + '</section>' : ''}
<section class="section" aria-labelledby="rel-h"><h2 id="rel-h">Bài văn khấn liên quan</h2><ul class="plist">${[parent].concat(others).slice(0, 4).map((r) => prayerRow(r)).join('')}</ul></section>
</article>`;
  const meta = { path: articleUrl(a), title: a.seoTitle, description: a.description, published: a.published, updated: a.updated, image: ogImage(a.image ? a : parent) };
  add(articleUrl(a), layout(Object.assign({}, meta, { type: 'article', section: 'van-khan', crumbs, narrow: true, body, jsonld: [articleLd(Object.assign({ title: a.title }, meta))] })), a.updated);
});

// Hỏi đáp: giải đáp các chỗ hay nhầm lẫn
const C_HD = { name: 'Hỏi đáp', path: '/hoi-dap/' };
GUIDES.forEach((g) => {
  const crumbs = [C_HOME, C_HD, { name: g.short, path: articleUrl(g) }];
  const prs = g.for.map(prayer);
  const more = GUIDES.filter((x) => x !== g).map((x) => ({ x, n: x.for.filter((s) => g.for.includes(s)).length })).sort((a, b) => b.n - a.n).map((o) => o.x);
  const arts = relatedArticles(g.for, GUIDES, 4);
  const img = prs.find((p) => p.image);
  const body = `<article>
<header class="page-head"><a class="chip" href="/hoi-dap/">Hỏi đáp</a><h1>${esc(g.title)}</h1><p class="updated">Cập nhật: <time datetime="${g.updated}">${vnIso(g.updated)}</time></p></header>
<div class="answer"><b>Trả lời nhanh</b><p>${md(g.answer, articleUrl(g))}</p></div>
<div class="article-body">${figureHtml(g)}${blocksHtml(g.blocks, articleUrl(g))}</div>
<p class="note muted">Nội dung mang tính tham khảo theo phong tục phổ biến; mỗi vùng miền, mỗi gia đình có thể có cách làm riêng.</p>
<section class="section" aria-labelledby="rel-h"><h2 id="rel-h">Bài văn khấn liên quan</h2><ul class="plist">${prs.slice(0, 4).map((r) => prayerRow(r)).join('')}</ul></section>
<section class="section" aria-labelledby="more-h"><h2 id="more-h">Câu hỏi liên quan</h2>${articleList(more.slice(0, 6))}</section>
${arts.length ? '<section class="section" aria-labelledby="art-h"><h2 id="art-h">Mâm cúng và kiêng kỵ</h2>' + articleList(arts) + '</section>' : ''}
</article>`;
  const meta = { path: articleUrl(g), title: g.seoTitle, description: g.description, published: g.published, updated: g.updated, image: ogImage(g.image ? g : img) };
  add(articleUrl(g), layout(Object.assign({}, meta, { type: 'article', section: 'hoi-dap', crumbs, narrow: true, body, jsonld: [articleLd(Object.assign({ title: g.title }, meta))] })), g.updated);
});
(function () {
  const body = `<header class="page-head"><h1>Hỏi đáp về thờ cúng, văn khấn</h1><p class="lead">Giải đáp những điều nhiều người băn khoăn khi cúng lễ: khấn ai trước, cúng giờ nào, chay hay mặn, đồ nào đốt lúc nào, tháng nhuận tính sao, lỡ sơ suất thì xử lý thế nào… Mỗi câu có phần trả lời nhanh và hướng dẫn chi tiết.</p></header>
<ul class="qlist">${GUIDES.map((g) => '<li><a href="' + articleUrl(g) + '"><b>' + esc(g.title) + '</b><span>' + esc(g.answer.length > 150 ? g.answer.slice(0, g.answer.lastIndexOf(' ', 150)) + '…' : g.answer) + '</span></a></li>').join('')}</ul>`;
  const list = { '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: GUIDES.map((g, i) => ({ '@type': 'ListItem', position: i + 1, url: SITE.url + articleUrl(g), name: g.title })) };
  add('/hoi-dap/', layout({ path: '/hoi-dap/', title: 'Hỏi đáp thờ cúng: khấn ai trước, cúng giờ nào, đốt gì', description: 'Giải đáp thắc mắc khi thờ cúng: thứ tự khấn, giờ cúng, cúng chay hay mặn, thắp mấy nén hương, đồ nào đốt ngày 23 và lễ hóa vàng, tháng nhuận, cúng cô hồn.', section: 'hoi-dap', crumbs: [C_HOME, C_HD], narrow: true, body, jsonld: [list] }));
})();

// Tổng hợp văn khấn
(function () {
  const body = `<header class="page-head"><h1>Tổng hợp các bài văn khấn</h1><p class="lead">${PRAYERS.length} bài văn khấn truyền thống được sắp xếp theo dịp cúng: mùng 1 và ngày Rằm, lễ Tết, Thần Tài – khai trương, Rằm tháng Bảy, gia tiên – ngày giỗ – tảo mộ, nhà cửa, đầy tháng – thôi nôi và đi lễ chùa. Mỗi bài kèm ý nghĩa, thời điểm cúng, lễ vật và những lưu ý cần biết.</p>${searchBox('vq', true)}</header>
<nav class="cat-nav" aria-label="Danh mục">${CATS.map((c) => '<a href="#' + c.id + '">' + esc(c.short) + '</a>').join('')}</nav>
${CATS.map((c) => { const ps = PRAYERS.filter((p) => p.category === c.id); return ps.length ? '<section class="section cat-sec" id="' + c.id + '" aria-labelledby="' + c.id + '-h"><h2 id="' + c.id + '-h"><span class="gi">' + ic(c.icon) + '</span>' + esc(c.name) + '</h2><ul class="plist">' + ps.map((p) => prayerRow(p, true)).join('') + '</ul></section>' : ''; }).join('\n')}
<section class="section" aria-labelledby="hd-h"><h2 id="hd-h">Hỏi đáp thường gặp</h2>${articleList(GUIDES.slice(0, 9))}<a class="more-link" href="/hoi-dap/">Xem tất cả câu hỏi ›</a></section>`;
  const list = { '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: PRAYERS.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: SITE.url + prayerUrl(p), name: p.title })) };
  add('/van-khan/', layout({ path: '/van-khan/', title: 'Tổng hợp các bài văn khấn truyền thống Việt Nam', description: 'Tổng hợp văn khấn mùng 1, Rằm, Tết, Thần Tài, khai trương, Rằm tháng Bảy, ngày giỗ, 49 ngày, tảo mộ, nhập trạch, đầy tháng, lễ chùa – đầy đủ, dễ đọc.', section: 'van-khan', crumbs: [C_HOME, C_VK], narrow: true, body, jsonld: [list] }));
})();

// Trang chủ
(function () {
  const monthly = ['mung-1', 'ram'].map(prayer);
  // Bài thường dùng: 4 dịp trong năm sắp tới gần nhất + các bài dùng quanh năm
  const nextJd = (p) => { if (!p.dateRule || p.dateRule.type === 'monthly') return 1e9; for (let jd = TODAY_JD; jd < TODAY_JD + 400; jd++) if (occursOn(p.dateRule, jd)) return jd; return 1e9; };
  const soonest = PRAYERS.filter((p) => nextJd(p) < 1e9).sort((a, b) => nextJd(a) - nextJd(b)).slice(0, 4);
  const common = soonest.concat(['than-tai', 'ngay-gio', 'nhap-trach', 'khai-truong', 'le-chua', 'cung-chung-sinh'].map(prayer)).filter((p, k, arr) => arr.indexOf(p) === k).slice(0, 8);
  const arts = relatedArticles([], [], 6);
  const body = `<section class="home-head"><h1>Văn khấn truyền thống Việt Nam</h1><p>Bài văn khấn mùng 1, ngày Rằm, lễ Tết và các dịp trong năm – đầy đủ, dễ đọc, kèm lễ vật và những điều cần lưu ý.</p>${searchBox('hq', true)}</section>
<div class="spots">${spotlights()}</div><script>${SPOT_JS}</script>
<h2 class="home-h" id="m-h">Văn khấn hàng tháng</h2>
<div class="home-top">
${monthly.map((p) => '<div class="feature"><h3><a href="' + prayerUrl(p) + '">' + esc(p.title) + '</a></h3><p class="when" data-next-lunar="' + p.dateRule.day + '">' + esc(nextLunarText(p.dateRule.day) || p.occasion) + '</p><div class="vlinks">' + p.variants.map((v) => '<a href="' + prayerUrl(p) + '#' + v.id + '">Khấn ' + esc(v.label) + ic('right') + '</a>').join('') + '</div></div>').join('')}
<section class="card home-today" aria-labelledby="t-h"><div class="card-head"><h2 id="t-h">Lịch âm hôm nay</h2></div><a class="today" id="today-widget" href="/lich-am/"><span>Xem lịch âm, ngày hoàng đạo hôm nay ›</span></a></section>
</div>
<div class="home-lists">
<section class="section home-common" aria-labelledby="o-h"><h2 id="o-h">Bài văn khấn thường dùng</h2><ul class="plist cols">${common.map((p) => prayerRow(p)).join('')}</ul><a class="more-link" href="/van-khan/">Xem tất cả ${PRAYERS.length} bài văn khấn ›</a></section>
<section class="card home-events" aria-labelledby="e-h"><div class="card-head"><h2 id="e-h">Ngày lễ sắp tới</h2></div>${eventsList(10, 5)}<a class="more" href="/ngay-le/">Xem tất cả ngày lễ ›</a></section>
</div>
<section class="section" aria-labelledby="a-h"><h2 id="a-h">Mâm cúng và điều kiêng kỵ</h2>${articleList(arts)}</section>
<section class="section" aria-labelledby="q-h"><h2 id="q-h">Hỏi đáp thường gặp</h2>${articleList(GUIDES.slice(0, 6))}<a class="more-link" href="/hoi-dap/">Xem tất cả câu hỏi ›</a></section>
<section class="section" aria-labelledby="ab-h"><h2 id="ab-h">Về Văn Khấn</h2><p>Văn Khấn (vankhan.org) tổng hợp các bài văn khấn cổ truyền phổ biến trong đời sống người Việt, trình bày rõ ràng theo từng dịp cúng, giúp bạn dễ dàng chuẩn bị lễ và đọc khấn đúng. Nội dung mang tính tham khảo; mỗi vùng miền, mỗi gia đình có thể có cách thực hành riêng. <a href="/gioi-thieu/">Tìm hiểu thêm</a>.</p></section>`;
  const ld = [{ '@context': 'https://schema.org', '@type': 'WebSite', name: SITE.name, url: SITE.url + '/', inLanguage: 'vi' }, Object.assign({ '@context': 'https://schema.org' }, ORG)];
  add('/', layout({ path: '/', title: 'Văn Khấn – Bài văn khấn truyền thống Việt Nam đầy đủ, dễ đọc', description: 'Văn khấn mùng 1, ngày Rằm (Thần linh, Thổ địa, Gia tiên), Thần Tài, ông Công ông Táo, Giao thừa, Rằm tháng Bảy, ngày giỗ… kèm lễ vật và kiêng kỵ.', section: '', body, jsonld: ld, scripts: ['lunar-calendar.js', 'calendar.js'], inlineScript: eventsInline() }));
})();

// Lịch âm
add('/lich-am/', layout({ path: '/lich-am/', title: 'Lịch âm hôm nay – Xem ngày âm lịch, ngày hoàng đạo', description: 'Xem lịch âm hôm nay và lịch vạn niên theo tháng: ngày âm lịch, can chi, ngày hoàng đạo, hắc đạo, giờ hoàng đạo, tiết khí và ngày lễ.', section: 'lich-am', crumbs: [C_HOME, { name: 'Lịch âm', path: '/lich-am/' }], scripts: ['lunar-calendar.js', 'calendar.js'], inlineScript: eventsInline(),
  body: `<header class="page-head"><h1>Lịch âm hôm nay</h1><p class="lead">Tra cứu ngày âm lịch, can chi, ngày hoàng đạo – hắc đạo và giờ tốt. Bấm vào một ngày trên lịch để xem chi tiết.</p></header>
<div id="cal-app" class="cal-app"><noscript><p>Vui lòng bật JavaScript để xem lịch âm tương tác. Bạn vẫn có thể xem <a href="/ngay-le/">danh sách ngày lễ âm lịch</a>.</p></noscript></div>
<section class="section" aria-labelledby="h1x"><h2 id="h1x">Lịch âm được tính như thế nào?</h2><p>Lịch âm Việt Nam là âm dương lịch, tính theo chu kỳ Mặt Trăng và vị trí Mặt Trời, theo múi giờ GMT+7. Vì vậy một số ngày mùng 1, Tết của Việt Nam có thể lệch một ngày so với lịch Trung Quốc (GMT+8).</p><p>Ngày mùng 1 và ngày Rằm hàng tháng là hai ngày cúng lễ quan trọng: xem <a href="/van-khan/mung-1/">văn khấn mùng 1</a> và <a href="/van-khan/ram/">văn khấn ngày Rằm</a>.</p></section>` }));

// Giờ hoàng đạo
(function () {
  const pairs = [0, 1, 2, 3, 4, 5].map((c) => { const h = LC.hoursByChi(c); return '<tr><th scope="row">Ngày ' + LC.CHI[c] + ', ' + LC.CHI[c + 6] + '</th><td>' + h.good.map((i) => LC.CHI[i] + ' (' + LC.hourRange(i) + ')').join(', ') + '</td></tr>'; }).join('');
  const canh = LC.CHI.map((c, i) => '<tr><th scope="row">Giờ ' + c + '</th><td>' + LC.hourRange(i) + '</td></tr>').join('');
  add('/gio-hoang-dao/', layout({ path: '/gio-hoang-dao/', title: 'Giờ hoàng đạo hôm nay và bảng tra giờ hoàng đạo theo ngày', description: 'Xem giờ hoàng đạo (giờ tốt) hôm nay và bảng tra giờ hoàng đạo theo địa chi của ngày, giúp chọn giờ cúng lễ, khai trương, xuất hành, nhập trạch.', section: 'gio-hoang-dao', crumbs: [C_HOME, { name: 'Giờ hoàng đạo', path: '/gio-hoang-dao/' }], narrow: true, scripts: ['lunar-calendar.js', 'calendar.js'], inlineScript: eventsInline(),
    body: `<header class="page-head"><h1>Giờ hoàng đạo hôm nay</h1><p class="lead">Giờ hoàng đạo là 6 canh giờ tốt trong ngày, thường được chọn để cúng lễ, khai trương, xuất hành, nhập trạch.</p></header>
<div id="hours-app" class="cal-app" style="min-height:300px"><noscript><p>Bật JavaScript để xem giờ hoàng đạo hôm nay, hoặc tra theo bảng bên dưới.</p></noscript></div>
<section class="section" aria-labelledby="t1"><h2 id="t1">Bảng tra giờ hoàng đạo theo ngày</h2><div class="tbl-wrap"><table class="dtable"><thead><tr><th scope="col">Ngày</th><th scope="col">Giờ hoàng đạo</th></tr></thead><tbody>${pairs}</tbody></table></div><p style="margin-top:10px">Xem địa chi của ngày trên trang <a href="/lich-am/">Lịch âm</a> (phần Bát tự), rồi tra giờ tốt theo bảng trên.</p></section>
<section class="section" aria-labelledby="t2"><h2 id="t2">12 canh giờ trong ngày</h2><div class="tbl-wrap"><table class="dtable"><thead><tr><th scope="col">Canh giờ</th><th scope="col">Thời gian</th></tr></thead><tbody>${canh}</tbody></table></div></section>
<section class="section" aria-labelledby="t3"><h2 id="t3">Chọn giờ hoàng đạo khi cúng lễ</h2><p>Với lễ cúng mùng 1, ngày Rằm hay <a href="/van-khan/nhap-trach/">nhập trạch về nhà mới</a>, nhiều gia đình chọn một giờ hoàng đạo vào buổi sáng. Nếu không thuận tiện, điều quan trọng vẫn là sự thành tâm.</p></section>` }));
})();

// Ngày lễ
(function () {
  const ly0 = LC.solar2lunar(TODAY.d, TODAY.m, TODAY.y).year;
  const yearTable = (ly) => {
    const rows = EVENTS.lunar.map((e) => ({ e, s: LC.lunar2solar(e.day, e.month, ly, 0), lunar: e.day + '/' + e.month }));
    const tet = LC.lunar2solar(1, 1, ly + 1, 0), eve = LC.jdToDate(LC.jdFromDate(tet.d, tet.m, tet.y) - 1), el = LC.solar2lunar(eve.d, eve.m, eve.y);
    rows.push({ e: EVENTS.newYearEve, s: eve, lunar: el.day + '/12' });
    (EVENTS.tiet || []).forEach((e) => { const s = LC.tietDate(e.tiet, ly), tl = s && LC.solar2lunar(s.d, s.m, s.y); if (s) rows.push({ e, s, lunar: tl.day + '/' + tl.month + (tl.leap ? ' nhuận' : '') }); });
    rows.sort((a, b) => LC.jdFromDate(a.s.d, a.s.m, a.s.y) - LC.jdFromDate(b.s.d, b.s.m, b.s.y));
    return '<section class="section" aria-labelledby="y' + ly + '"><h2 id="y' + ly + '">Ngày lễ âm lịch năm ' + LC.canChiYear(ly) + ' (' + ly + ')</h2><div class="tbl-wrap"><table class="dtable"><thead><tr><th scope="col">Ngày lễ</th><th scope="col">Âm lịch</th><th scope="col">Dương lịch</th><th scope="col">Bài khấn</th></tr></thead><tbody>' +
      rows.map((r) => { const jd = LC.jdFromDate(r.s.d, r.s.m, r.s.y); return '<tr><th scope="row">' + esc(r.e.name) + '</th><td>' + r.lunar + '</td><td><time datetime="' + iso(r.s) + '">' + LC.WEEKDAYS[LC.weekday(jd)] + ', ' + vnDate(r.s) + '</time></td><td>' + (r.e.prayer ? '<a href="' + prayerUrl(prayer(r.e.prayer)) + '">Xem</a>' : '–') + '</td></tr>'; }).join('') + '</tbody></table></div></section>';
  };
  const solar = '<section class="section" aria-labelledby="sl"><h2 id="sl">Ngày lễ dương lịch</h2><div class="tbl-wrap"><table class="dtable"><thead><tr><th scope="col">Ngày lễ</th><th scope="col">Ngày</th></tr></thead><tbody>' + EVENTS.solar.map((e) => '<tr><th scope="row">' + esc(e.name) + '</th><td>' + pad(e.day) + '/' + pad(e.month) + '</td></tr>').join('') + '</tbody></table></div></section>';
  add('/ngay-le/', layout({ path: '/ngay-le/', title: 'Ngày lễ, Tết âm lịch ' + ly0 + ' – ' + (ly0 + 1) + ' đổi sang dương lịch', description: 'Lịch các ngày lễ, Tết âm lịch năm ' + LC.canChiYear(ly0) + ' và ' + LC.canChiYear(ly0 + 1) + ': Tết Nguyên Đán, Rằm tháng Giêng, Rằm tháng Bảy, Trung Thu, ông Công ông Táo… đổi sang dương lịch.', section: 'ngay-le', crumbs: [C_HOME, { name: 'Ngày lễ', path: '/ngay-le/' }], narrow: true,
    body: `<header class="page-head"><h1>Ngày lễ, Tết âm lịch ${ly0} – ${ly0 + 1}</h1><p class="lead">Danh sách các ngày lễ, Tết theo âm lịch và ngày dương lịch tương ứng, kèm bài văn khấn cho từng dịp. Cập nhật <time datetime="${TODAY_ISO}">${vnDate(TODAY)}</time>.</p></header>
<section class="section" aria-labelledby="up"><h2 id="up">Sắp tới</h2><div class="card">${eventsList(12, 6)}</div></section>
${yearTable(ly0)}${yearTable(ly0 + 1)}${solar}` }));
})();

// Giới thiệu
add('/gioi-thieu/', layout({ path: '/gioi-thieu/', title: 'Giới thiệu Văn Khấn (vankhan.org)', description: 'Văn Khấn tổng hợp bài văn khấn truyền thống Việt Nam, lịch âm và ngày giờ hoàng đạo. Tìm hiểu mục đích, nguồn tham khảo và cách chúng tôi biên soạn nội dung.', section: '', crumbs: [C_HOME, { name: 'Giới thiệu', path: '/gioi-thieu/' }], narrow: true,
  body: `<article class="article-body"><header class="page-head"><h1>Giới thiệu Văn Khấn</h1></header>
<p>Văn Khấn (vankhan.org) là trang tổng hợp các bài văn khấn truyền thống của người Việt: văn khấn mùng 1, ngày Rằm, lễ Tết, Thần Tài, Rằm tháng Bảy, ngày giỗ, nhập trạch… kèm lịch âm, ngày giờ hoàng đạo.</p>
<h2>Mục đích</h2><p>Giúp mọi gia đình dễ dàng tìm đúng bài khấn cho từng dịp, hiểu ý nghĩa của lễ cúng, đọc rõ ràng trên điện thoại và chuẩn bị lễ vật chu đáo.</p>
<h2>Link mua tham khảo</h2><p>Ở một số món đồ lễ, đồ thờ, chúng tôi đặt link “Tham khảo… trên Shopee” để bạn tiện xem mẫu và giá. Đây là link liên kết (affiliate): nếu bạn mua qua link, Văn Khấn có thể nhận một khoản hoa hồng nhỏ từ Shopee, giá bạn trả không thay đổi. Khoản này giúp duy trì trang miễn phí. Nội dung bài khấn và lời khuyên không phụ thuộc vào việc bạn có mua hay không; những món không bắt buộc, chúng tôi vẫn ghi rõ là không bắt buộc.</p>
<h2>Cách biên soạn nội dung</h2><ul><li>Bài khấn được tổng hợp, đối chiếu từ sách <em>Văn khấn cổ truyền Việt Nam</em> (NXB Văn hóa Thông tin) và các bài viết phổ biến trên báo chí (Znews, VTC News, Báo Hà Tĩnh, Báo Quốc tế…). Nguồn tham khảo được ghi cuối mỗi bài khấn.</li><li>Mỗi bài chia rõ đối tượng khấn (Thần linh, Thổ địa, Gia tiên) và thời điểm cúng.</li><li>Lịch âm tính theo múi giờ Việt Nam (GMT+7).</li><li>Ảnh minh họa lấy từ Wikimedia Commons theo giấy phép tự do (CC0, CC BY, CC BY-SA); tác giả và giấy phép ghi ngay dưới từng ảnh. Ảnh đã được cắt khung, thu nhỏ để trang tải nhanh.</li>${PRAYERS.concat(ARTICLES, GUIDES).some((x) => x.image && x.image.ai) ? '<li>Một số ảnh minh họa được tạo bằng AI theo phong cách mộc mạc, gần với đời sống thường ngày; những ảnh này được ghi rõ “Ảnh minh họa tạo bằng AI” ngay dưới ảnh.</li>' : ''}</ul>
<h2>Lưu ý</h2><p>Phong tục thờ cúng có khác biệt giữa các vùng miền và từng gia đình. Nội dung trên Văn Khấn mang tính tham khảo; điều quan trọng nhất vẫn là lòng thành kính.</p><h2>Liên hệ</h2><p>Góp ý nội dung, báo lỗi hoặc hợp tác: xem trang <a href="/lien-he/">Liên hệ</a>. Cách chúng tôi xử lý dữ liệu khi bạn truy cập: xem <a href="/chinh-sach-bao-mat/">Chính sách bảo mật</a>.</p></article>` }));

// Liên hệ
const CONTACT_EMAIL = 'lienhe@vankhan.org';
add('/lien-he/', layout({ path: '/lien-he/', title: 'Liên hệ: góp ý, báo lỗi, hợp tác', description: 'Liên hệ Văn Khấn để góp ý bài văn khấn, báo lỗi nội dung, lịch âm hoặc đề xuất hợp tác. Email: ' + CONTACT_EMAIL + '.', section: '', crumbs: [C_HOME, { name: 'Liên hệ', path: '/lien-he/' }], narrow: true,
  body: `<article class="article-body"><header class="page-head"><h1>Liên hệ</h1></header>
<p>Văn Khấn (vankhan.org) luôn mong nhận được góp ý để nội dung ngày càng chính xác, dễ dùng hơn.</p>
<div class="answer"><b>Email</b><p><a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a></p></div>
<h2>Bạn có thể liên hệ khi</h2><ul>
<li>Phát hiện lỗi chính tả, lỗi trong bài văn khấn, hoặc ngày âm lịch, giờ hoàng đạo hiển thị chưa đúng (vui lòng gửi kèm đường dẫn trang).</li>
<li>Muốn góp ý phong tục ở địa phương mình, hoặc đề xuất bài khấn, câu hỏi chưa có trên trang.</li>
<li>Gặp lỗi hiển thị trên điện thoại, máy tính (cho biết tên máy, trình duyệt nếu được).</li>
<li>Đề xuất hợp tác: cửa hàng đồ thờ, dịch vụ mâm cúng, nội dung văn hóa.</li>
</ul>
<h2>Lưu ý</h2><ul>
<li>Chúng tôi cố gắng trả lời trong vòng vài ngày làm việc. Những dịp cao điểm (cận Tết, Rằm tháng Bảy) có thể chậm hơn.</li>
<li>Văn Khấn chỉ cung cấp thông tin tham khảo về phong tục; chúng tôi không nhận xem bói, cúng giải hạn hay làm lễ thay.</li>
<li>Thông tin bạn gửi qua email chỉ dùng để trả lời bạn. Xem thêm <a href="/chinh-sach-bao-mat/">Chính sách bảo mật</a>.</li>
</ul></article>` }));

// Chính sách bảo mật
add('/chinh-sach-bao-mat/', layout({ path: '/chinh-sach-bao-mat/', title: 'Chính sách bảo mật', description: 'Văn Khấn thu thập những dữ liệu gì khi bạn truy cập, dùng Google Analytics, cookie, link liên kết Shopee ra sao và quyền của bạn đối với dữ liệu cá nhân.', section: '', crumbs: [C_HOME, { name: 'Chính sách bảo mật', path: '/chinh-sach-bao-mat/' }], narrow: true,
  body: `<article class="article-body"><header class="page-head"><h1>Chính sách bảo mật</h1><p class="updated">Có hiệu lực từ: <time datetime="2026-12-24">24/12/2026</time></p></header>
<p>Trang này giải thích Văn Khấn (vankhan.org và app Văn Khấn trên điện thoại, sau đây gọi là “chúng tôi”) thu thập và sử dụng dữ liệu như thế nào. Chúng tôi chỉ thu thập ở mức cần thiết để vận hành và cải thiện dịch vụ. Phần riêng cho app điện thoại ở <a href="#app">mục 10</a>.</p>
<h2>1. Chúng tôi không yêu cầu thông tin cá nhân</h2>
<p>Bạn đọc toàn bộ nội dung mà không cần đăng ký, đăng nhập hay điền biểu mẫu. Chúng tôi không thu thập họ tên, số điện thoại, địa chỉ của bạn, trừ khi bạn tự gửi email cho chúng tôi.</p>
<h2>2. Dữ liệu thống kê truy cập (Google Analytics)</h2>
<p>Chúng tôi dùng Google Analytics 4 để biết trang nào được đọc nhiều, người đọc đến từ đâu (ví dụ từ Google tìm kiếm), dùng điện thoại hay máy tính. Google Analytics dùng cookie và có thể ghi nhận:</p>
<ul><li>Trang đã xem, thời gian xem, trang dẫn tới.</li><li>Loại thiết bị, trình duyệt, hệ điều hành, khu vực ước tính (tỉnh/thành, quốc gia).</li><li>Lượt bấm vào link mua tham khảo (tên món đồ, trang có link), để biết món nào hữu ích với người đọc.</li></ul>
<p>Dữ liệu này ở dạng thống kê tổng hợp, chúng tôi không dùng để nhận diện từng cá nhân. Google xử lý dữ liệu theo <a href="https://policies.google.com/privacy?hl=vi" rel="nofollow noopener" target="_blank">Chính sách quyền riêng tư của Google</a>. Bạn có thể từ chối bằng cách chặn cookie trong trình duyệt hoặc cài <a href="https://tools.google.com/dlpage/gaoptout?hl=vi" rel="nofollow noopener" target="_blank">tiện ích chặn Google Analytics</a>; trang vẫn dùng bình thường.</p>
<h2>3. Lưu trên thiết bị của bạn</h2>
<p>Khi bạn chỉnh cỡ chữ bài khấn (nút A− / A+), lựa chọn được lưu ngay trên trình duyệt của bạn (localStorage) để lần sau mở lại vẫn giữ cỡ chữ đó. Dữ liệu này không được gửi về máy chủ.</p>
<h2>4. Hạ tầng máy chủ (Cloudflare)</h2>
<p>Website được phục vụ qua Cloudflare. Như mọi website, khi bạn truy cập, Cloudflare tiếp nhận địa chỉ IP và thông tin kỹ thuật của yêu cầu để chuyển trang đến bạn, chống tấn công và đảm bảo an toàn. Xem <a href="https://www.cloudflare.com/privacypolicy/" rel="nofollow noopener" target="_blank">chính sách của Cloudflare</a>.</p>
<h2>5. Link liên kết (Shopee)</h2>
<p>Một số món đồ lễ, đồ thờ có link “Tham khảo… trên Shopee”. Đây là link liên kết (affiliate): khi bạn bấm và mua, chúng tôi có thể nhận hoa hồng nhỏ, giá bạn trả không đổi. Sau khi bấm, bạn rời khỏi Văn Khấn; Shopee có thể đặt cookie để ghi nhận đơn hàng và xử lý dữ liệu theo chính sách riêng của Shopee. Chúng tôi không nhận được thông tin cá nhân hay chi tiết đơn hàng của bạn.</p>
<h2>6. Liên kết sang trang khác</h2>
<p>Bài viết có thể dẫn tới trang khác (nguồn tham khảo, Wikimedia Commons…). Chúng tôi không chịu trách nhiệm về cách các trang đó xử lý dữ liệu.</p>
<h2>7. Email bạn gửi cho chúng tôi</h2>
<p>Nếu bạn gửi email, chúng tôi chỉ dùng địa chỉ và nội dung đó để trả lời, không chia sẻ cho bên khác, không gửi quảng cáo.</p>
<h2>8. Quyền của bạn</h2>
<p>Theo quy định của pháp luật Việt Nam về bảo vệ dữ liệu cá nhân, bạn có quyền được biết, yêu cầu xem, chỉnh sửa hoặc xóa dữ liệu liên quan đến mình. Vì chúng tôi không lưu thông tin nhận diện cá nhân ngoài email bạn tự gửi, bạn có thể yêu cầu xóa thư đó bất cứ lúc nào qua <a href="/lien-he/">trang Liên hệ</a>.</p>
<h2>9. Trẻ em</h2>
<p>Nội dung dành cho người đọc nói chung; chúng tôi không chủ đích thu thập dữ liệu của trẻ em.</p>
<h2 id="app">10. App Văn Khấn trên điện thoại (iOS, Android)</h2>
<p>App không có tài khoản, không dùng Google Analytics hay bất kỳ công cụ theo dõi, quảng cáo nào, và không thu thập dữ liệu cá nhân của bạn.</p>
<ul><li><b>Dữ liệu chỉ lưu trên điện thoại của bạn:</b> bài đã lưu, cỡ chữ, cài đặt nhắc lịch, tên và ngày giỗ bạn tự nhập. Những dữ liệu này không được gửi về máy chủ của chúng tôi hay bên nào khác. Gỡ app là xóa toàn bộ.</li>
<li><b>Thông báo nhắc lịch:</b> được hẹn giờ ngay trên điện thoại (thông báo cục bộ), không dùng máy chủ gửi thông báo. Bạn có thể tắt trong app hoặc trong Cài đặt của máy bất cứ lúc nào.</li>
<li><b>Kết nối mạng:</b> app chỉ tải nội dung bài mới và ảnh minh họa từ vankhan.org (qua Cloudflare, xem mục 4), không gửi kèm thông tin nào về bạn. Không có mạng app vẫn dùng được.</li>
<li><b>Link mở bằng ứng dụng khác:</b> link “Tham khảo… trên Shopee” (mục 5), email liên hệ, nguồn ảnh Wikimedia Commons mở bằng app Shopee, trình duyệt hoặc ứng dụng email trên máy bạn; khi đó chính sách của bên đó được áp dụng.</li>
<li><b>Quyền truy cập:</b> app chỉ xin quyền gửi thông báo (không bắt buộc). App không truy cập danh bạ, vị trí, ảnh, micro hay camera.</li></ul>
<h2>11. Thay đổi chính sách</h2>
<p>Khi có thay đổi (ví dụ thêm dịch vụ mới), chúng tôi cập nhật trang này và ngày hiệu lực ở đầu trang.</p>
<p>Câu hỏi về chính sách này: <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>.</p></article>` }));

// 404
add('/404.html', layout({ path: '/404.html', title: 'Không tìm thấy trang', description: 'Trang bạn tìm không tồn tại.', noindex: true, narrow: true, section: '',
  body: `<header class="page-head"><h1>Không tìm thấy trang</h1><p class="lead">Đường dẫn có thể đã thay đổi. Mời bạn xem các bài văn khấn phổ biến:</p></header><ul class="plist">${['mung-1', 'ram', 'than-tai', 'giao-thua'].map((s) => prayerRow(prayer(s))).join('')}</ul>` }), null, true);

/* ---------------- Kiểm tra liên kết nội bộ trong nội dung ---------------- */
{ const ok = new Set(pages.map((p) => p.path)); LINKS.forEach((l) => check(ok.has(l.href.split('#')[0]), l.from + ': liên kết hỏng ' + l.href)); }

/* ---------------- Write ---------------- */
pages.forEach((pg) => {
  const html = pg.html;
  const file = pg.path.endsWith('.html') ? path.join(DIST, pg.path) : path.join(DIST, pg.path, 'index.html');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
});
const sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  pages.filter((p) => !p.noindex).map((p) => '  <url><loc>' + SITE.url + p.path + '</loc><lastmod>' + p.lastmod + '</lastmod></url>').join('\n') + '\n</urlset>\n';
fs.writeFileSync(path.join(DIST, 'sitemap.xml'), sitemap);
fs.writeFileSync(path.join(DIST, 'assets', 'search.json'), SEARCH_JSON);
fs.writeFileSync(path.join(DIST, 'robots.txt'), 'User-agent: *\nAllow: /\nDisallow: /app/\n\nSitemap: ' + SITE.url + '/sitemap.xml\n');
// Nội dung cho app điện thoại: app tải version.json (rất nhẹ), khác phiên bản mới tải content.json
{
  const { appData } = require('./app-data.js');
  const d = appData(ROOT);
  fs.mkdirSync(path.join(DIST, 'app'), { recursive: true });
  fs.writeFileSync(path.join(DIST, 'app', 'content.json'), JSON.stringify(d));
  fs.writeFileSync(path.join(DIST, 'app', 'version.json'), JSON.stringify({ format: d.format, version: d.version, builtAt: d.builtAt }));
}

console.log('✔ Đã build ' + pages.length + ' trang → dist/ (ngày build ' + vnDate(TODAY) + ')');
// Gợi ý mua: trang trong 'on' phải tồn tại, url phải là https
SHOP.forEach((x) => { check(!x.url || /^https:\/\//.test(x.url), 'shop.json ' + x.id + ': url phải bắt đầu bằng https://'); });
console.log('ℹ Link mua tham khảo: ' + BUY_USED.size + '/' + SHOP.length + ' món đang được dùng' + (SHOP.length - BUY_USED.size ? ' (chưa dùng: ' + SHOP.filter((x) => !BUY_USED.has(x.id)).map((x) => x.id).join(', ') + ')' : ''));
if (warnings.length) { console.log('⚠ Cảnh báo nội dung:'); warnings.forEach((w) => console.log('  - ' + w)); }
