-- GIAI ĐOẠN 9 – BƯỚC 2: DỌN DỮ LIỆU THỬ  ⚠️ XÓA VĨNH VIỄN – ĐỌC KỸ TRƯỚC KHI CHẠY
--
-- 1) Trước hết bấm "Xuất dữ liệu" trong trang Quản trị → Cài đặt để có bản sao lưu.
-- 2) Sửa danh sách biệt danh trong dòng "in (...)" cho ĐÚNG các bé thử bạn muốn xóa
--    (xem danh sách ở kết quả cuối của file 1_kiem_tra.sql).
-- 3) Chạy PHẦN A trước để xem trước sẽ xóa gì. Đúng rồi mới chạy PHẦN B.
-- Xóa một bé sẽ xóa luôn sao, lịch sử chơi và phiếu quà của bé đó.

-- ===== PHẦN A: XEM TRƯỚC (chỉ đọc) =====
select k.nickname,
       (select count(*) from public.stage_progress p where p.kid_id = k.id) as so_chang_da_choi,
       (select count(*) from public.reward_claims c where c.kid_id = k.id) as so_phieu_qua
from public.kids k
where k.nickname in ('Bé Test');          -- ← SỬA danh sách này

-- ===== PHẦN B: XÓA (bỏ dấu -- ở 3 dòng dưới rồi chạy) =====
-- begin;
-- delete from public.kids where nickname in ('Bé Test');   -- ← CÙNG danh sách như phần A
-- commit;

-- ===== PHẦN C: ĐƯA MỐC QUÀ VỀ SỐ THẬT (nếu đã hạ mốc để thử) =====
-- Chỉ chạy nếu bước 1 báo "Mốc 1 = 50 sao" là false. Có thể sửa trong app: Quản trị → Mốc quà.
-- update public.milestones set stars_required = 50 where level = 1;

-- ===== PHẦN D: XÓA LƯỢT THỬ MÃ CŨ (an toàn, không ảnh hưởng bé) =====
-- delete from public.claim_attempts;
