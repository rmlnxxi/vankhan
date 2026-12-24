# Vận hành vankhan.org (không cần Claude)

Website chạy hoàn toàn độc lập:

| Phần | Ở đâu | Ghi chú |
|---|---|---|
| Mã nguồn + nội dung | GitHub: https://github.com/rmlnxxi/vankhan (nhánh `main`) | Nội dung bài nằm trong thư mục `content/` |
| Hosting | Cloudflare Workers (worker tên `vankhan`) | Tên miền vankhan.org và www.vankhan.org |
| Tự build + deploy | GitHub Actions, file `.github/workflows/deploy.yml` | Chạy mỗi đêm 0h10, và mỗi khi có thay đổi trên `main` |
| Thống kê | Google Analytics (G-M2EGN5QSH8), Google Search Console | |
| Link mua | Shopee Affiliate, danh sách trong `content/shop.json` | |

Hết hạn Claude thì website **vẫn chạy**, và việc tự build lại mỗi đêm **vẫn chạy**.

---

## 1. Việc KHÔNG ĐƯỢC QUÊN

- **Gia hạn tên miền vankhan.org** (đăng ký 23/12/2026, hết hạn khoảng 23/12/2027).
  Cloudflare → Domain Registration → vankhan.org: bật **Auto-renew**, kiểm tra thẻ thanh toán còn hạn.
- **API token Cloudflare** dùng cho tự deploy: nếu lúc tạo có đặt hạn dùng, nhớ tạo token mới trước khi hết hạn (xem mục 5).

## 2. Tự đăng lại website bằng một nút bấm

1. Vào https://github.com/rmlnxxi/vankhan → tab **Actions**.
2. Bên trái chọn **Build & deploy**.
3. Bấm **Run workflow** → **Run workflow** (nhánh `main`).
4. Đợi khoảng 1–2 phút, dấu ✅ xanh là xong.

## 3. Sửa hoặc thêm nội dung ngay trên GitHub (không cần cài gì)

1. Vào repo → thư mục `content/` → mở file cần sửa:
   - `prayers.json`: bài văn khấn (lời khấn, lễ vật, giờ cúng, danh sách "Cần chuẩn bị" ở trường `prep`, link mua ở trường `buy`).
   - `articles.json`: bài phụ (mâm cúng, kiêng kỵ).
   - `guides.json`: bài hỏi đáp.
   - `events.json`: ngày lễ; `lead` = số ngày báo trước ở khung "Sắp đến" trên trang chủ; `seoLead` = số ngày làm mới bài khấn trước dịp (`monthly` cho mùng 1, Rằm; `other` cho các dịp khác). Trong khoảng đó bài tự đổi tiêu đề trên Google có ngày cụ thể (mẫu ở trường `seasonTitle` trong `prayers.json`) và hiện khung "Sắp đến" ở đầu bài; hết dịp tự trả về như cũ.
   - `shop.json`: link mua Shopee (`url`). Trong nội dung, ghi `{mua:mã-món}` ở cuối dòng để hiện link mua ngay dưới dòng đó.
2. Bấm biểu tượng **bút chì** (Edit) → sửa → **Commit changes…** → **Commit changes**.
3. Website tự cập nhật sau khoảng 1–2 phút.

Lưu ý khi sửa file `.json`:
- Giữ nguyên dấu ngoặc kép `"`, dấu phẩy `,` giữa các mục, dấu `[ ]` và `{ }`.
- Muốn dùng dấu ngoặc kép trong câu thì dùng “ ” (ngoặc kép cong) thay cho `"`.
- Liên kết trong bài: `[chữ hiển thị](/duong-dan/)`, chỉ dùng đường dẫn nội bộ đã có.
- Nếu sửa sai, bước Build báo lỗi ❌ và GitHub gửi email. **Website giữ nguyên bản cũ, không bị sập.** Mở lại file, sửa đúng rồi commit lại.

## 4. Khi GitHub tự tắt lịch chạy hằng đêm

Repo để công khai: nếu **60 ngày** không có thay đổi nào, GitHub tự tắt lịch chạy hằng đêm và gửi email báo.
Cách bật lại: tab **Actions** → **Build & deploy** → bấm **Enable workflow**.
(Chỉ cần có một commit bất kỳ là bộ đếm 60 ngày tính lại từ đầu.)

## 5. Tạo lại API token Cloudflare (khi token hết hạn hoặc bị lộ)

1. Cloudflare → biểu tượng người dùng → **My Profile** → **API Tokens** → **Create Token**.
2. Chọn mẫu **Edit Cloudflare Workers** → **Use template**.
   - Account Resources: chọn tài khoản của bạn. Zone Resources: **All zones from an account** → tài khoản của bạn.
   - TTL (hạn dùng): để trống (không hết hạn) hoặc đặt hạn và ghi lịch nhắc.
3. **Continue to summary** → **Create Token** → sao chép token (chỉ hiện một lần).
4. GitHub → repo → **Settings** → **Secrets and variables** → **Actions** → `CLOUDFLARE_API_TOKEN` → **Update** → dán token mới.
5. Token cũ: quay lại Cloudflare → API Tokens → **Roll** hoặc **Delete**.

Không dán token vào code, không gửi qua chat/email.

## 6. Deploy từ máy tính (nếu cần)

Máy cần Node.js 18+ và đăng nhập Cloudflare một lần (`npx wrangler@4 login`). Trong thư mục dự án:

```
npm run build      # build vào thư mục dist/
npm run dev        # xem thử tại http://localhost:8080
npm run deploy     # build và đưa lên Cloudflare
```

## 7. Khi website có sự cố

- Xem tab **Actions** trên GitHub: lần chạy gần nhất có ❌ thì bấm vào để xem bước nào lỗi.
- Quay về bản cũ nhanh: Cloudflare → Workers & Pages → `vankhan` → **Deployments** → chọn bản trước → **Rollback**.
- Lỗi build do nội dung: sửa lại file `.json` vừa đổi (xem mục 3).

## App điện thoại

- App tự lấy bài mới từ https://vankhan.org/app/ sau mỗi lần web build, nên sửa `content/*.json` như bình thường là đủ, không cần làm gì thêm cho app.
- Kiểm tra: mở https://vankhan.org/app/version.json, ngày `builtAt` phải là lần build gần nhất.
- Ra bản app mới (đổi giao diện, tính năng): xem `app/README.md` và `docs/app-store.md`.

