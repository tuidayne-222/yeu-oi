# Yêu ơi – Ghi chú bàn giao cho người sửa code

File này để lần sau mở chat mới vẫn sửa tiếp được ngay, không phải dò lại từ đầu.
Cập nhật lần cuối: 17/12/2026, v28 (Tủ đồ thêm 58 món vẽ sẵn và mục Áo; rắn và rồng dùng hình sạch không kèm mũ, khăn).

**Bắt đầu chat mới:** nói "Sửa app Yêu ơi (repo `tuidayne-222/yeu-oi`), đọc DEV.md trước", rồi mô tả bug.

| | |
|---|---|
| App | https://tuidayne-222.github.io/yeu-oi/ (GitHub Pages, nhánh `main`, thư mục gốc) |
| Repo | `tuidayne-222/yeu-oi` (public) |
| Supabase | project `nfpojvotwwhgfnhonfxv` (URL trong `config.js`); Đại Ka tự đăng nhập supabase.com bằng GitHub |
| App khác cùng tên miền | `dai-gia` (app Đại Gia), dùng chung kho cache trình duyệt, xem mục 5 |

## 1. Cấu trúc

| File | Vai trò |
|---|---|
| `index.html` | Toàn bộ giao diện + CSS. Có sprite SVG ẩn (`<svg width="0" height="0">`) chứa `hrt` (trái tim), các avatar vẽ tay (`capy cat bunny bear dog chick`) và biểu tượng tâm trạng `md-*` |
| `app.js` | Logic lõi, gói trong IIFE. Trang: `dem-ngay ky-niem loi-nhan vong-quay ca-nhan` + trang của module (đổi bằng `#hash`, `#game:<id>` có tham số). Cuối file đưa ngữ cảnh ra `window.YO` (getter `sb couple me prof other…` + hàm tiện ích) |
| `fx-home.js` | Trang chủ mới (`#homeTop`): thẻ "đang nhớ bạn", ô Nhớ quá, ô khoảnh khắc/ngày đặc biệt/nhờ mua/điều muốn làm, chuông hoạt động, cảnh "cùng nhớ nhau" (2 người chạm Nhớ quá trong 60 giây), trang `khoanh-khac`. Bảng `activity`, `moments` |
| `fx-lists.js` | Trang `nho-mua` (nhờ mua đồ) và `muon-lam` (100 điều muốn làm cùng nhau). Bảng `errands`, `wishes` |
| `fx-closet.js` | Trang `tu-do`: xu + đồ đeo lên nhân vật và ảnh đại diện (`YO.wearHtml`, `YO.earn`). Ảnh đồ ở `icons/do/<id>.webp`, mặt nạ dáng thú ở `icons/m-<pet>.png`, 14 món SVG cũ vẫn giữ. Bảng `closet` |
| `fx-games.js` | Trang `cung-nhau` + `game:<id>`. Lần lượt (`TURN`, lưu qua `game_save`): Caro 13×13, Nối chấm 4×4, Bắn tàu 6×6, Đoán chữ, Thả 4 (7×6), Cờ lật (8×8, hết nước thì tự bỏ lượt), Bốc que (bốc 1–3, ai bốc que cuối thua). Cùng lúc (`RACE`, nộp qua `game_mine`, `settle()` ai ít giây hơn thắng): Sudoku 6×6, Tìm số 1–25, Cao bồi, Lật hình 4×4. Oẳn tù tì (`rps`): mỗi người ghi mảng nước ra vào `state.r.<slot>` qua `game_mine`, không hiện nước của người kia khi mình chưa ra, ai thắng 3 lượt trước thắng (`rpsSettle`, tối đa 30 lượt). Tiến độ trò cùng lúc lưu ở localStorage `yeu-oi-race-<id>` để rời ra vào lại vẫn chơi tiếp, đồng hồ không về 0. Thêm trò mới: thêm vào `G`, `TURN`/`RACE`, `ICON`, `initState`, view + click, và **danh sách `games_kind_check` trong setup.sql** |
| `config.js` | URL + anon key Supabase (khoá công khai, được phép để trong repo) |
| `sw.js` | Service worker: cache offline, nhận thông báo đẩy |
| `widget-loader.js` | Đoạn code Đại Ka dán **1 lần** vào Scriptable. `__CFG__` được app thay bằng cấu hình thật |
| `widget-core.js` | Phần vẽ widget, loader tải mới mỗi lần chạy, nên sửa ở đây là widget tự đổi |
| `supabase/setup.sql` | Bảng, RLS, hàm, realtime, storage. **Chạy lại nhiều lần vẫn an toàn** |
| `supabase/functions/notify/index.ts` | Edge Function gửi thông báo đẩy |
| `icons/` | Icon app, avatar PNG cho widget, rồng/rắn |
| `vendor/supabase.js` | supabase-js 2.45.4 (UMD) |
| `tests/` | Script test, xem mục 9 |

