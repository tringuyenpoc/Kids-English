-- GIAI ĐOẠN 9 – BƯỚC 1: KIỂM TRA (chỉ đọc, không thay đổi gì)
-- Dán vào Supabase SQL Editor → Run. Mỗi dòng kết quả có cột "dat" = true là đạt.

select 'Đủ 11 chặng (6 Bé + 5 Teen)' as hang_muc,
       (select count(*) from public.stages)::text as gia_tri,
       (select count(*) from public.stages) = 11 as dat
union all
select 'Có hàm hàng chờ ngân sách (0004)',
       (select count(*) from pg_proc where proname = 'claim_queue')::text,
       exists (select 1 from pg_proc where proname = 'claim_queue')
union all
select 'Có chặn dò mã (0005)',
       (select count(*) from pg_class where relname = 'claim_attempts')::text,
       exists (select 1 from pg_class where relname = 'claim_attempts' and relnamespace = 'public'::regnamespace)
union all
select 'RLS bật trên mọi bảng',
       (select count(*) from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity)::text || ' bảng chưa bật',
       not exists (select 1 from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity)
union all
select 'Có 1 tài khoản quản trị',
       (select count(*) from public.admins)::text,
       (select count(*) from public.admins) = 1
union all
select 'Mốc 1 = 50 sao (không còn số thử)',
       (select stars_required from public.milestones where level = 1)::text,
       (select stars_required from public.milestones where level = 1) = 50
union all
select 'Trần ngân sách tuần',
       (select value #>> '{}' from public.settings where key = 'weekly_cap_vnd') || 'đ',
       (select (value #>> '{}')::int from public.settings where key = 'weekly_cap_vnd') = 50000;

-- Dữ liệu hiện có (để quyết định dọn gì ở bước 2)
select k.nickname, k.track, k.created_at::date as ngay_tao,
       (k.auth_user_id is not null) as da_kich_hoat,
       coalesce((select sum(best_stars) from public.stage_progress p where p.kid_id = k.id), 0) as tong_sao,
       (select count(*) from public.reward_claims c where c.kid_id = k.id) as so_phieu_qua
from public.kids k
order by k.created_at;
