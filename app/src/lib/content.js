// Truy cập nội dung (đồng bộ từ content/*.json của web, xem scripts/sync-content.js)
import data from '../data/content.json';
import { fold } from './text';

export const PRAYERS = data.prayers;
export const ARTICLES = data.articles.map((a) => ({ ...a, kind: 'article' }));
export const GUIDES = data.guides.map((g) => ({ ...g, kind: 'guide' }));
export const CATEGORIES = data.categories;
export const EVENTS = data.events;
export const SHOP = data.shop.items;
export const SHOP_NOTE =
  'Các link “Tham khảo… trên Shopee” là link liên kết: Văn Khấn có thể nhận một khoản hoa hồng nhỏ khi bạn mua, giá của bạn không thay đổi.';

const bySlug = (list) => Object.fromEntries(list.map((x) => [x.slug, x]));
const P = bySlug(PRAYERS);
// Bài phụ trùng slug giữa các bài khấn (mam-cung, kieng-ky) → khóa theo bài cha
const A = Object.fromEntries(ARTICLES.map((a) => [a.parent + '/' + a.slug, a]));
const G = bySlug(GUIDES);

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
const INDEX = [
  ...PRAYERS.map((p) => ({ item: p, type: 'Văn khấn', hay: fold([p.title, p.occasion, p.description].join(' ')) })),
  ...ARTICLES.map((a) => ({ item: a, type: 'Bài viết', hay: fold([a.title, a.description].join(' ')) })),
  ...GUIDES.map((g) => ({ item: g, type: 'Hỏi đáp', hay: fold([g.title, g.description].join(' ')) })),
];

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