## 2. Supabase

**Bảng:** `couples`, `members` (tên, ngày sinh, giới tính, avatar theo `slot` p1/p2), `member_secrets` (mã khôi phục, không có policy), `moods`, `memories`, `notes`, `wheel`, `special_days`, `push_subs`, `app_secrets`, `member_devices`, `device_links`.
Thêm 16/12/2026: `activity` (nhật ký nhớ/tâm trạng/khoảnh khắc/nhờ mua/điều muốn làm/lời mời, để hiện chuông và gửi thông báo), `moments`, `errands`, `wishes`, `games` (+ `ver` khoá lạc quan), `game_msgs`, `closet` (xu + đồ đang đeo, `wear._g` ghi các lần đã thưởng xu).

**Phân quyền (RLS):**
- Đăng nhập ẩn danh (`signInAnonymously`, `storageKey: 'yeu-oi-auth'`).
- Hàm phụ `security definer`: `is_member(cid)`, `my_slot(cid)`, `my_membership()`.
- Mỗi người chỉ sửa hồ sơ và tâm trạng của mình (`slot = my_slot(couple_id)`). Người lạ không đọc được gì.
- Ghép cặp: `create_couple`, `join_couple`, `rejoin_couple` (mã cặp 6 ký tự + mã khôi phục `my_recovery()`).
- Project này **tắt tự cấp quyền cho bảng mới**, nên `setup.sql` có `grant` rõ ràng cho `authenticated` và `service_role`. Thêm bảng mới thì nhớ thêm grant, thiếu là Edge Function hoặc app báo lỗi quyền.
- `gen_random_bytes` (pgcrypto) không dùng được, nên tạo chuỗi ngẫu nhiên bằng `gen_random_uuid()`.

**Realtime:** các bảng nằm trong publication `supabase_realtime`. App subscribe không filter, RLS tự lọc, có thay đổi thì tải lại bảng đó.

**Storage:** bucket public `photos`, đường dẫn `<couple_id>/<uuid>.jpg`, có policy insert/select/delete (thiếu select thì `remove()` âm thầm không xoá). Ảnh được thu nhỏ trước khi tải: ảnh thường 1600px, avatar 600px.

**Thông báo đẩy:** Edge Function `notify`.
- `{action:'key'}` trả public key VAPID.
- `{note_id}` (lời nhắn) hoặc `{activity_id}` (hoạt động; `seen` thì không gửi) → gửi cho người kia, tiêu đề và trang mở theo loại. Hàm kiểm tra người gửi là thành viên, hoặc là thiết bị đã liên kết đúng slot.
- Khoá VAPID do function **tự tạo lần đầu và cất trong bảng `app_secrets`** (không policy, đã revoke anon/authenticated). Không bao giờ dán khoá bí mật vào dashboard.
- Gặp lỗi 404/410 thì tự xoá đăng ký hỏng.

**Chạy SQL không gõ tay** (trình duyệt tích hợp, SQL Editor):
```js
const sql = await (await fetch('https://raw.githubusercontent.com/tuidayne-222/yeu-oi/<commit>/supabase/setup.sql')).text();
monaco.editor.getEditors().at(-1).getModel().setValue(sql);
```
Sau đó bấm Run. Nếu hiện hộp "Potential issue" thì bấm Run query.

