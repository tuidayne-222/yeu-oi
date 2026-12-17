# Yêu ơi – app đếm ngày yêu cho 2 người

App (PWA) cài lên màn hình chính điện thoại, đồng bộ trực tiếp giữa 2 máy qua Supabase.

Tính năng: đếm ngày yêu, tâm trạng mỗi ngày, nhắc ngày đặc biệt (14/2, 8/3, 20/10, sinh nhật…), kỷ niệm kèm tối đa 5 ảnh, lời nhắn, vòng quay random, hồ sơ cá nhân (ảnh đại diện, ngày sinh; mặc định rắn cho nam và rồng cho nữ), ảnh nền cho khu đếm ngày.

Thêm từ 16/12/2026:
- **Nhớ quá**: chạm một cái là người kia nhận thông báo "đang nhớ bạn"; cả hai cùng chạm trong 1 phút thì hiện cảnh "cùng nhớ nhau".
- **Tâm trạng** 17 loại, chọn trên thẻ màu lớn và gửi cho người kia.
- **Khoảnh khắc**: chụp hoặc chọn ảnh, gửi kèm vài chữ, trả lời bằng ảnh, thả tim.
- **Nhờ mua**: nhờ người kia mua đồ (ảnh, ghi chú, loại, cần gấp), đánh dấu đã mua.
- **100 điều muốn làm cùng nhau**: danh sách chung, vòng tiến độ, mốc 10/20/…/100.
- **Cùng nhau**: 12 trò chơi hai người (Caro, Nối chấm, Bắn tàu, Đoán chữ, Thả 4, Cờ lật, Bốc que, Sudoku, Tìm số, Cao bồi, Lật hình, Oẳn tù tì), tỉ số, chat trong ván. Trò "cùng lúc" rời ra vẫn chơi tiếp được.
- **Tủ đồ**: kiếm xu khi chơi và dùng app, đổi phụ kiện đeo cho nhân vật. Chia 5 mục (Mũ, Kính & cài tóc, Cổ, Áo, Tay) với 72 món, có đồ theo mùa và ngày lễ (Tết, Trung thu, Halloween, Noel, sinh nhật). Mỗi mục mặc được 1 món.
- **Chuông hoạt động** và thông báo đẩy cho từng việc trên.

## 1. Tạo Supabase (khoảng 5 phút, miễn phí)

1. Vào https://supabase.com → **Start your project** → đăng nhập bằng GitHub → **New project** (đặt tên `yeu-oi`, chọn region **Singapore**, đặt mật khẩu DB tuỳ ý).
2. **SQL Editor** → **New query** → dán toàn bộ file `supabase/setup.sql` → **Run**. Kết quả phải báo `Success`. Mỗi lần có thêm trò mới thì chạy lại file này (bản 16/12/2026 tối thêm 5 trò, chưa chạy lại thì tạo ván mới sẽ báo "Trò này chưa được bật trên máy chủ").
3. **Authentication → Sign In / Providers** → bật **Allow anonymous sign-ins** → **Save**.
4. **Project Settings → API** (hoặc *Data API*) → copy **Project URL** và khoá **anon public**.
5. Mở `config.js`, dán 2 giá trị đó vào `url` và `anonKey`.

> Khoá `anon public` được phép để công khai trong code: dữ liệu đã được khoá bằng RLS, chỉ 2 người trong cặp đôi mới đọc và ghi được. Tuyệt đối **không** dùng khoá `service_role`.

## 2. Đưa lên GitHub Pages

1. Tạo repo **public** tên `yeu-oi`.
2. Upload toàn bộ file trong thư mục này, giữ nguyên các thư mục `icons/`, `vendor/`, `supabase/`.
3. **Settings → Pages** → Source: **Deploy from a branch** → Branch `main`, thư mục `/ (root)` → **Save**.
4. Khoảng 1 phút sau, app chạy ở `https://<tên-github>.github.io/yeu-oi/`.

## 3. Cài lên điện thoại

**iPhone – cài bằng file:** mở https://tuidayne-222.github.io/yeu-oi/YeuOi.mobileconfig bằng **Safari** → **Cho phép** → vào **Cài đặt → Đã tải về hồ sơ** → **Cài đặt**. Icon Yêu ơi xuất hiện trên màn hình chính, mở toàn màn hình. Gỡ: Cài đặt → Cài đặt chung → VPN & Quản lý thiết bị → Yêu ơi → Xoá hồ sơ.

**Hoặc thêm thủ công:**

- **iPhone**: mở link bằng **Safari** → nút Chia sẻ → **Thêm vào MH chính**.
- **Android**: mở bằng **Chrome** → ⋮ → **Cài đặt ứng dụng** / **Thêm vào màn hình chính**.

Mở app **từ icon trên màn hình chính** rồi mới kết nối, vì trên iPhone app đã cài có bộ nhớ riêng, tách khỏi Safari:

1. Người thứ nhất: **Tạo cặp đôi mới** → nhận mã 6 ký tự.
2. Người thứ hai: **Nhập mã của người ấy** → xong, hai máy đã đồng bộ.

## Đổi máy hoặc xoá app

Vào hồ sơ (ảnh đại diện góc trên bên phải) → **Xem mã khôi phục của tôi** và lưu lại.
Trên máy mới: **Khôi phục trên máy mới** → nhập mã cặp đôi và mã khôi phục.

## Cập nhật app

Sửa file rồi push lên repo. Khi sửa nhiều, tăng số trong `sw.js` (`yeu-oi-v1` → `yeu-oi-v2`) để điện thoại tải bản mới.

## Cấu trúc

| File | Vai trò |
|---|---|
| `index.html` | Giao diện |
| `app.js` | Logic, đồng bộ Supabase |
| `config.js` | URL và anon key Supabase |
| `sw.js`, `manifest.webmanifest`, `icons/` | PWA: cài lên máy, mở nhanh, offline |
| `vendor/supabase.js` | Thư viện supabase-js 2.45.4 |
| `fx-home.js`, `fx-lists.js`, `fx-closet.js`, `fx-games.js` | Các tính năng thêm ngày 16/12/2026 (trang chủ mới, khoảnh khắc, nhờ mua, 100 điều, tủ đồ, trò chơi) |
| `supabase/setup.sql` | Tạo bảng, phân quyền RLS, realtime, storage ảnh |

## Widget iPhone (Scriptable)

Trong app: ảnh đại diện góc trên → **Widget màn hình iPhone** → **Sao chép code widget** → dán vào Scriptable **một lần**.
Code dán vào chỉ là loader nhỏ; giao diện nằm ở `widget-core.js` và được tải lại mỗi giờ, nên sửa file này là widget trên điện thoại tự cập nhật.
Để widget tự đổi ảnh nền và ảnh đại diện, hàm `widget_info` trong `supabase/setup.sql` phải trả về `bg` và `avatar` (chạy lại phần cuối file SQL một lần).

## Dành cho người sửa code

Đọc [`DEV.md`](DEV.md): cấu trúc, Supabase, widget, service worker, cách chạy test trong `tests/`, các lỗi đã gặp.
