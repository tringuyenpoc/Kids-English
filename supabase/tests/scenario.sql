-- Kịch bản kiểm thử migration trên Postgres cục bộ (xem supabase/tests/run.sh).
\set ON_ERROR_STOP on
\set QUIET on

-- Hàm hỗ trợ: chạy câu lệnh và yêu cầu nó phải lỗi với đúng thông điệp
create or replace function public.t_expect_error(p_sql text, p_expected text) returns void
language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when others then
    if position(p_expected in sqlerrm) = 0 then
      raise exception 'SAI: "%" lẽ ra lỗi "%" nhưng lại lỗi "%"', p_sql, p_expected, sqlerrm;
    end if;
    raise notice 'OK (lỗi đúng): % -> %', p_expected, sqlerrm;
    return;
  end;
  raise exception 'SAI: "%" lẽ ra phải lỗi "%" nhưng lại chạy được', p_sql, p_expected;
end $$;
create or replace function public.t_assert(p_ok boolean, p_msg text) returns void
language plpgsql as $$
begin
  if not coalesce(p_ok, false) then raise exception 'SAI: %', p_msg; end if;
  raise notice 'OK: %', p_msg;
end $$;
grant execute on function public.t_expect_error(text, text), public.t_assert(boolean, text) to anon, authenticated;

-- Dữ liệu chuẩn bị (quyền postgres)
\set admin '00000000-0000-0000-0000-00000000000a'
\set k1 '00000000-0000-0000-0000-0000000000b1'
\set k2 '00000000-0000-0000-0000-0000000000b2'
insert into auth.users (id, is_anonymous) values (:'admin', false), (:'k1', true), (:'k2', true);
insert into public.admins values (:'admin');
insert into public.kids (nickname, track) values ('Bé Na', 'be'), ('Anh Khoa', 'teen');
select id as na from public.kids where nickname = 'Bé Na' \gset

------------------------------------------------------------ QUẢN TRỊ
set role authenticated;
select set_config('request.jwt.claim.sub', :'admin', false), set_config('request.jwt.claims', '{"is_anonymous":false}', false) \gset
select public.t_assert(public.is_admin(), 'Tri là quản trị');
select public.admin_create_claim_code(:'na') as code \gset
select public.t_assert(length(:'code') = 8, 'mã kích hoạt dài 8 ký tự');
select public.t_assert((select count(*) from public.kids) = 2, 'quản trị thấy cả 2 bé');

------------------------------------------------------------ MÁY BÉ K1
select set_config('request.jwt.claim.sub', :'k1', false), set_config('request.jwt.claims', '{"is_anonymous":true}', false) \gset
select public.t_assert(not public.is_admin(), 'máy bé không phải quản trị');
select public.t_assert((public.claim_kid('WRONG123') ->> 'error') = 'invalid_code', 'mã sai -> báo invalid_code');
select public.t_assert((public.claim_kid(lower(:'code')) ->> 'nickname') = 'Bé Na', 'kích hoạt bằng mã (chữ thường vẫn nhận)');
select public.t_assert((public.claim_kid(:'code') ->> 'error') = 'invalid_code', 'mã đã dùng không dùng lại được');
select public.t_assert((select count(*) from public.kids) = 1, 'bé chỉ thấy hồ sơ của mình');

select public.t_assert((public.submit_stage('be-01-colors', array[3,3,2,3,3,0,3,2,2,3], array[5000,5000,9000,4000,3000,8000,4000,12000,11000,5000]) ->> 'gained')::int = 24, 'lần 1: +24 sao');
select public.t_assert((public.submit_stage('be-01-colors', array[2,2,2,2,2,2,2,2,2,2], array_fill(9000, array[10])) ->> 'gained')::int = 0, 'chơi lại kém hơn: +0 sao');
select public.t_assert((public.submit_stage('be-01-colors', array[3,3,3,3,3,3,3,3,3,0], array_fill(4000, array[10])) ->> 'total')::int = 27, 'chơi lại tốt hơn: tổng 27 (chỉ cộng phần tăng)');
select public.t_assert((select attempts from public.stage_progress) = 3, 'ghi đủ 3 lần chơi');
select public.t_expect_error('select public.submit_stage(''be-01-colors'', array[4,3,3,3,3,3,3,3,3,3], array_fill(1000, array[10]))', 'bad_stars');
select public.t_expect_error('select public.submit_stage(''be-01-colors'', array[3,3], array[1,1])', 'bad_answer_count');
select public.t_expect_error('select public.submit_stage(''teen-01-routines'', array_fill(3, array[10]), array_fill(1000, array[10]))', 'stage_not_found');
select public.t_expect_error('insert into public.stage_progress (kid_id, stage_id, best_stars) values (public.current_kid_id(), ''be-01-colors'', 999)', 'row-level security');
update public.kids set nickname = 'hack';  -- RLS: bé không có quyền sửa nên 0 dòng bị đổi
select public.t_assert((select nickname from public.kids) = 'Bé Na', 'bé không tự sửa được hồ sơ');
select public.t_expect_error('select public.open_box()', 'no_box_available');
select public.t_expect_error('select public.admin_mark_delivered(gen_random_uuid())', 'not_admin');
select public.t_expect_error('select public.admin_export()', 'not_admin');
select public.t_expect_error('select public.kid_total_stars(public.current_kid_id())', 'permission denied');

------------------------------------------------------------ Hạ mốc để thử hộp quà (quyền postgres)
reset role;
update public.milestones set stars_required = 20 where level = 1;
update public.milestones set stars_required = 25 where level = 2;
set role authenticated;