**Sửa Edge Function:** `setValue` không đủ, phải dùng `executeEdits` để trang nhận thay đổi, rồi bấm **Deploy updates** và xác nhận hộp thoại.

## 3. Thiết bị liên kết (bấm widget mở đúng hồ sơ)

iPhone mở link từ widget bằng **Safari**. Bộ nhớ Safari tách khỏi app đã cài, nên trước đây Safari tạo hồ sơ mới.

Cách xử lý hiện tại:
- Mỗi thành viên có link token (`my_link_token()`), được nhúng vào CFG của widget.
- Widget mở `APP_URL?link=TOKEN`. App gọi `link_device(p_token)` để thiết bị Safari dùng chung slot với chủ.
- Thiết bị liên kết nằm trong `member_devices`, xác thực chung với RLS qua `my_slot` / `my_membership`.

→ **Không chia sẻ công khai code widget** (có token) hay mã cặp.

## 4. Widget iPhone (Scriptable)

- Dữ liệu sống lấy qua RPC `widget_info(p_code)` (grant cho anon): ngày yêu, ảnh nền, tên, avatar, tâm trạng, ngày đặc biệt. Mất mạng thì dùng `CFG.fallback` và ảnh đã lưu.
- Ba cỡ: nhỏ 158×158, vừa 338×158, lớn 338×354. Khi có ngày đặc biệt sắp tới, cỡ vừa hiện thanh nhắc, tiêu đề dài rút gọn còn 12 ký tự (`reminderChip`).
- Trái tim đếm ngày vẽ bằng `DrawContext` (`heartBadge`). Widget **không chạy được hiệu ứng động**, đây là giới hạn của iOS.
- Rắn/rồng trên widget (khi chưa có ảnh đại diện riêng): 8 khung cắt từ 2 video Gemini, nằm ở `icons/w/snake-0..7.jpg`, `dragon-0..7.jpg` (300×300). Mỗi 15 phút đổi 1 khung (`frameNo`), widget hẹn làm mới sau 15 phút (iOS tự quyết lúc làm mới thật). Tải khung lỗi thì dùng lại `icons/snake.png` / `dragon.png`.
- Bố cục: người kia bên trái, mình bên phải. Tâm trạng chưa đặt thì không hiện.
- Sửa `widget-core.js` rồi push là xong. Đại Ka mở Scriptable chạy "Yêu ơi" 1 lần để thấy ngay. Chỉ sửa `widget-loader.js` hoặc cấu trúc CFG mới phải dán lại code.

**Màn chào khi mở app** (`#intro` đầu `index.html`): 2 clip `icons/v/snake.mp4`, `icons/v/dragon.mp4` (360×360, không tiếng, lặp), hiện khoảng 3,2 giây, chạm để bỏ qua. Test tự động bỏ qua màn chào; muốn thử thì mở `index.html?intro=1`. Cùng 2 clip này chạy trong ô tròn rắn/rồng ở trang Đếm ngày (`renderHero`, khi người đó chưa đặt ảnh đại diện); vẽ lại thì giữ nguyên video đang chạy. Clip dài 8,8 giây, đã trộn mờ 1,2 giây cuối vào đầu để nối vòng không giật (làm lại bằng lệnh ffmpeg `trim` + `xfade` + `concat`). Service worker không cache file `.mp4` (iOS cần tải video theo từng đoạn); mất mạng thì hiện ảnh `icons/v/*.jpg` (khung đầu của clip).

**Nộp kết quả game cùng lúc** (`raceDone` trong `fx-games.js`): lệnh `game_mine` có hạn chờ 15 giây (iPhone mở lại app từ nền đôi khi làm lệnh gửi treo mãi). Quá hạn hoặc lỗi thì hiện dòng đỏ trên bảng kèm nút **Nộp lại**, quay lại app cũng tự nộp lại. Thời gian xong (`tDone`) được lưu trên máy nên nộp lại không tính thêm giờ. Sudoku đã điền đủ mà chưa nộp thì bấm "Chơi tiếp" là nộp luôn. Test: `python3 tests/sudoku_test.py`.

## 5. Service worker và cập nhật

