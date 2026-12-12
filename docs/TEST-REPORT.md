# Báo cáo kiểm thử (Giai đoạn 8 – 12/12/2026)

## 1. Kiểm thử tự động (đã chạy)

| Loại                                                                | Công cụ                           | Kết quả                             | Chạy lại bằng                   |
| ------------------------------------------------------------------- | --------------------------------- | ----------------------------------- | ------------------------------- |
| Unit – tính sao, mốc quà, mã kích hoạt, kiểm tra dữ liệu nhập       | Vitest                            | ✅ đạt                              | `npm test`                      |
| Nội dung bài học – 11 bài × 10 câu (đáp án, hình, giải thích)       | Vitest                            | ✅ đạt (154 bài kiểm thử tổng cộng) | `npm test`                      |
| Database – quyền (RLS), hàm server, trần tuần, hàng chờ, chặn dò mã | Postgres 16 cục bộ + auth giả lập | ✅ 48/48                            | `npm run test:db`               |
| Sao lưu → khôi phục (2 lần liên tiếp), so số dòng 8 bảng + tổng sao | Postgres cục bộ                   | ✅ khớp hoàn toàn                   | `npm run test:backup`           |
| Kiểm tra kiểu / kiểm tra code                                       | TypeScript, ESLint                | ✅ không lỗi                        | `npm run check`, `npm run lint` |
| Build + đăng                                                        | GitHub Actions                    | ✅ mỗi lần đẩy code                 | tự động                         |

## 2. Kiểm thử đầu-cuối (trình duyệt ảo, Supabase giả lập)

| Luồng                                                                                                    | Kết quả   |
| -------------------------------------------------------------------------------------------------------- | --------- |
| Kích hoạt (mã đúng/sai, máy quản trị bị chặn)                                                            | ✅        |
| Chơi trọn chặng Bé (3 dạng câu) → nộp kết quả đúng định dạng                                             | ✅        |
| Chơi trọn chủ đề Teen (3 dạng câu, có giải thích)                                                        | ✅        |
| Mở hộp → chọn quà → gửi bố → Quà của con                                                                 | ✅        |
| Hộp thư: vừa ngân sách / sang tuần sau / nhờ chọn lại                                                    | ✅        |
| Mốc quà, danh sách quà, cài đặt → lưu đúng dữ liệu                                                       | ✅        |
| Mất mạng: bản đồ hiện ngay từ dữ liệu nhớ trên máy, có dòng báo "Đang không có mạng", vẫn vào chơi được  | ✅        |
| Phát hiện & đã sửa: đổi chặng giữ câu cũ; tab quản trị sai đường dẫn; mất mạng thì không vào được bản đồ | ✅ đã sửa |

## 3. Giao diện, trợ năng, hiệu năng

| Hạng mục                                                                     | Kết quả                                                          |
| ---------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| 8 màn chính ở rộng 320 px (điện thoại nhỏ) và 1280 px (máy tính): tràn ngang | ✅ không tràn                                                    |
| Trợ năng axe-core (WCAG 2 A/AA) trên 8 màn × 2 cỡ                            | ✅ 0 vi phạm                                                     |
| CSP bản chính thức không chặn chức năng app                                  | ✅ (kiểm bằng Supabase giả lập)                                  |
| Dung lượng app: JS ~170 KB nén, tổng lưu offline ~670 KB                     | ⚠️ chấp nhận cho 8 người dùng; có thể tách phần quản trị nếu cần |

## 4. Chưa kiểm được (cần làm trên máy thật – mục 5)

- Supabase thật với các chức năng 4–7, giọng đọc tiếng Anh thật, cài app ra màn hình chính trên iPhone/Android, chạy offline, xuất dữ liệu thật.
- Google Fonts trong môi trường kiểm thử bị chặn mạng nên chưa xem font thật trong ảnh chụp tự động.

## 5. Danh sách thử trên máy thật (UAT)

Đánh dấu ✅ / ❌ và ghi chú lỗi.

**A. Quản trị (máy của bố)**

1. [ ] Đăng nhập `#/quan-tri` bằng email/mật khẩu.
2. [ ] Thêm đủ 8 bé (5 Bé, 3 Teen), mỗi bé một màu avatar.
3. [ ] Tạo mã QR cho từng bé; nút "Chép link" hoạt động.
4. [ ] Sửa 1 mốc quà, thêm 1 món quà, ẩn 1 món → lưu, tải lại trang vẫn còn.
5. [ ] Đổi ngưỡng giây → lưu.
6. [ ] Bấm "Xuất dữ liệu" → có file JSON trong máy.

**B. Máy bé (mỗi bé 1 máy)**

7. [ ] Quét QR bằng camera → "Máy này là của …" → Bắt đầu học.
8. [ ] Thêm app ra màn hình chính (iPhone: Safari; Android: Chrome), mở lại từ icon vẫn vào thẳng bản đồ.
9. [ ] Nghe được giọng đọc tiếng Anh; nút "Nghe lại" chạy.
10. [ ] Chơi hết 1 chặng → màn kết quả → về bản đồ thấy sao tăng, chặng sau mở.
11. [ ] Chơi lại chặng cũ kém hơn → không cộng sao (đúng thiết kế).
12. [ ] Tắt mạng, mở app (đã từng mở khi có mạng) → vẫn xem bản đồ và chơi được; ở màn kết quả bật mạng lại rồi bấm "Lưu lại kết quả". Lưu ý: nếu đóng app trước khi lưu thì kết quả lần đó bị mất.
13. [ ] Bé Teen: thấy giao diện tím, câu có giải thích tiếng Việt.


**C. Vòng thưởng**

14. [ ] Đủ mốc → nút "Mở hộp quà" → mở → chọn quà → "Đã gửi cho bố".
15. [ ] Hộp thư của bố có phiếu, số trên tab đúng.
16. [ ] Bấm "Nhờ chọn lại" kèm lời nhắn → bé thấy lời nhắn và chọn lại được.
17. [ ] Bấm "Đã trao" → ngân sách tuần tăng; phiếu vượt trần hiện "Chờ tuần sau".


**D. Sự cố thường gặp**

18. [ ] Xóa dữ liệu trình duyệt trên máy bé → máy báo chưa kích hoạt → tạo mã mới → kích hoạt lại → sao còn nguyên.
19. [ ] Nhập sai mã nhiều lần → báo chờ 1 tiếng.

## 6. Tiêu chí đủ điều kiện dùng chính thức

- Mục A, B (7–10), C đạt trên ít nhất 1 iPhone và 1 Android.
- Không còn lỗi làm mất sao hoặc mất phiếu quà.
