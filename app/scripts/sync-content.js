// Chép nội dung từ web (../content/*.json, ../src/lib/lunar-calendar.js, ảnh 480px) vào app.
// Nguồn nội dung duy nhất vẫn là content/*.json của web; KHÔNG sửa file sinh ra trong app/src/data.
// Chạy tự động khi `npm install` / `npm start`; chạy tay: `node scripts/sync-content.js`.
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');
const APP = path.join(__dirname, '..');
const OUT = path.join(APP, 'src', 'data');
const IMG_OUT = path.join(APP, 'assets', 'content-images');
const read = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, 'content', f), 'utf8'));

fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(IMG_OUT, { recursive: true });

const prayers = read('prayers.json').map((p) => {
  const { seoTitle, seasonTitle, published, ...rest } = p; // bỏ trường chỉ dùng cho SEO web
  return rest;
});
const articles = read('articles.json').map(({ seoTitle, published, ...a }) => a);
const guides = read('guides.json').map(({ seoTitle, published, ...g }) => g);
const data = {
  generated: new Date().toISOString(),
  prayers,
  articles,
  guides,
  categories: read('categories.json'),
  events: read('events.json'),
  shop: read('shop.json'),
};
fs.writeFileSync(path.join(OUT, 'content.json'), JSON.stringify(data));

// Lịch âm: dùng chung đúng file của web
fs.copyFileSync(path.join(ROOT, 'src', 'lib', 'lunar-calendar.js'), path.join(OUT, 'lunar-calendar.js'));

// Icon SVG: lấy đúng bộ ICONS của web (src/build/build.js) để app và web cùng một kiểu
const buildSrc = fs.readFileSync(path.join(ROOT, 'src', 'build', 'build.js'), 'utf8');
const m = buildSrc.match(/const ICONS = (\{[\s\S]*?\n\});/);
if (!m) throw new Error('Không tìm thấy ICONS trong build.js');
fs.writeFileSync(path.join(OUT, 'web-icons.json'), JSON.stringify(new Function('return ' + m[1])()));

// Ảnh: bản 800px (đủ nét cho màn hình điện thoại, ~4,6MB cho cả bộ). Metro cần require() tĩnh nên sinh bảng images.js.
const base = (x) => (x.image && (x.image.base || x.slug)) || null;
const bases = [...new Set([...prayers, ...articles, ...guides].map(base).filter(Boolean))];
const src = path.join(ROOT, 'static', 'images');
const lines = [];
const missing = [];
for (const b of bases) {
  const f = b + '-800.webp';
  if (!fs.existsSync(path.join(src, f))) { missing.push(f); continue; }
  fs.copyFileSync(path.join(src, f), path.join(IMG_OUT, f));
  lines.push('  ' + JSON.stringify(b) + ": require('../../assets/content-images/" + f + "'),");
}
fs.writeFileSync(path.join(OUT, 'images.js'), '// File sinh tự động bởi scripts/sync-content.js\nexport default {\n' + lines.join('\n') + '\n};\n');

console.log('Đã đồng bộ nội dung: ' + prayers.length + ' bài khấn, ' + articles.length + ' bài phụ, ' + guides.length + ' hỏi đáp, ' + lines.length + ' ảnh.');
if (missing.length) console.warn('Thiếu ảnh: ' + missing.join(', '));