select public.open_box() ->> 'id' as claim1 \gset
select public.t_assert((select value_vnd from public.reward_claims where id = :'claim1') = 10000, 'mở hộp mốc 1 = 10.000đ');
select id as bear from public.gift_catalog where name = 'Gấu bông nhỏ' \gset
select id as candy from public.gift_catalog where name = 'Kẹo dẻo' \gset
select public.t_expect_error(format('select public.choose_reward(%L, ''gift'', %L)', :'claim1', :'bear'), 'gift_too_expensive');
select public.t_assert((public.choose_reward(:'claim1', 'gift', :'candy') ->> 'status') = 'cho_duyet', 'chọn Kẹo dẻo 10k -> chờ duyệt');
select public.t_expect_error(format('select public.choose_reward(%L, ''cash'')', :'claim1'), 'already_chosen');
select public.open_box() ->> 'id' as claim2 \gset
select public.t_expect_error('select public.open_box()', 'no_box_available');
select public.t_assert((public.choose_reward(:'claim2', 'cash') ->> 'value_vnd')::int = 15000, 'mốc 2: chọn tiền mặt 15k');

------------------------------------------------------------ QUẢN TRỊ trao quà + trần tuần
select set_config('request.jwt.claim.sub', :'admin', false), set_config('request.jwt.claims', '{"is_anonymous":false}', false) \gset
select public.t_assert((public.admin_mark_delivered(:'claim1') ->> 'spent')::int = 10000, 'trao phiếu 1: đã chi 10k');
select public.t_expect_error(format('select public.admin_mark_delivered(%L)', :'claim1'), 'claim_not_pending');
update public.settings set value = '20000' where key = 'weekly_cap_vnd';
select public.t_expect_error(format('select public.admin_mark_delivered(%L)', :'claim2'), 'over_weekly_cap');
select public.t_assert((public.admin_week_budget() ->> 'spent')::int = 10000, 'ngân sách tuần: đã chi 10k');
select public.admin_reject_choice(:'claim2', 'Con chọn lại nhé');
select public.t_assert((select status from public.reward_claims where id = :'claim2') = 'chon_lai', 'yêu cầu bé chọn lại');
select public.t_assert(json_array_length(public.admin_export() -> 'kids') = 2, 'xuất dữ liệu có 2 bé');

select set_config('request.jwt.claim.sub', :'k1', false), set_config('request.jwt.claims', '{"is_anonymous":true}', false) \gset
select public.t_expect_error(format('select public.choose_reward(%L, ''custom'', null, ''   '')', :'claim2'), 'bad_custom_text');
select public.t_assert((public.choose_reward(:'claim2', 'custom', null, 'bộ lego nhỏ') ->> 'status') = 'cho_duyet', 'bé chọn lại: tự viết');
select public.t_assert((select count(*) from public.reward_claims) = 2, 'bé thấy 2 phiếu của mình');

------------------------------------------------------------ Máy K2 chưa kích hoạt + người chưa đăng nhập
select set_config('request.jwt.claim.sub', :'k2', false) \gset
select public.t_expect_error('select public.submit_stage(''be-01-colors'', array_fill(3, array[10]), array_fill(1000, array[10]))', 'not_a_kid');
select public.t_assert((select count(*) from public.stage_progress) = 0, 'máy chưa kích hoạt không thấy tiến độ của ai');
select public.t_assert((select count(*) from public.reward_claims) = 0, 'máy chưa kích hoạt không thấy phiếu quà của ai');

set role anon;
select public.t_assert((select count(*) from public.kids) = 0, 'người chưa đăng nhập không thấy bé nào');
select public.t_expect_error('select public.claim_kid(''ABCDEFGH'')', 'permission denied');

------------------------------------------------------------ Hàng chờ ngân sách tuần (0004)
set role authenticated;
select set_config('request.jwt.claim.sub', :'k1', false), set_config('request.jwt.claims', '{"is_anonymous":true}', false) \gset
select public.t_assert((select count(*) from public.claim_queue()) = 1, 'bé chỉ thấy phiếu chờ của mình trong hàng');
select public.t_assert(not (select fits_this_week from public.claim_queue() where claim_id = :'claim2'), 'trần 20k, đã trao 10k: phiếu 15k sang tuần sau');
select set_config('request.jwt.claim.sub', :'admin', false), set_config('request.jwt.claims', '{"is_anonymous":false}', false) \gset
update public.settings set value = '30000' where key = 'weekly_cap_vnd';
select public.t_assert((select fits_this_week from public.claim_queue() where claim_id = :'claim2'), 'nâng trần 30k: phiếu 15k vừa ngân sách tuần này');
select public.t_assert((public.admin_mark_delivered(:'claim2') ->> 'spent')::int = 25000, 'trao phiếu tự viết: đã chi 25k');
select set_config('request.jwt.claim.sub', :'k2', false), set_config('request.jwt.claims', '{"is_anonymous":true}', false) \gset
select public.t_expect_error('select * from public.claim_queue()', 'not_allowed');

------------------------------------------------------------ Chặn dò mã (0005)
reset role;
insert into auth.users (id, is_anonymous) values ('00000000-0000-0000-0000-0000000000b3', true);
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000b3', false), set_config('request.jwt.claims', '{"is_anonymous":true}', false) \gset
select public.claim_kid('ZZZZZZZ' || n::text) from generate_series(2, 9) n \g /dev/null
select public.claim_kid('ZZZZZZ22') \g /dev/null
select public.claim_kid('ZZZZZZ23') \g /dev/null
select public.t_assert((public.claim_kid('ZZZZZZ24') ->> 'error') = 'too_many_attempts', 'sai 10 lần trong 1 giờ -> bị chặn');
select public.t_assert((select count(*) from public.claim_attempts) = 0, 'máy bé không đọc được bảng lượt thử (RLS)');

reset role;
\echo '=== TẤT CẢ KIỂM THỬ ĐẠT ==='