- Tên cache **luôn có tiền tố**: `CACHE = 'yeu-oi-vN'`, ảnh/font ở `MEDIA = 'yeu-oi-media'`.
- Khi `activate` **chỉ xoá cache `yeu-oi-*` cũ**. Tuyệt đối không viết `k !== CACHE`, vì như vậy sẽ xoá luôn cache của Đại Gia (bug cũ, đã sửa ở cả 2 app).
- Mỗi lần sửa: **tăng `vN` trong `sw.js`**. Thêm file ảnh mới thì thêm vào `SHELL`.
- File cùng tên miền lấy mạng trước (`cache:'no-cache'`), mất mạng mới dùng cache. Đăng ký SW có `updateViaCache:'none'` và tự tải lại khi có bản mới, nên Đại Ka mở app 1–2 lần là nhận bản mới.
- Chỉ đăng ký SW trên `https:` (test localhost thì `tests/sw_isolation.py` tự sửa điều kiện trên bản sao).

## 6. Avatar mặc định

- Nam = **rắn đội mũ**, nữ = **rồng con**, lấy từ hình Đại Ka gửi ngày 07/12/2026 (ảnh gốc đã xoá theo yêu cầu).
- `icons/snake.png`, `icons/dragon.png`: bản **có nền, cắt tròn**, dùng cho avatar chính, nút hồ sơ, danh sách chọn avatar, widget.
- `icons/snake-cut.png`, `icons/dragon-cut.png`: bản **tách nền**, dùng cho ô tâm trạng, lời nhắn, góc avatar khi đã có ảnh riêng, hình trang trí (hộp chọn ngày, trang ghép cặp, trang trống).
- Trong `app.js`: `RASTER = ['snake','dragon']`, `art(k, cls, round)`. `round=true` dùng bản có nền, còn lại dùng bản tách nền.
- Các avatar khác (capy, mèo…) là SVG trong sprite. Sửa SVG xong chạy `tests/tools/render_presets.py` để xuất PNG cho widget.
- Ô tâm trạng: hình nằm trên, tên và tâm trạng nằm dưới, để chữ không bị cắt.
- Số ngày trong trái tim: `.big div{margin-top:1%}`, tâm cụm chữ ≈ 0.49 chiều cao tim. Đo bằng `tests/hero_center.py` trước khi chỉnh. Đại Ka đã 3 lần báo lệch lên/xuống, nên đừng chỉnh bằng mắt.

## 7. iPhone – lưu ý

- Cài app: Safari → Chia sẻ → Thêm vào MH chính. App đã cài có bộ nhớ riêng, phải ghép cặp ngay trong app.
- Thông báo đẩy cần iOS 16.4+ và phải mở app từ icon.
- File `YeuOi.mobileconfig` từng bị iPhone báo "Hồ sơ không hợp lệ". Đã rút gọn nhưng **chưa xác nhận trên máy thật**, cách chắc nhất vẫn là Thêm vào MH chính.
- Mở link trong Facebook/Messenger là trình duyệt riêng của FB, có thể lỗi icon hoặc lưu trữ. Hướng dẫn mở bằng Safari.

## 8. Quy ước khi sửa

- Không gõ khoá bí mật (service_role, VAPID private, mật khẩu) vào form hay dashboard. Không commit dữ liệu thật (tên người, mã cặp, token, id cặp) vào repo, kể cả trong test.
- Commit kèm dòng attribution. Push bằng `git -c push.negotiate=true push`.
- Báo kết quả cho Đại Ka bằng bảng PASS/FAIL, ghi rõ phần chưa thử được (ví dụ chưa thử trên iPhone thật).

## 9. Test

Cài 1 lần: `bash tests/setup.sh` (thêm `--tools` nếu cần tách nền ảnh). Ảnh kết quả nằm ở `tests/out/` (không commit).

