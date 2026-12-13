# Học tiếng Anh – app gia đình

Web app (PWA) học tiếng Anh cho 8 bé trong nhà: nhánh **Bé** (6–13 tuổi) và nhánh **Teen** (14+).
Mỗi câu được 0–3 sao, tích sao để mở hộp quà; bố duyệt và trao quà trong trang Quản trị.

Tài liệu thiết kế: PRD và ARCHITECTURE nằm trong Claude Project "Brain-Personel" (`kids-english-app/`).

## Cấu trúc thư mục

```
content/            Bài học (JSON). Thêm/sửa bài ở đây.
  be/               Chặng nhánh Bé
  teen/             Chủ đề nhánh Teen
src/
  lib/              Phần dùng chung: tính sao, kết nối Supabase, nạp bài học
  features/kid/     Các màn của bé
  features/admin/   Các màn quản trị
  components/       Thành phần giao diện dùng chung
  styles/tokens.css Màu, font, bo góc (lấy từ mockup)
supabase/
  migrations/       Thay đổi database, chạy theo số thứ tự. KHÔNG sửa file đã chạy.
  seed.sql          Giá trị ban đầu (mốc quà, danh sách quà, trần ngân sách)
  tests/            Kiểm thử database trên Postgres cục bộ
scripts/
  sync-stages.mjs   Tạo câu SQL cập nhật danh sách chặng từ content/
.github/workflows/  Tự đăng lên GitHub Pages + giữ Supabase không bị tạm dừng
```

## Cài đặt lần đầu

### 1. Supabase (làm 1 lần, trong Dashboard)

1. **SQL Editor** → lần lượt dán và chạy mọi file trong `supabase/migrations/` theo số thứ tự (0001, 0002, …), rồi `supabase/seed.sql`.
2. Chạy `npm run sync-stages > supabase/stages.sql`, dán nội dung file đó vào SQL Editor và chạy.
3. **Authentication → Sign In / Providers**: bật **Allow anonymous sign-ins** (để máy bé kích hoạt bằng QR).
4. **Authentication → Users → Add user**: tạo tài khoản email + mật khẩu cho bố. Chép **User UID** rồi chạy trong SQL Editor:
   ```sql
   insert into public.admins (user_id) values ('<User UID>');
   ```
5. **Project Settings → API Keys**: chép **Project URL** và **Publishable key**.

> Tên menu trong Supabase Dashboard có thể thay đổi theo thời gian; nếu không thấy đúng tên, tìm mục tương tự.

### 1b. Tự động khai báo chặng mới (làm 1 lần)

Để mỗi lần thêm bài, GitHub tự khai báo chặng lên Supabase (không phải chạy SQL bằng tay):

1. SQL Editor: chạy `supabase/migrations/0006_stage_sync_role.sql`.
2. SQL Editor: tạo mật khẩu ngẫu nhiên: `select encode(extensions.gen_random_bytes(24), 'hex');` → chép kết quả.
3. SQL Editor: `alter role stage_sync with login password '<mật khẩu vừa chép>' valid until 'infinity';`
4. Dashboard → nút **Connect** → **Session pooler** → chép phần **host** (dạng `aws-…-ap-south-1.pooler.supabase.com`).
5. GitHub repo → Settings → Secrets and variables → Actions → New secret tên `STAGE_SYNC_DB_URL`, giá trị:
   `postgresql://stage_sync.mzprcrhkatgdnyscdxqj:<mật khẩu>@<host>:5432/postgres?sslmode=require`

Tài khoản `stage_sync` chỉ sửa được bảng `stages`, không đọc được dữ liệu các bé.

### 2. Chạy trên máy tính

```bash
npm install
cp .env.example .env.local   # rồi điền Publishable key thật
npm run dev                  # mở địa chỉ hiện ra trong terminal
```

### 3. Đăng lên GitHub Pages

1. Repo trên GitHub → **Settings → Secrets and variables → Actions** → thêm 2 secret:
   `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`.
2. **Settings → Pages** → Source: **GitHub Actions**.
3. Đẩy code lên nhánh `main` → tab **Actions** sẽ tự build và đăng.

## Lệnh thường dùng

| Lệnh                  | Việc làm                                                          |
| --------------------- | ----------------------------------------------------------------- |
| `npm run dev`         | Chạy thử trên máy                                                 |
| `npm run build`       | Build bản chính thức vào `dist/`                                  |
| `npm run check`       | Kiểm tra lỗi kiểu TypeScript                                      |
| `npm run lint`        | Kiểm tra code                                                     |
| `npm run format`      | Tự định dạng code                                                 |
| `npm test`            | Chạy kiểm thử phần tính sao                                       |
| `npm run test:db`     | Kiểm thử database trên Postgres cục bộ (cần Postgres)             |
| `npm run sync-stages` | In SQL cập nhật danh sách chặng (đồng thời kiểm tra lỗi nội dung) |

## Thêm bài học mới

1. Sao chép một file trong `content/be/` (hoặc `content/teen/`), đổi `id`, `order`, `title` và câu hỏi.
2. Chạy `npm run sync-stages` và `npm test` — nếu có lỗi (đáp án không nằm trong lựa chọn, thiếu hình…) lệnh sẽ báo.
3. Đẩy code lên GitHub. Nếu đã cài mục 1b, chặng mới tự được khai báo lên Supabase trước khi app được đăng; nếu chưa, chạy SQL in ra trong Supabase SQL Editor.

## Hình minh họa

- Hình con vật, đồ ăn, gia đình, cơ thể: **Twemoji** (https://github.com/jdecked/twemoji), giấy phép **CC-BY 4.0** — được dùng miễn phí nhưng phải ghi nguồn (đã ghi ở cuối bản đồ chặng và trong `public/pictures/NGUON-HINH.txt`).
- Màu sắc và số đếm do app tự vẽ (`src/components/Picture.tsx`).
- Thêm hình mới: tải file SVG Twemoji tương ứng, đặt tên theo từ tiếng Anh vào `public/pictures/`, rồi thêm tên đó vào `FILES` trong `src/components/pictures.ts`. Lệnh `npm test` sẽ báo nếu bài học dùng hình chưa có.

## Sao lưu

Gói Free của Supabase không có sao lưu tự động. Mỗi tháng vào **Quản trị → Cài đặt → Xuất dữ liệu** để tải file JSON về.

## Bảo mật & kiểm thử

- **Sổ tay vận hành (việc định kỳ, sự cố, quay lui, khôi phục): `docs/RUNBOOK.md`.**
- Kiểm tra trước khi dùng chính thức: `supabase/golive/1_kiem_tra.sql` (chỉ đọc) và `2_don_du_lieu_thu.sql` (dọn dữ liệu thử – đọc kỹ).
- Checklist bảo mật, quyền riêng tư và quy định pháp luật: `docs/SECURITY.md`.
- Báo cáo kiểm thử và danh sách thử trên máy thật (UAT): `docs/TEST-REPORT.md`.
- Khôi phục từ file sao lưu: `node scripts/restore-from-backup.mjs <file.json> > restore.sql`, rồi chạy `restore.sql` trong Supabase SQL Editor. Sau khôi phục các máy bé phải kích hoạt lại.

## Quy tắc khi sửa

- Không đưa file `.env` / `.env.local` lên GitHub. Không bao giờ dùng secret key hay service_role key trong app.
- Thay đổi database = thêm file migration mới (`0004_...sql`), không sửa file cũ đã chạy.
- Chạy `npm run lint && npm test && npm run build` trước khi đẩy code.
