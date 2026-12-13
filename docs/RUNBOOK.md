# Sổ tay vận hành – App học tiếng Anh (bản v1.0.0)

Dành cho người quản trị (bố). Không cần biết lập trình cho các việc thường ngày.

## 0. Thông tin hệ thống

| Thành phần | Ở đâu |
|---|---|
| App (bé dùng) | https://tringuyenpoc.github.io/Kids-English/ |
| Trang quản trị | https://tringuyenpoc.github.io/Kids-English/#/quan-tri |
| Mã nguồn | https://github.com/tringuyenpoc/Kids-English |
| Database | Supabase project `mzprcrhkatgdnyscdxqj` (vùng Mumbai, gói Free) |
| Bản phát hành v1.0.0 | commit `70236d1` (12/12/2026) |
| Tự động | Đẩy code lên `main` → tự kiểm tra + đăng (≈1 phút). Thứ Hai & thứ Năm 08:17 → gọi Supabase để không bị tạm dừng |

## 1. Việc định kỳ

| Khi nào | Việc | Cách làm |
|---|---|---|
| Mỗi tuần | Xem Hộp thư, trao quà | Quản trị → Hộp thư → "Đã trao" |
| Mỗi tháng | **Sao lưu** | Quản trị → Cài đặt → "Xuất dữ liệu" → cất file vào OneDrive/Google Drive |
| Mỗi tháng | Xem tác vụ tự động còn chạy | GitHub → repo → tab **Actions**: các dòng gần nhất có dấu ✓ xanh |
| Khi Supabase gửi email cảnh báo tạm dừng | Mở lại dự án | Vào supabase.com → dự án → bấm Restore/Resume |
| 3 tháng/lần | Cập nhật thư viện | Nhờ Claude: "cập nhật thư viện Kids-English, chạy đủ kiểm thử rồi đăng" |

## 2. Việc thường gặp

**Thêm bé / máy mới của bé:** Quản trị → Các bé → "+ Thêm bé" → "Mã QR" → quét bằng camera máy bé.

**Bé đổi máy, lỡ xóa app, máy báo "chưa kích hoạt":** Các bé → "Mã QR" cho bé đó → quét lại. Sao và quà còn nguyên; máy cũ tự mất quyền.

**Bé nhập sai mã quá nhiều lần:** chờ 1 tiếng, hoặc tạo mã mới (vẫn phải chờ hết khóa trên máy đó).

**Đổi mốc quà / thêm quà / đổi trần tuần / đổi số giây:** Quản trị → Mốc quà hoặc Cài đặt → Lưu. Có hiệu lực ngay.

**Xóa dữ liệu một bé (theo yêu cầu):** Các bé → nút ✕ → gõ XOA. Không khôi phục được trừ khi có file sao lưu.

**Thêm bài học:** Nhờ Claude soạn file mới trong `content/` → đẩy lên GitHub → GitHub tự kiểm thử, **tự khai báo chặng lên Supabase**, rồi mới đăng app. Không cần chạy SQL bằng tay (đã cài secret `STAGE_SYNC_DB_URL`).

## 3. Xử lý sự cố

| Hiện tượng | Nguyên nhân thường gặp | Cách xử lý |
|---|---|---|
| Mọi máy báo "Không kết nối được máy chủ" | Supabase bị tạm dừng / mất mạng | Vào supabase.com xem dự án có "Paused" không → Restore |
| Bé chơi xong báo "chặng chưa được khai báo trên máy chủ" | Bước tự khai báo chặng bị lỗi (vd đổi mật khẩu stage_sync) | GitHub → Actions → xem lần chạy đỏ; sửa secret `STAGE_SYNC_DB_URL`. Kết quả của bé được giữ trên máy và tự lưu bù |
| Sau khi cập nhật app bị lỗi | Bản mới có lỗi | Làm **mục 4 (quay lui)** |
| Đăng nhập quản trị báo sai | Sai mật khẩu | Supabase → Authentication → Users → đặt lại mật khẩu |
| Máy bé hiện bản cũ | Bộ nhớ đệm của app | Đóng hẳn app rồi mở lại (app tự cập nhật lần mở sau) |

## 4. Quay lui (rollback) khi bản mới bị lỗi

Database không thay đổi khi chỉ đổi giao diện, nên quay lui app là an toàn:

1. GitHub → repo → tab **Actions** → workflow **Deploy to GitHub Pages**.
2. Chọn lần chạy **thành công gần nhất trước khi lỗi** → **Re-run all jobs**. Khoảng 1 phút sau app trở lại bản đó.
3. Báo Claude để sửa lỗi trên bản mới rồi đăng lại.

Nếu lỗi liên quan database (sau khi chạy một file migration mới): **không tự xóa bảng**. Xuất dữ liệu ngay (nếu được), rồi nhờ Claude viết migration sửa.

## 5. Khôi phục dữ liệu từ file sao lưu

1. Nhờ Claude chạy: `node scripts/restore-from-backup.mjs <file-sao-luu.json> > restore.sql` (hoặc gửi file cho Claude).
2. Supabase → SQL Editor → dán nội dung `restore.sql` → Run (chạy lại nhiều lần cũng an toàn).
3. Các máy bé **kích hoạt lại** bằng mã QR mới.
4. Nếu là dự án Supabase mới: chạy đủ file `supabase/migrations/` theo số thứ tự trước, rồi tạo lại tài khoản quản trị (README mục 1).

Quy trình này đã được kiểm thử tự động (`npm run test:backup`).

## 6. Quy tắc an toàn

- Không gửi Secret key / service_role key / mật khẩu database cho ai (kể cả AI).
- Không đăng nhập quản trị trên máy của bé.
- Trước mọi thay đổi database: xuất dữ liệu trước.
- Mọi thay đổi code: đẩy lên `main` sẽ tự chạy kiểm thử; nếu kiểm thử đỏ thì app **không** bị cập nhật.