| Lệnh | Kiểm tra |
|---|---|
| `python3 tests/smoke.py` | 15 trang (cả trang mới và 5 ván game) × 3 cỡ iPhone (375/390/430): lỗi JS, ảnh hỏng, tràn ngang, ô tâm trạng dùng hình tách nền. Chụp ảnh từng trang |
| `python3 tests/hero_center.py` | Vị trí số ngày trong trái tim (PASS 0.44–0.54). Thử CSS trước: `python3 tests/hero_center.py ".big div{margin-top:3%!important}"` |
| `node tests/widget_smoke.mjs` | Loader + core widget chạy đủ 3 cỡ, in chữ và ảnh widget dùng |
| `python3 tests/widget_preview.py` | Ảnh xem trước widget 3 cỡ → `tests/out/widget.png` (gần giống iPhone, không phải ảnh thật) |
| `python3 tests/sw_isolation.py` | Cập nhật Yêu ơi không xoá cache app khác cùng tên miền, mất mạng vẫn mở được |
| `python3 tests/tools/cutout.py ANH.png --box … --name …` | Tách nền nhân vật hoạt hình (model isnet-anime, tự tải ~170MB). Ảnh vào nên còn khoảng nền quanh nhân vật |
| `python3 tests/tools/render_presets.py` | Xuất avatar SVG ra PNG cho widget |

Mọi test dùng **Supabase giả** (`tests/mock-supabase.js`) và **font thật** (Baloo 2, Be Vietnam Pro qua npm `@fontsource`). Không đụng dữ liệu thật.

**Test với Supabase thật** (khi sửa SQL, RLS, Edge Function), làm bằng tay:
1. Tạo 2 client ẩn danh bằng `vendor/supabase.js` trong Node hoặc trình duyệt, mỗi client có storage riêng trong bộ nhớ.
2. Thử: tạo cặp, ghép cặp, xem chéo, sửa dữ liệu người kia (phải bị chặn), người lạ (phải bị chặn), ảnh, realtime, `notify`.
3. **Xoá dữ liệu test bằng SQL Editor** (xoá các `couples` test, dữ liệu con xoá theo), rồi kiểm tra chỉ còn cặp thật của Đại Ka.

## 9b. Module mới (fx-*.js) – cách cắm vào app

- Mỗi file nạp **trước** `app.js`, tự chèn `<section class="page">` + `<style>` của mình, rồi `YO.mods.push({pages, parent, tables, load, render, route, reset, acted, tile})`.
- `app.js` gọi `load` khi vào cặp, `tables[tên]` khi realtime báo bảng đó đổi, `render` khi vẽ lại, `route(page,arg)` khi đổi trang, `acted(kind,row)` sau `logAct`, `tile()` để thêm ô vào trang chủ (`[thứ tự, html]`).
- `YO` dùng getter (`Object.defineProperties`) để luôn đọc giá trị mới nhất. Đừng đổi lại thành `Object.assign`: getter sẽ bị chụp thành `null` lúc khởi động.
- Ván game: lượt đi gọi RPC `game_save(p_id,p_ver,…)`; sai `ver` → lỗi `conflict` (người kia vừa đi), app tải lại ván. Trò cùng lúc: mỗi người ghi kết quả của mình bằng `game_mine`, ai xong sau thì chốt thắng thua.
- **Khi Supabase chưa chạy `setup.sql` mới:** `checkFx()` thử đọc bảng `activity`; lỗi "không có bảng" (PGRST205/42P01) → `fxReady = false`, `body.fxoff`: ẩn ô trang chủ mới và chuông, các trang mới hiện "Sắp có rồi nè", `logAct` không ghi, không gọi `load`/`route` của module. Tính năng cũ chạy như trước. Bảng của module nghe realtime ở **kênh riêng** `yeu-x-<couple>` (tạo khi `fxReady`), để kênh chính không lỗi theo. Chạy SQL xong, lần mở app/quay lại app kế tiếp tự bật lại. Thử bằng bản giả lập: `?nofx=1` trong `tests/mock-supabase.js`.
- Giới hạn đã biết: trò Bắn tàu và Đoán chữ lưu tàu/từ trong `state`, người chơi rành kỹ thuật đọc được qua API. Trò cùng lúc tin thời gian máy gửi lên. App cặp đôi nên chấp nhận.
- Xem thử nhanh không cần Supabase: `tests/mock-supabase.js` có sẵn dữ liệu giả cho mọi bảng mới (ván g1–g11, khoảnh khắc, nhờ mua, 12 điều muốn làm, tủ đồ).
- **Tủ đồ (`fx-closet.js`):** 5 mục `hat` (Mũ), `eyes` (Kính & cài tóc), `neck` (Cổ), `body` (Áo), `hand` (Tay); `wear` lưu theo mục nên mỗi mục 1 món (cột `wear` là jsonb, thêm mục không cần sửa SQL). Mỗi món có `ax, ay` (% điểm gắn trên chính ảnh món), `m` (hệ số cỡ) và `at` nếu dùng chỗ gắn của mục khác (bờm, vương miện, bịt tai nằm ở mục `eyes` nhưng `at:'hat'`). `ANCHOR[pet][mục] = [x, y, cỡ, góc]` tính theo % khung vuông. Vẽ theo thứ tự áo → cổ → kính → mũ → tay. Áo được cắt theo dáng thú bằng CSS mask `icons/m-<pet>.png` (alpha của hình thú, co vào vài px), nên thú tròn mặc vẫn gọn. Ảnh đại diện ở trang chủ không vẽ kính và áo. Ảnh món cắt từ tờ thiết kế (nền trong, viền trắng), thêm món mới: thêm ảnh vào `icons/do/`, thêm dòng vào `ITEMS`, rồi xem `preview/closet.html` trên 8 thú trước khi đưa lên.
- **Ràng buộc `games_kind_check`:** setup.sql xoá mọi check cũ có chữ `kind` trên bảng `games` rồi tạo lại với danh sách đầy đủ. Chưa chạy lại thì tạo ván loại mới bị lỗi 23514, app báo "Trò này chưa được bật trên máy chủ".

