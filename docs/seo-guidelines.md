# Lưu ý SEO cho vankhan.org

Mục tiêu số 1: SEO Google. Website mới nên cần đặc biệt chú ý tới: crawl/index sạch, nội dung đủ sâu, và internal link chặt chẽ.

## 1. Kiến trúc & dữ liệu

| Lớp | Thư mục | Vai trò |
|---|---|---|
| Nội dung | `content/*.json` | Nguồn duy nhất cho bài khấn, bài phụ, danh mục, ngày lễ. **App iOS/Android sau này đọc lại chính các file này** (đóng gói kèm app hoặc qua API). |
| Logic lịch | `src/lib/lunar-calendar.js` | Tính lịch âm, can chi, ngày/giờ hoàng đạo. Không phụ thuộc DOM, chạy được cả Node, trình duyệt và React Native. |
| Build | `src/build/build.js` | Sinh HTML tĩnh cho từng trang, sitemap.xml, robots.txt. Đồng thời kiểm tra dữ liệu (slug trùng, liên kết hỏng, title/description quá dài). |
| Giao diện | `src/assets/*` | CSS + JS nhỏ, chỉ để tăng tiện ích. Nội dung luôn có sẵn trong HTML. |

Quy tắc:
- **Không render nội dung bằng JS.** Mọi nội dung cần SEO (bài khấn, FAQ, bảng ngày) phải có trong HTML lúc build.
- JS chỉ để làm tiện ích: tab, sao chép, cỡ chữ, lịch tương tác, đếm ngược.
- App sau này nên giữ cùng mô hình: danh mục → bài khấn → tab phiên bản → bài phụ (mâm cúng, kiêng kỵ). Giữ cùng tên gọi và thứ tự để người dùng không thấy khác biệt.

## 2. URL, thẻ meta, cấu trúc trang

**URL** (chữ thường, không dấu, gạch ngang, có `/` cuối, không bao giờ đổi khi đã publish):

```
/                                 Trang chủ
/van-khan/                        Tổng hợp bài văn khấn (theo danh mục)
/van-khan/<bai-khan>/             Bài khấn chính (VD: /van-khan/mung-1/)
/van-khan/<bai-khan>/mam-cung/    Bài phụ: mâm cúng
/van-khan/<bai-khan>/kieng-ky/    Bài phụ: kiêng kỵ
/hoi-dap/                         Tổng hợp hỏi đáp
/hoi-dap/<cau-hoi>/               Bài hỏi đáp (VD: /hoi-dap/thu-tu-khan/)
/lich-am/  /gio-hoang-dao/  /ngay-le/  /gioi-thieu/
```

- Nếu bắt buộc phải đổi URL: thêm **redirect 301** ở hosting, không để link cũ thành 404.
- Mùng 1 và Rằm: **1 trang mạnh chứa cả 2 bài** (Thần linh – Thổ địa / có Gia tiên) dạng tab. Có thể link thẳng tới từng bài bằng `#than-linh-tho-dia` và `#gia-tien`. Cách này tránh tách thành nhiều trang mỏng cạnh tranh nhau cùng từ khóa.

**Meta** (build tự kiểm tra):
- `<title>`: ≤ 70 ký tự kể cả hậu tố "| Văn Khấn"; từ khóa chính đặt ở đầu.
- `meta description`: ≤ 160 ký tự, viết riêng cho từng trang, nêu rõ trang có gì.
- Mỗi trang có canonical tuyệt đối, Open Graph, Twitter card.
- JSON-LD:
  - Trang chủ: `WebSite` + `Organization`.
  - Bài khấn và bài phụ: `Article` (có ngày xuất bản và ngày cập nhật).
  - Trang tổng hợp: `ItemList`.
  - Mọi trang con: `BreadcrumbList`.
- Không dùng schema `FAQPage`: từ 2023 Google chỉ hiện rich result FAQ cho trang chính phủ và y tế. Nội dung FAQ vẫn hiển thị trên trang để bắt từ khóa đuôi dài.

**Cấu trúc trang bài khấn:**
1. Breadcrumb
2. H1 + đoạn giới thiệu ngắn + ngày cập nhật
3. Thông tin nhanh: thời điểm, giờ cúng, lần cúng tới
4. Ý nghĩa của ngày lễ và việc thắp hương (H2), kèm ảnh minh họa có ghi nguồn
5. Thông tin nhanh → lưu ý phong tục vùng miền (trường `regional`) → tab phiên bản → **bài khấn** (H2) → nguồn tham khảo
6. "Bài viết liên quan": danh sách gọn (tiêu đề ngắn `short`), gồm bài phụ và bài hỏi đáp
7. Bảng ngày cúng sắp tới (tính lúc build)
8. Câu hỏi thường gặp
9. Bài văn khấn liên quan

Mỗi trang chỉ có 1 thẻ H1.

## 3. Nội dung không mỏng, không nhàm

