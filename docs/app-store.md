# Hồ sơ đưa app lên App Store và Google Play

Soạn sẵn để dán vào App Store Connect (Apple) và Play Console (Google). Ảnh nằm ở `docs/store/`.
Số trong ngoặc là giới hạn ký tự của store; nội dung bên dưới đã đếm, đều nằm trong giới hạn.

## Thông tin chung (dùng cho cả hai)

| Mục | Nội dung |
|---|---|
| Tên app (30) | Văn Khấn - Lịch Âm, Nhắc Giỗ |
| Tên dưới icon trên máy | Văn Khấn |
| Mã định danh | `org.vankhan.app` (iOS bundle ID và Android package) |
| Danh mục | Phong cách sống (Lifestyle) |
| Độ tuổi | 4+ (Apple), Mọi người / Everyone (Google) |
| Giá | Miễn phí, không mua trong app |
| Ngôn ngữ | Tiếng Việt |
| Trang chủ (marketing URL) | https://vankhan.org/ |
| Hỗ trợ (support URL) | https://vankhan.org/lien-he/ |
| Chính sách bảo mật | https://vankhan.org/chinh-sach-bao-mat/#app |
| Email liên hệ | lienhe@vankhan.org |

## Apple (App Store Connect)

**Phụ đề / Subtitle (30):** Bài khấn, lịch âm, nhắc cúng

**Từ khóa / Keywords (100):** `van khan,mùng 1,rằm,ông táo,thần tài,tết,cúng,hoàng đạo,lịch vạn niên,nhập trạch,ngày giỗ,khấn`
(Không lặp lại chữ đã có trong tên app vì Apple tự tính tên vào tìm kiếm.)

**Văn bản quảng bá / Promotional text (170):**
Đủ bài khấn mùng 1, Rằm, Tết, ông Công ông Táo, Thần Tài, ngày giỗ… Nhắc trước ngày cúng kèm những thứ cần chuẩn bị. Dùng được cả khi không có mạng.

**Mô tả / Description:** dùng chung đoạn "Mô tả đầy đủ" bên dưới.

**Quyền riêng tư (App Privacy):** chọn **Data Not Collected** (Không thu thập dữ liệu). App không có tài khoản, không có công cụ thống kê hay quảng cáo; bài đã lưu, ngày giỗ chỉ nằm trên máy.

**Mã hóa (Export compliance):** đã khai trong app (`ITSAppUsesNonExemptEncryption = false`), Apple sẽ không hỏi lại.

**Ghi chú cho người duyệt (App Review notes):**
> Văn Khấn is a Vietnamese traditional prayer (văn khấn) reference app with a lunar calendar and local reminders for lunar-calendar worship days (1st and 15th of each lunar month, Lunar New Year, family death anniversaries). No login is required. All content is bundled and works offline; newer articles are downloaded from our website vankhan.org. Reminders are local notifications scheduled on the device. Some preparation lists contain affiliate links to Shopee product search pages (clearly labelled, disclosed in-app); they open in Safari/the Shopee app. No in-app purchases.

