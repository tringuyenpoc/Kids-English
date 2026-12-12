# Checklist bảo mật & quyền riêng tư (Giai đoạn 7 – 12/12/2026)

Ký hiệu: ✅ đạt · ⚠️ chấp nhận rủi ro / cần theo dõi · ⬜ việc của quản trị (Tri)

## 1. Bí mật & cấu hình

- ✅ Không có secret key / service_role key trong code hay lịch sử Git (đã quét toàn bộ lịch sử commit).
- ✅ `.env.local` bị `.gitignore` chặn; GitHub chỉ giữ 2 giá trị công khai (URL + publishable key) trong Secrets.
- ✅ Publishable key là loại công khai — an toàn khi nằm trong app trên trình duyệt; quyền thật do RLS quyết định.
- ⬜ Không chia sẻ mật khẩu quản trị; không để máy quản trị đăng nhập sẵn trong tay các bé.

## 2. Phân quyền (kiểm tra ở tầng dữ liệu)

- ✅ Bật RLS trên mọi bảng (9 bảng + `claim_attempts`).
- ✅ Bé chỉ đọc dữ liệu của mình; không ghi trực tiếp vào bảng nào — mọi thao tác ghi qua hàm server có kiểm tra.
- ✅ Quản trị = có trong bảng `admins` **và** không phải phiên ẩn danh.
- ✅ Hàm server `security definer` đều cố định `search_path`; quyền gọi chỉ cấp cho người đã đăng nhập; hàm nội bộ không gọi trực tiếp được.
- ✅ Người chưa đăng nhập không thấy dữ liệu bé nào, không gọi được hàm nào (đã kiểm thử).
- ⚠️ Supabase phải để bật "Allow new users to sign up" vì đăng nhập ẩn danh của bé cần nó. Người lạ có publishable key có thể tạo tài khoản, nhưng chỉ đọc được mốc quà / danh sách quà / cài đặt / danh sách chặng — không có dữ liệu cá nhân.

## 3. Kiểm tra dữ liệu đầu vào

- ✅ Server kiểm tra: số câu đúng với chặng, mỗi câu 0–3 sao, thời gian hợp lệ, chặng trước đã chơi, quà không vượt giá trị hộp, chữ tự viết ≤ 100 ký tự, trần ngân sách khi trao quà.
- ✅ Ràng buộc database: biệt danh 1–30 ký tự, mỗi mốc chỉ mở 1 lần, số sao mốc không trùng.
- ✅ Chống XSS: React tự thoát ký tự; không dùng `innerHTML` / `dangerouslySetInnerHTML` / `eval`.
- ✅ SQL Injection: không ghép chuỗi SQL ở app; mọi truy vấn qua thư viện Supabase / hàm có tham số.
- ⚠️ Sao do máy bé tính → bé rành công nghệ có thể gửi sao giả (tối đa 3 sao/câu). Chấp nhận vì dùng trong gia đình; lịch sử `attempts` giúp phát hiện bất thường.

## 4. Đăng nhập & phiên

- ✅ Mã kích hoạt: 8 ký tự ngẫu nhiên (~1.000 tỷ tổ hợp), lưu dạng băm SHA-256, dùng 1 lần, hết hạn 7 ngày.
- ✅ Chặn dò mã: sai quá 10 lần/giờ/máy → khóa tạm (migration 0005).
- ✅ Supabase giới hạn tạo phiên ẩn danh 30 lần/giờ/IP (mặc định của Supabase).
- ✅ Máy đang đăng nhập quản trị không thể bị biến thành máy bé (tránh mất phiên quản trị).
- ✅ Kích hoạt máy mới cho 1 bé → máy cũ tự mất quyền.

## 5. Trình duyệt

- ✅ Content-Security-Policy (bản chính thức): chỉ chạy script của app; chỉ kết nối tới `*.supabase.co` và Google Fonts.
- ✅ HTTPS do GitHub Pages cung cấp.
- ⚠️ GitHub Pages không cho đặt HTTP header tùy ý (vd chống nhúng iframe) — CSP dùng thẻ meta.

## 6. Thư viện bên ngoài

- ✅ `npm audit --omit=dev`: 0 lỗ hổng trong phần chạy trên máy bé.
- ⚠️ 4 lỗ hổng mức trung bình trong công cụ build PWA (chỉ chạy lúc build trên máy chủ GitHub). Theo dõi bản cập nhật.

## 7. Quyền riêng tư (dữ liệu trẻ em)

- ✅ Tối thiểu hóa: chỉ lưu biệt danh, màu avatar, nhánh học, sao, lịch sử chơi, phiếu quà. Không tên thật, ảnh, ngày sinh, số điện thoại, vị trí.
- ✅ Không quảng cáo, không theo dõi hành vi, không chia sẻ cho bên thứ ba, không công khai.
- ✅ Xóa dữ liệu theo yêu cầu: nút ✕ ở tab Các bé (xóa luôn sao, lịch sử, phiếu quà).
- ✅ Ghi chú quyền riêng tư hiển thị trong trang Cài đặt.
- ⚠️ Dữ liệu lưu ở Supabase vùng Mumbai (Ấn Độ) — tức là lưu ngoài Việt Nam.
- ⬜ Xin đồng ý (bằng lời/tin nhắn là đủ cho phạm vi gia đình, nên giữ lại tin nhắn) của **bố mẹ các cháu** không phải con mình và của các bé từ 7 tuổi — xem mục 8.

## 8. Quy định pháp luật Việt Nam (tra cứu 12/12/2026 — không phải tư vấn pháp lý)

- Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15, hiệu lực 01/01/2026; Nghị định 356/2025/NĐ-CP hướng dẫn thi hành (hiệu lực 01/01/2026); Nghị định 330 quy định xử phạt.
- Điều 24 Luật: với trẻ em, người đại diện theo pháp luật thay mặt thực hiện quyền của chủ thể dữ liệu; việc xử lý nhằm **công bố, tiết lộ** thông tin đời sống riêng tư của trẻ từ đủ 7 tuổi phải có đồng ý của trẻ **và** người đại diện; phải dừng xử lý khi rút lại đồng ý.
- App này **không công bố** dữ liệu của bé, chỉ dùng nội bộ gia đình. Chưa tìm được văn bản xác nhận chắc chắn có ngoại lệ cho mục đích cá nhân/gia đình, nên an toàn nhất là: xin đồng ý của bố mẹ các cháu, giữ dữ liệu tối thiểu, xóa khi được yêu cầu.
- Chưa rà soát quy định về chuyển dữ liệu ra nước ngoài (máy chủ Mumbai). Nếu muốn chắc chắn, hỏi luật sư hoặc chuyển project Supabase sang vùng gần hơn khi tạo lại.

## 9. Rủi ro còn lại

| Rủi ro                                   | Mức        | Cách xử lý                                                                    |
| ---------------------------------------- | ---------- | ----------------------------------------------------------------------------- |
| Bé gửi sao giả                           | Thấp       | Chấp nhận; xem lịch sử khi nghi ngờ                                           |
| Supabase free tạm dừng do lâu không dùng | Trung bình | GitHub Action ping 2 lần/tuần; email cảnh báo trước ~1 tuần                   |
| Mất dữ liệu (free không backup)          | Trung bình | Xuất dữ liệu hằng tháng; script khôi phục đã kiểm thử                         |
| Lộ mật khẩu quản trị                     | Trung bình | Mật khẩu mạnh, không dùng lại ở nơi khác; nghi lộ thì đổi ngay trong Supabase |
| Dữ liệu lưu ngoài Việt Nam               | Chưa rõ    | Xem mục 8                                                                     |
