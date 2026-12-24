// Truy cập nội dung. Bản gốc đóng gói sẵn trong app (scripts/sync-content.js); bản mới hơn tải từ
// vankhan.org/app/content.json (xem lib/update.js) được nạp đè lúc mở app bằng applyContent().
// Các mảng/đối tượng dưới đây được thay nội dung tại chỗ (không gán lại) để mọi nơi import vẫn dùng được.
import bundled from '../data/content.json';
import { fold } from './text';

export const FORMAT = 1;
export const PRAYERS = [];
export const ARTICLES = [];
export const GUIDES = [];
export const CATEGORIES = [];
export const EVENTS = {};
export const SHOP = [];
export const CONTENT_INFO = { version: '', builtAt: '', source: 'bundled' };
export const SHOP_NOTE =
  'Các link “Tham khảo… trên Shopee” là link liên kết: Văn Khấn có thể nhận một khoản hoa hồng nhỏ khi bạn mua, giá của bạn không thay đổi.';

const bySlug = (list) => Object.fromEntries(list.map((x) => [x.slug, x]));
let P = {};
// Bài phụ trùng slug giữa các bài khấn (mam-cung, kieng-ky) → khóa theo bài cha
let A = {};
let G = {};
let INDEX = [];

const fill = (arr, items) => arr.splice(0, arr.length, ...items);

const isList = (x) => Array.isArray(x) && x.every((o) => !!o && typeof o === 'object');
const hasSlugs = (x) => isList(x) && x.every((o) => typeof o.slug === 'string' && typeof o.title === 'string');
export const isValidContent = (d) =>
  !!d && d.format === FORMAT && typeof d.version === 'string' && typeof d.builtAt === 'string' &&
  hasSlugs(d.prayers) && d.prayers.length > 0 && hasSlugs(d.articles) && hasSlugs(d.guides) && isList(d.categories) &&
  !!d.events && isList(d.events.lunar) && isList(d.events.solar) && !!d.shop && isList(d.shop.items);

// Quay về bản đóng gói sẵn (khi bản tải về bị lỗi lúc nạp)
export const resetContent = () => applyContent(bundled);

export function applyContent(d, source = 'bundled') {
  fill(PRAYERS, d.prayers);
  fill(ARTICLES, d.articles.map((a) => ({ ...a, kind: 'article' })));
  fill(GUIDES, d.guides.map((g) => ({ ...g, kind: 'guide' })));
  fill(CATEGORIES, d.categories);
  Object.keys(EVENTS).forEach((k) => delete EVENTS[k]);
  Object.assign(EVENTS, d.events);
  fill(SHOP, d.shop.items);
  P = bySlug(PRAYERS);
  A = Object.fromEntries(ARTICLES.map((a) => [a.parent + '/' + a.slug, a]));
  G = bySlug(GUIDES);
  INDEX = buildIndex();
  Object.assign(CONTENT_INFO, { version: d.version, builtAt: d.builtAt, source });
}

export const prayer = (slug) => P[slug];
export const article = (parent, slug) => A[parent + '/' + slug];
export const guide = (slug) => G[slug];
export const category = (id) => CATEGORIES.find((c) => c.id === id);
export const shopItem = (id) => SHOP.find((x) => x.id === id && x.url);
export const prayersIn = (catId) => PRAYERS.filter((p) => p.category === catId);

// Bài phụ (mâm cúng, kiêng kỵ…) + hỏi đáp gắn với một bài khấn (giống articlesFor của web)
export const articlesFor = (slug) =>
  ARTICLES.filter((a) => a.parent === slug || (a.alsoFor || []).includes(slug)).concat(
    GUIDES.filter((g) => g.for.includes(slug)),
  );

export function relatedArticles(slugs, exclude = [], max = 6) {
  const out = [];
  for (const s of slugs) {
    for (const a of articlesFor(s)) {
      if (out.length >= max) return out;
      if (!exclude.includes(a.slug) && !out.includes(a)) out.push(a);
    }
  }
  return out;
}

export function relatedPrayers(p, max = 4) {
  const rel = (p.related || []).map(prayer).filter(Boolean);
  const same = PRAYERS.filter((x) => x.category === p.category && x.slug !== p.slug && !rel.includes(x));
  return rel.concat(same).slice(0, max);
}

// Đường dẫn trong app cho một mục nội dung
export const hrefOf = (x) =>
  x.kind === 'guide'
    ? '/hoi-dap/' + x.slug
    : x.kind === 'article'
      ? '/bai/' + x.parent + '/' + x.slug
      : '/van-khan/' + x.slug;

// Link nội bộ của web ("/van-khan/mung-1/#gia-tien", "/hoi-dap/x/", "/lich-am/") → route của app
export function webPathToRoute(path) {
  const [p, hash] = path.split('#');
  const seg = p.split('/').filter(Boolean);
  if (seg[0] === 'van-khan' && seg.length === 1) return '/';
  if (seg[0] === 'van-khan' && seg.length === 2) return '/van-khan/' + seg[1] + (hash ? '?v=' + hash : '');
  if (seg[0] === 'van-khan' && seg.length === 3) return '/bai/' + seg[1] + '/' + seg[2];
  if (seg[0] === 'hoi-dap' && seg.length === 1) return '/hoi-dap';
  if (seg[0] === 'hoi-dap') return '/hoi-dap/' + seg[1];
  if (seg[0] === 'lich-am' || seg[0] === 'gio-hoang-dao') return '/lich';
  return null;
}

// Ô tìm kiếm: gõ có dấu hay không dấu đều ra (giống web)
function buildIndex() {
  return [
    ...PRAYERS.map((p) => ({ item: p, type: 'Văn khấn', hay: fold([p.title, p.occasion, p.description].join(' ')) })),
    ...ARTICLES.map((a) => ({ item: a, type: 'Bài viết', hay: fold([a.title, a.description].join(' ')) })),
    ...GUIDES.map((g) => ({ item: g, type: 'Hỏi đáp', hay: fold([g.title, g.description].join(' ')) })),
  ];
}

export function search(q) {
  const words = fold(q).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  return INDEX.map((x) => {
    if (!words.every((w) => x.hay.includes(w))) return null;
    const t = fold(x.item.title);
    const score = words.reduce((s, w) => s + (t.includes(w) ? 2 : 1), 0) + (x.type === 'Văn khấn' ? 1 : 0);
    return { ...x, score };
  })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score)
    .slice(0, 30);
}

applyContent(bundled);
