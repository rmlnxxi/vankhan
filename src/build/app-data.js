// Gói nội dung cho app điện thoại (dùng chung cho web build và app/scripts/sync-content.js).
// Web build xuất ra dist/app/content.json + dist/app/version.json; app tải về để có bài mới
// mà không cần phát hành lại app. Đổi cấu trúc dữ liệu theo kiểu app cũ không đọc được → tăng FORMAT.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const FORMAT = 1;

function appData(root) {
  const read = (f) => JSON.parse(fs.readFileSync(path.join(root, 'content', f), 'utf8'));
  // Bỏ trường chỉ dùng cho SEO của web
  const strip = ({ seoTitle, seasonTitle, published, ...rest }) => rest;
  const body = {
    prayers: read('prayers.json').map(strip),
    articles: read('articles.json').map(strip),
    guides: read('guides.json').map(strip),
    categories: read('categories.json'),
    events: read('events.json'),
    shop: read('shop.json'),
  };
  const version = crypto.createHash('md5').update(JSON.stringify(body)).digest('hex').slice(0, 12);
  return { format: FORMAT, version, builtAt: new Date().toISOString(), ...body };
}

// Tên ảnh của một mục (giống imgBase của web)
const imageBase = (x) => (x.image && (x.image.base || x.slug)) || null;

module.exports = { appData, imageBase, FORMAT };
