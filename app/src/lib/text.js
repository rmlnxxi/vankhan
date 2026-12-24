// Bỏ dấu tiếng Việt, chữ thường: dùng cho tìm kiếm không dấu
export const fold = (s) =>
  (s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();

// Tách chuỗi nội dung có "[chữ](/duong-dan/)" và "{mua:id}" thành các đoạn để hiển thị.
// Trả về { parts: [{t:'text', s} | {t:'link', s, href}], buys: [id] }
// (web hiện link mua ngay dưới dòng đó, app cũng vậy)
export function parseInline(str) {
  const buys = [];
  const s = (str || '').replace(/\s*\{mua:([a-z0-9-]+)\}/g, (m, id) => {
    buys.push(id);
    return '';
  });
  const parts = [];
  const re = /\[([^\]]+)\]\((\/[a-z0-9\-\/#]*)\)/g;
  let last = 0;
  let m;
  while ((m = re.exec(s))) {
    if (m.index > last) parts.push({ t: 'text', s: s.slice(last, m.index) });
    parts.push({ t: 'link', s: m[1], href: m[2] });
    last = re.lastIndex;
  }
  if (last < s.length) parts.push({ t: 'text', s: s.slice(last) });
  return { parts, buys };
}