**Ảnh màn hình:** `docs/store/apple-6.9/` (1320×2868, iPhone 6.9"). Apple tự dùng bộ này cho các cỡ iPhone nhỏ hơn. App chỉ chạy trên iPhone (đã tắt iPad) nên không cần ảnh iPad.

## Google Play (Play Console)

**Mô tả ngắn / Short description (80):** Văn khấn mùng 1, Rằm, Tết, ngày giỗ; lịch âm, giờ hoàng đạo, nhắc lịch cúng.

**Mô tả đầy đủ / Full description:** đoạn bên dưới.

**An toàn dữ liệu (Data safety):**
- App có thu thập hoặc chia sẻ dữ liệu người dùng không? **Không.**
- Dữ liệu được mã hóa khi truyền? **Có** (app chỉ kết nối https://vankhan.org).
- Người dùng có thể yêu cầu xóa dữ liệu? Không áp dụng: app không lưu dữ liệu nào trên máy chủ; gỡ app là xóa hết.

**Quảng cáo (Ads):** **Không chứa quảng cáo.** Link Shopee là link liên kết trong nội dung, không phải mạng quảng cáo. Nếu sau này gắn AdMob thì phải đổi thành "Có".

**Phân loại nội dung (Content rating, bảng hỏi IARC):** chọn loại "Tham khảo, tin tức hoặc giáo dục" (Reference, News, or Educational), trả lời **Không** cho mọi câu về bạo lực, tình dục, ngôn từ, cờ bạc, chất kích thích; không có tương tác giữa người dùng, không chia sẻ vị trí, có link mua hàng ngoài app (Shopee) → khai "có".

**Đối tượng (Target audience):** 18 tuổi trở lên (không nhắm đến trẻ em, tránh phải theo quy định Families).

**Ảnh:**
- Icon 512×512: `docs/store/google/icon-512.png`
- Ảnh bìa (feature graphic) 1024×500: `docs/store/google/feature-graphic-1024x500.png`
- Ảnh màn hình điện thoại 1080×1920: `docs/store/google/1-…5-….png`

**Thử nghiệm kín bắt buộc (tài khoản cá nhân mới):** tạo "Closed testing", mời **ít nhất 12 người** (gmail dùng Android), họ phải giữ app đã cài **14 ngày liên tục** rồi mới xin được phát hành chính thức. Nên nhờ mọi người mở app vài lần trong 14 ngày, Google có xem mức độ dùng thử.

## Mô tả đầy đủ (dùng cho cả hai store, dưới 4000 ký tự)

Văn Khấn tập hợp các bài văn khấn cổ truyền Việt Nam theo từng dịp, trình bày rõ ràng, chữ to dễ đọc, kèm lịch âm và nhắc lịch cúng để bạn không quên ngày quan trọng.

BÀI VĂN KHẤN ĐẦY ĐỦ
• Mùng 1 và ngày Rằm hằng tháng: khấn Thần linh, Thổ địa và Gia tiên.
• Lễ Tết: ông Công ông Táo, Tất niên, Giao thừa, mùng 1 Tết, hóa vàng, Rằm tháng Giêng, Tết Đoan Ngọ, Trung thu, Tết Dương lịch.
• Thần Tài, khai trương; Rằm tháng Bảy, cúng chúng sinh.
• Ngày giỗ, cúng 49 ngày, 100 ngày, tảo mộ Thanh minh.
• Nhà cửa: nhập trạch, động thổ. Con cái: đầy tháng, thôi nôi. Đi lễ chùa.
Mỗi bài có ý nghĩa của dịp lễ, thời điểm và giờ cúng, lễ vật cần chuẩn bị, lưu ý theo vùng miền. Chỉnh cỡ chữ to nhỏ tùy ý khi đọc khấn.

NHẮC TRƯỚC NGÀY CÚNG
• Nhắc tối hôm trước ngày mùng 1 và ngày Rằm.
• Dịp lớn (ông Táo, Tết, Thần Tài, Rằm tháng Bảy…) nhắc trước vài ngày để kịp sắm sửa.
• Thêm ngày giỗ ông bà, cha mẹ theo âm lịch: app tự tính ngày dương mỗi năm và nhắc trước.

LỊCH ÂM, NGÀY GIỜ HOÀNG ĐẠO
• Lịch tháng âm dương, đánh dấu ngày hoàng đạo, ngày lễ.
• Giờ hoàng đạo, giờ hắc đạo, hướng xuất hành, tuổi xung khắc từng ngày.
• Danh sách ngày lễ sắp tới.

CẦN CHUẨN BỊ GÌ
Khung "Sắp đến" cho biết dịp lễ gần nhất và danh sách những thứ cần chuẩn bị. Mục Hỏi đáp giải đáp những điều hay băn khoăn: bao sái bàn thờ, thờ cúng ở chung cư, đốt vàng mã, chuyển nhà, đồ nào đốt ngày 23, đồ nào để đến hóa vàng…

TIỆN LỢI
• Dùng được khi không có mạng. Bài mới tự cập nhật khi có mạng.
• Tìm bài khấn gõ có dấu hay không dấu đều được.
• Lưu bài hay dùng để mở nhanh.
• Không cần tài khoản, không thu thập dữ liệu cá nhân.

Phong tục mỗi vùng miền, mỗi gia đình có khác biệt; nội dung mang tính tham khảo, điều quan trọng nhất vẫn là lòng thành kính.

Một số món đồ lễ có link "Tham khảo… trên Shopee" để xem mẫu và giá. Đây là link liên kết: Văn Khấn có thể nhận hoa hồng nhỏ khi bạn mua, giá của bạn không đổi.

Góp ý, báo lỗi: lienhe@vankhan.org

## Thứ tự làm khi có tài khoản

1. Trong thư mục `app/`: `npx eas-cli@latest init` (gắn app vào tài khoản Expo đã đăng nhập).
2. Bản cài thử Android (file .apk gửi người thân): `npx eas-cli@latest build -p android --profile preview`.
3. Bản lên store: `npx eas-cli@latest build -p android --profile production` (ra file .aab), `npx eas-cli@latest build -p ios --profile production`.
   Lần đầu build iOS, EAS hỏi đăng nhập Apple ID và tự tạo chứng chỉ, không cần máy Mac.
4. Gửi lên store: `npx eas-cli@latest submit -p ios` (lên TestFlight / App Store Connect); Android tải file .aab lên Play Console lần đầu bằng tay.
5. Mỗi lần ra bản mới: tăng `version` trong `app/app.json` (VD 1.0.1), số build EAS tự tăng.
   Chỉ sửa bài thì không cần ra bản mới: app tự tải từ https://vankhan.org/app/ (web build hằng đêm).
