# vankhan.org – Văn khấn truyền thống Việt Nam

Website cung cấp bài văn khấn truyền thống (chức năng chính), kèm lịch âm, giờ hoàng đạo, ngày lễ (chức năng phụ).
Website tĩnh, sinh HTML cho từng trang để **tối ưu SEO Google**. Không framework, không thư viện ngoài.

## Chạy

```bash
npm run dev     # build + server http://localhost:8080 (tự build lại khi sửa file)
                # Xem trước PC + mobile cùng lúc: http://localhost:8080/__preview/
npm run build   # build ra dist/ để deploy
```

Env khi build: `SITE_URL` (mặc định `https://vankhan.org`), `BUILD_DATE=YYYY-MM-DD` (mặc định hôm nay).

## Cấu trúc

```
content/                 Nội dung (JSON) – nguồn duy nhất cho cả web và app
  prayers.json           Bài văn khấn (variants = các phiên bản, VD: Thần linh / Gia tiên)
  articles.json          Bài phụ: mâm cúng, kiêng kỵ (parent = bài khấn chính)
  categories.json        Danh mục
  events.json            Ngày lễ âm/dương lịch
src/lib/lunar-calendar.js  Lịch âm, can chi, ngày/giờ hoàng đạo (dùng chung Node + trình duyệt)
src/build/build.js       Sinh HTML tĩnh, sitemap.xml, robots.txt, kiểm tra dữ liệu
src/build/serve.js       Dev server + trang xem trước PC/mobile
src/assets/              site.css, site.js (tiện ích nhỏ), calendar.js (lịch tương tác)
static/                  favicon, logo, ảnh OG – copy nguyên vào dist/
docs/seo-guidelines.md   Lưu ý SEO, checklist khi deploy, hướng phát triển
docs/screenshots/        Ảnh chụp kiểm tra giao diện
app/                     App iOS/Android (Expo), dùng lại content/ và lịch âm: xem app/README.md
```

## Thêm nội dung

- **Bài khấn mới:** thêm object vào `content/prayers.json` (slug không dấu, có `seoTitle` ≤ 58 ký tự, `description` ≤ 160 ký tự, `related`).
- **Bài phụ:** thêm vào `content/articles.json` với `parent` = slug bài khấn. URL sẽ là `/van-khan/<parent>/<slug>/`.
- Chạy `npm run build`: script sẽ cảnh báo nếu slug trùng, liên kết hỏng, hoặc title/description quá dài.
- Khi sửa nội dung, cập nhật trường `updated` (dùng cho sitemap và ngày cập nhật hiển thị trên trang).

## Lưu ý

- Bảng "ngày cúng sắp tới" và trang Ngày lễ được tính **lúc build** → cần build lại định kỳ (hằng tháng).
- Xem chi tiết SEO và checklist deploy: [docs/seo-guidelines.md](docs/seo-guidelines.md).