- Bài khấn giữ **gọn**. Lễ vật và kiêng kỵ tách thành **bài phụ riêng**, chỉ hiện dạng thẻ gợi ý bên dưới, để không làm bài khấn dài dòng.
- Mỗi bài phụ phải có nội dung thật, riêng biệt: tối thiểu khoảng 250 từ, chia H2 rõ ràng, có danh sách. **Không tạo trang chỉ để có thêm URL**: trang mỏng làm hại cả website mới.
- Bảng "Lịch mùng 1 / ngày Rằm 12 tháng tới", "23 tháng Chạp các năm tới là ngày nào" là nội dung riêng mà trang báo thường không có. Nó trả lời đúng câu người dùng hay tìm.
- Trang báo thường đăng lại bài trước mỗi dịp lễ. Ta làm cách khác: **giữ một URL cố định**, cập nhật nội dung và trường `updated`, rồi build lại. URL cũ tích lũy uy tín qua từng năm.
- **Build lại định kỳ** (khuyến nghị: hằng tháng, và trước mỗi dịp lớn) để bảng ngày, "lần tới" và trang ngày lễ luôn đúng. Có thể đặt lịch trên CI/hosting.

## 4. Gợi ý liên quan (internal link)

Mỗi trang đều dẫn tới trang khác theo ngữ cảnh:
- Bài khấn → bài phụ của chính nó ("Chuẩn bị lễ cúng") → bài khấn liên quan (trường `related`, sau đó là bài cùng danh mục).
- Bài phụ → khung kêu gọi quay về bài khấn → bài phụ cùng chủ đề → bài khấn liên quan.
- Trang chủ: bài phụ được **xếp theo dịp sắp tới** (tính lúc build), ngày lễ sắp tới có nút "Bài khấn".
- Footer liên kết tới các bài khấn trụ cột.

Khi thêm bài mới: điền `related` (2–4 bài) và đặt `parent` / `alsoFor` cho bài phụ. Build sẽ báo lỗi nếu link hỏng.

## 5. Việc cần làm khi đưa website lên mạng

- [ ] Hosting tĩnh (Cloudflare Pages / Netlify / Vercel): thư mục xuất bản `dist/`, lệnh build `npm run build`.
- [ ] Chọn 1 tên miền chính (khuyến nghị `https://vankhan.org`, không www). Redirect 301 www → non-www và http → https.
- [ ] Bật nén Brotli/gzip; cache dài hạn cho `/assets/*` (file đã có `?v=hash`).
- [ ] Google Search Console: xác minh tên miền, gửi `sitemap.xml`, theo dõi báo cáo Lập chỉ mục và Core Web Vitals.
- [ ] Bing Webmaster Tools (nhập từ Search Console).
- [ ] Chạy Lighthouse trên mobile cho trang chủ và 1 trang bài khấn (mục tiêu ≥ 90 mọi hạng mục).
- [ ] Analytics nhẹ (GA4 hoặc Plausible). Tải sau tương tác để không ảnh hưởng tốc độ.

## 6. Nên bổ sung tiếp (theo thứ tự ưu tiên)

1. **Ảnh thật** do mình tự chụp: mâm cúng, cách bày lễ (WebP, có `alt` mô tả). Có ảnh giúp lên Google Hình ảnh và Discover; ảnh lấy từ trang khác thì không có tác dụng.
2. ~~Ảnh OG riêng cho từng bài~~: đã có, mỗi bài có ảnh đều dùng `/images/<tên>-og.jpg` (1200×630); trang không có ảnh mới dùng `og-default.png`.
3. Thêm bài khấn có lượng tìm kiếm lớn: Rằm tháng Giêng (riêng), Tết Trung Thu, Thanh Minh tảo mộ, khai trương, động thổ, cúng đầy tháng, cúng 49 ngày / 100 ngày, đi chùa, đền phủ.
4. Trang **người biên soạn** (tên, kinh nghiệm, nguồn sách tham khảo cụ thể) để tăng độ tin cậy (E-E-A-T).
5. Cân nhắc trang tĩnh theo ngày cho lịch âm (`/lich-am/2027/01/08/`). Đây là mảng cạnh tranh cao, chỉ nên làm khi phần văn khấn đã có thứ hạng.

## 7. Hỏi đáp (content/guides.json)

- Mỗi bài trả lời **một câu hỏi người dùng hay băn khoăn / hay nhầm** (thứ tự khấn, đồ nào đốt lúc nào, tháng nhuận…). Có phần `answer` (trả lời nhanh 2–3 câu, dễ lên đoạn trích nổi bật) và `blocks` chi tiết.
- Trường `for`: danh sách bài khấn liên quan. Bài hỏi đáp tự xuất hiện trong "Bài viết liên quan" của các bài khấn đó.
- Trong nội dung có thể chèn liên kết nội bộ dạng `[chữ](/duong-dan/)`. Build báo lỗi nếu đường dẫn không tồn tại.

## 8. Ảnh minh họa

- Ảnh Wikimedia Commons: ghi tác giả, giấy phép dưới ảnh.
- Ưu tiên ảnh thật (Wikimedia Commons, giấy phép CC0 / CC BY / CC BY-SA, hoặc ảnh tự chụp). Ảnh được cắt 4:3, xuất WebP 480/800 và ảnh chia sẻ 1200×630; bài phụ và hỏi đáp dùng trường image.base để đặt tên file.
