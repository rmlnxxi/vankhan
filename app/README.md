# App Văn Khấn (iOS + Android)

App điện thoại của vankhan.org, viết bằng Expo (React Native). Một bộ code chạy cả iPhone lẫn Android.

## Nội dung lấy từ đâu

App **không có nội dung riêng**. Mọi bài khấn, bài phụ, hỏi đáp, ngày lễ, link Shopee đều lấy từ `../content/*.json`, là đúng các file của web. Ảnh lấy từ `../static/images`, lịch âm lấy từ `../src/lib/lunar-calendar.js`.

Script `scripts/sync-content.js` chép những thứ đó vào `src/data/` và `assets/content-images/`. Hai thư mục này không đưa lên git. Script tự chạy khi `npm install` hoặc `npm start`.

**Cập nhật bài qua mạng:** mỗi lần web build (hằng đêm hoặc khi push), web xuất `https://vankhan.org/app/version.json` và `content.json` (code chung ở `src/build/app-data.js`). App kiểm tra tối đa 6 tiếng một lần; có bản mới thì tải về, dùng từ lần mở app sau. Sửa bài không cần ra bản app mới. Bài mới có ảnh chưa đóng gói trong app thì app lấy ảnh từ web.

Đổi cấu trúc dữ liệu kiểu app cũ không đọc được (đổi tên trường, đổi kiểu): tăng `FORMAT` trong `src/build/app-data.js` **và** `app/src/lib/content.js`, rồi ra bản app mới. App cũ sẽ bỏ qua dữ liệu format mới và giữ bản đang có.

## Chạy thử trên điện thoại (không cần Mac)

1. Cài app **Expo Go** trên điện thoại (App Store / Google Play).
2. Trên máy tính, trong thư mục `app/`:
   ```
   npm install
   npm start
   ```
3. Màn hình hiện mã QR. Android: mở Expo Go, quét mã. iPhone: mở Camera, quét mã (iPhone cần đăng nhập cùng một tài khoản Expo miễn phí ở cả Expo Go và máy tính: `npx expo login`).
   Điện thoại và máy tính phải chung một mạng Wi-Fi.

Chỉ xem trên trình duyệt: `npm run web`. Riêng nhắc lịch không chạy trên trình duyệt.

## Tính năng

- **Văn khấn**: tìm kiếm có dấu hoặc không dấu, khung “Sắp đến” (giống trang chủ web), hôm nay âm lịch, danh sách theo nhóm, hỏi đáp.
- **Bài khấn**: ý nghĩa, ảnh có ghi nguồn, thời điểm, giờ cúng, lễ vật, đồ lễ tham khảo, chọn bài khấn, chỉnh cỡ chữ A−/A+, bài liên quan, câu hỏi thường gặp.
- **Lịch âm**: lịch tháng (hoàng đạo màu xanh, hôm nay khoanh đỏ, ngày chọn viền nâu), giờ hoàng đạo, hướng xuất hành, ngày lễ sắp tới.
- **Nhắc lịch** (thông báo trên máy, không cần mạng):
  - mùng 1 và Rằm: nhắc tối hôm trước;
  - dịp lớn: nhắc trước 3–7 ngày và tối hôm trước;
  - ngày giỗ âm lịch do người dùng tự thêm.
- **Đã lưu**: bấm trái tim để lưu bài.

App không có tài khoản và không có máy chủ. Mọi thứ lưu ngay trên điện thoại.

## Đưa lên App Store / Google Play

Hồ sơ store (tên, mô tả, từ khóa, khai báo quyền riêng tư, các bước build) ở `docs/app-store.md`, ảnh ở `docs/store/`.

Dùng Expo Build (EAS) để đóng gói trên máy chủ của Expo, không cần máy Mac:
`npx eas-cli@latest build`, sau đó `npx eas-cli@latest submit`. Trước bước này cần:
- tài khoản Apple Developer (99 USD/năm);
- tài khoản Google Play Console (25 USD một lần; tài khoản cá nhân phải cho 12 người thử trong 14 ngày).

Mã định danh app đã đặt sẵn: `org.vankhan.app` (trong `app.json`).