## 10. Lỗi đã gặp → cách sửa

| Hiện tượng | Nguyên nhân / cách sửa |
|---|---|
| Edge Function báo lỗi quyền đọc bảng | Thiếu `grant … to service_role` (project tắt auto-grant) |
| `gen_random_bytes` không tồn tại | pgcrypto không nằm trong search_path, dùng `gen_random_uuid()` |
| Deploy Edge Function không ăn | Dùng `executeEdits` thay `setValue` + bấm xác nhận |
| Mũi tên xem ảnh nằm sai chỗ | Class `.nav` trùng thanh tab dưới, đổi thành `.lbnav` |
| Code JS hỏng khi tạo bằng shell | Heredoc không có dấu nháy làm `$(...)` bị thay. Dùng `<<'EOF'` |
| Cập nhật Đại Gia làm Yêu ơi mất offline | SW xoá mọi cache khác tên. Chỉ xoá cache có tiền tố của mình (mục 5) |
| Bấm widget mở hồ sơ mới | Safari có bộ nhớ riêng, giải bằng link token (mục 3) |
| Điện thoại không nhận bản mới | `no-cache` + `updateViaCache:'none'` + tự reload + tăng `vN` |
| Thanh nhắc trên widget bị cắt bên phải | Giới hạn bề rộng + rút gọn tiêu đề 12 ký tự |
| Số ngày lệch lên/xuống trong tim | Đo bằng `tests/hero_center.py` với font thật, không chỉnh bằng mắt |
| Ô tâm trạng xấu, chữ bị cắt | Dùng hình tách nền + xếp hình trên, chữ dưới |
| Trang chủ mới trống, lỗi `reading 'id'` trong fx-home | `Object.assign(YO,{get …})` chụp getter thành giá trị lúc đầu. Dùng `Object.defineProperties` |
| Ván game kẹt "đang lưu…" / danh sách ván không đổi sau khi đi | Vẽ lại bàn sau khi lưu xong; ván đang mở phải là cùng object trong danh sách `games` |

## 11. Ý tưởng chưa làm (Đại Ka chưa yêu cầu)

- Thông báo đẩy vào đúng ngày đặc biệt.
- Widget cỡ vừa luôn hiện ngày đặc biệt gần nhất.
- Nhận biết đang mở trong Facebook/Messenger và nhắc mở bằng Safari.
- Thêm màu khác cho avatar rồng/rắn.
