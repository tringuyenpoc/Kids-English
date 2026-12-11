-- 0003_rpc.sql — Các hàm server (RPC). Server tự kiểm tra mọi dữ liệu gửi lên.
-- Gọi từ app: supabase.rpc('ten_ham', { tham_so })

-- Tổng sao của 1 bé (dùng nội bộ)
create or replace function public.kid_total_stars(p_kid uuid)
returns int
language sql stable security definer
set search_path = public
as $$
  select coalesce(sum(best_stars), 0)::int from public.stage_progress where kid_id = p_kid;
$$;

-- Đầu tuần hiện tại (thứ Hai 00:00 giờ Việt Nam), trả về timestamptz
create or replace function public.week_start_vn()
returns timestamptz
language sql stable
as $$
  select date_trunc('week', now() at time zone 'Asia/Ho_Chi_Minh') at time zone 'Asia/Ho_Chi_Minh';
$$;

---------------------------------------------------------------------------
-- QUẢN TRỊ: tạo mã kích hoạt cho máy của bé (8 ký tự, hạn 7 ngày, dùng 1 lần)
---------------------------------------------------------------------------
create or replace function public.admin_create_claim_code(p_kid uuid)
returns text
language plpgsql volatile security definer
set search_path = public, extensions
as $$
declare
  v_alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_bytes bytea := gen_random_bytes(8);
  v_code text := '';
  i int;
begin
  if not public.is_admin() then raise exception 'not_admin'; end if;
  if not exists (select 1 from public.kids where id = p_kid and active) then
    raise exception 'kid_not_found';
  end if;
  for i in 0..7 loop
    v_code := v_code || substr(v_alphabet, (get_byte(v_bytes, i) % 32) + 1, 1);
  end loop;
  update public.kids
     set claim_code_hash = encode(digest(v_code, 'sha256'), 'hex'),
         claim_expires_at = now() + interval '7 days'
   where id = p_kid;
  return v_code;
end;
$$;

---------------------------------------------------------------------------
-- MÁY BÉ: kích hoạt bằng mã (sau khi signInAnonymously)
---------------------------------------------------------------------------
create or replace function public.claim_kid(p_code text)
returns json
language plpgsql volatile security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
  v_kid public.kids;
begin
  if v_uid is null then raise exception 'not_authenticated'; end if;
  if p_code is null or char_length(trim(p_code)) <> 8 then raise exception 'invalid_code'; end if;

  select * into v_kid from public.kids
   where claim_code_hash = encode(digest(upper(trim(p_code)), 'sha256'), 'hex')
     and claim_expires_at > now()
     and active
   for update;
  if not found then raise exception 'invalid_code'; end if;

  -- máy này trước đó gắn với bé khác thì gỡ ra
  update public.kids set auth_user_id = null where auth_user_id = v_uid and id <> v_kid.id;
  update public.kids
     set auth_user_id = v_uid, claim_code_hash = null, claim_expires_at = null
   where id = v_kid.id;

  return json_build_object('id', v_kid.id, 'nickname', v_kid.nickname,
                           'track', v_kid.track, 'avatar_key', v_kid.avatar_key);
end;
$$;

---------------------------------------------------------------------------
-- MÁY BÉ: nộp kết quả 1 chặng. Trả về số sao tăng thêm.
-- p_stars: sao từng câu (0–3), p_durations: thời gian từng câu (ms)
---------------------------------------------------------------------------
create or replace function public.submit_stage(p_stage_id text, p_stars int[], p_durations int[])
returns json
language plpgsql volatile security definer
set search_path = public
as $$
declare
  v_kid uuid := public.current_kid_id();
  v_track text;
  v_stage public.stages;
  v_sum int;
  v_old int;
  v_gained int;
begin
  if v_kid is null then raise exception 'not_a_kid'; end if;
  select track into v_track from public.kids where id = v_kid;

  select * into v_stage from public.stages where id = p_stage_id and active;
  if not found or v_stage.track <> v_track then raise exception 'stage_not_found'; end if;

  -- chặng trước phải chơi rồi mới được mở chặng này
  if v_stage.sort_order > 1 and not exists (
    select 1 from public.stage_progress sp
      join public.stages s on s.id = sp.stage_id
     where sp.kid_id = v_kid and s.track = v_track and s.sort_order = v_stage.sort_order - 1
  ) then
    raise exception 'stage_locked';
  end if;

  if coalesce(array_length(p_stars, 1), 0) <> v_stage.question_count
     or coalesce(array_length(p_durations, 1), 0) <> v_stage.question_count then
    raise exception 'bad_answer_count';
  end if;
  if exists (select 1 from unnest(p_stars) s where s is null or s < 0 or s > 3) then
    raise exception 'bad_stars';
  end if;
  if exists (select 1 from unnest(p_durations) d where d is null or d < 0 or d > 600000) then
    raise exception 'bad_durations';
  end if;

  select sum(s)::int into v_sum from unnest(p_stars) s;

  select best_stars into v_old from public.stage_progress
   where kid_id = v_kid and stage_id = p_stage_id for update;
  v_old := coalesce(v_old, 0);
  v_gained := greatest(v_sum - v_old, 0);

  insert into public.attempts (kid_id, stage_id, stars, max_stars, duration_ms)
  values (v_kid, p_stage_id, v_sum, v_stage.question_count * 3,
          (select sum(d)::int from unnest(p_durations) d));

  insert into public.stage_progress as sp (kid_id, stage_id, best_stars, attempts)
  values (v_kid, p_stage_id, v_sum, 1)
  on conflict (kid_id, stage_id) do update
    set attempts = sp.attempts + 1,
        best_stars = greatest(sp.best_stars, excluded.best_stars),
        updated_at = now();

  return json_build_object(
    'stage_stars', v_sum,
    'stage_best', greatest(v_sum, v_old),
    'gained', v_gained,
    'total', public.kid_total_stars(v_kid)
  );
end;
$$;

---------------------------------------------------------------------------
-- MÁY BÉ: mở hộp quà (mốc thấp nhất chưa mở mà đã đủ sao)
---------------------------------------------------------------------------
create or replace function public.open_box()
returns json
language plpgsql volatile security definer
set search_path = public
as $$
declare
  v_kid uuid := public.current_kid_id();
  v_total int;
  v_m public.milestones;
  v_claim public.reward_claims;
begin
  if v_kid is null then raise exception 'not_a_kid'; end if;
  v_total := public.kid_total_stars(v_kid);

  select m.* into v_m from public.milestones m
   where m.stars_required <= v_total
     and not exists (select 1 from public.reward_claims c
                      where c.kid_id = v_kid and c.milestone_level = m.level)
   order by m.level
   limit 1;
  if not found then raise exception 'no_box_available'; end if;

  insert into public.reward_claims (kid_id, milestone_level, value_vnd)
  values (v_kid, v_m.level, v_m.value_vnd)
  returning * into v_claim;

  return row_to_json(v_claim);
end;
$$;

---------------------------------------------------------------------------
-- MÁY BÉ: chọn quà cho phiếu (tiền mặt / quà trong danh sách / tự viết)
---------------------------------------------------------------------------
create or replace function public.choose_reward(
  p_claim uuid, p_choice text, p_gift uuid default null, p_custom text default null)
returns json
language plpgsql volatile security definer
set search_path = public
as $$
declare
  v_kid uuid := public.current_kid_id();
  v_c public.reward_claims;
  v_gift_value int;
  v_text text := nullif(trim(coalesce(p_custom, '')), '');
begin
  if v_kid is null then raise exception 'not_a_kid'; end if;
  select * into v_c from public.reward_claims where id = p_claim and kid_id = v_kid for update;
  if not found then raise exception 'claim_not_found'; end if;
  if v_c.status not in ('cho_chon', 'chon_lai') then raise exception 'already_chosen'; end if;

  if p_choice = 'cash' then
    p_gift := null; v_text := null;
  elsif p_choice = 'gift' then
    select value_vnd into v_gift_value from public.gift_catalog where id = p_gift and active;
    if not found then raise exception 'gift_not_found'; end if;
    if v_gift_value > v_c.value_vnd then raise exception 'gift_too_expensive'; end if;
    v_text := null;
  elsif p_choice = 'custom' then
    if v_text is null or char_length(v_text) > 100 then raise exception 'bad_custom_text'; end if;
    p_gift := null;
  else
    raise exception 'bad_choice';
  end if;

  update public.reward_claims
     set choice = p_choice, gift_id = p_gift, custom_text = v_text, status = 'cho_duyet'
   where id = p_claim
  returning * into v_c;
  return row_to_json(v_c);
end;
$$;

---------------------------------------------------------------------------
-- QUẢN TRỊ: yêu cầu bé chọn lại (vd quà tự viết không phù hợp)
---------------------------------------------------------------------------
create or replace function public.admin_reject_choice(p_claim uuid, p_note text default null)
returns void
language plpgsql volatile security definer
set search_path = public
as $$
begin
  if not public.is_admin() then raise exception 'not_admin'; end if;
  update public.reward_claims
     set status = 'chon_lai', admin_note = left(p_note, 200)
   where id = p_claim and status = 'cho_duyet';
  if not found then raise exception 'claim_not_pending'; end if;
end;
$$;

---------------------------------------------------------------------------
-- QUẢN TRỊ: đánh dấu đã trao quà. Từ chối nếu vượt trần ngân sách tuần.
---------------------------------------------------------------------------
create or replace function public.admin_mark_delivered(p_claim uuid)
returns json
language plpgsql volatile security definer
set search_path = public
as $$
declare
  v_c public.reward_claims;
  v_cap int;
  v_spent int;
begin
  if not public.is_admin() then raise exception 'not_admin'; end if;
  perform pg_advisory_xact_lock(424242);

  select * into v_c from public.reward_claims where id = p_claim for update;
  if not found or v_c.status <> 'cho_duyet' then raise exception 'claim_not_pending'; end if;

  select coalesce((value #>> '{}')::int, 50000) into v_cap
    from public.settings where key = 'weekly_cap_vnd';
  v_cap := coalesce(v_cap, 50000);

  select coalesce(sum(value_vnd), 0)::int into v_spent from public.reward_claims
   where status = 'da_trao' and delivered_at >= public.week_start_vn();

  if v_spent + v_c.value_vnd > v_cap then raise exception 'over_weekly_cap'; end if;

  update public.reward_claims set status = 'da_trao', delivered_at = now()
   where id = p_claim returning * into v_c;

  return json_build_object('claim', row_to_json(v_c), 'spent', v_spent + v_c.value_vnd, 'cap', v_cap);
end;
$$;

---------------------------------------------------------------------------
-- QUẢN TRỊ: ngân sách tuần hiện tại
---------------------------------------------------------------------------
create or replace function public.admin_week_budget()
returns json
language plpgsql stable security definer
set search_path = public
as $$
declare
  v_cap int;
  v_spent int;
begin
  if not public.is_admin() then raise exception 'not_admin'; end if;
  select coalesce((value #>> '{}')::int, 50000) into v_cap from public.settings where key = 'weekly_cap_vnd';
  select coalesce(sum(value_vnd), 0)::int into v_spent from public.reward_claims
   where status = 'da_trao' and delivered_at >= public.week_start_vn();
  return json_build_object('cap', coalesce(v_cap, 50000), 'spent', v_spent,
                           'week_start', public.week_start_vn());
end;
$$;

---------------------------------------------------------------------------
-- QUẢN TRỊ: xuất toàn bộ dữ liệu (nút "Xuất dữ liệu")
---------------------------------------------------------------------------
create or replace function public.admin_export()
returns json
language plpgsql stable security definer
set search_path = public
as $$
begin
  if not public.is_admin() then raise exception 'not_admin'; end if;
  return json_build_object(
    'exported_at', now(),
    'kids', (select coalesce(json_agg(json_build_object('id', id, 'nickname', nickname,
              'avatar_key', avatar_key, 'track', track, 'active', active, 'created_at', created_at)), '[]')
             from public.kids),
    'stages', (select coalesce(json_agg(s), '[]') from public.stages s),
    'stage_progress', (select coalesce(json_agg(p), '[]') from public.stage_progress p),
    'attempts', (select coalesce(json_agg(a), '[]') from public.attempts a),
    'milestones', (select coalesce(json_agg(m), '[]') from public.milestones m),
    'gift_catalog', (select coalesce(json_agg(g), '[]') from public.gift_catalog g),
    'reward_claims', (select coalesce(json_agg(c), '[]') from public.reward_claims c),
    'settings', (select coalesce(json_agg(st), '[]') from public.settings st)
  );
end;
$$;

---------------------------------------------------------------------------
-- Quyền gọi hàm: chỉ người đã đăng nhập; hàm nội bộ không cho gọi trực tiếp
---------------------------------------------------------------------------
revoke execute on all functions in schema public from public, anon;
grant execute on function
  public.is_admin(), public.current_kid_id(),
  public.admin_create_claim_code(uuid), public.claim_kid(text),
  public.submit_stage(text, int[], int[]), public.open_box(),
  public.choose_reward(uuid, text, uuid, text),
  public.admin_reject_choice(uuid, text), public.admin_mark_delivered(uuid),
  public.admin_week_budget(), public.admin_export()
to authenticated;
revoke execute on function public.kid_total_stars(uuid) from authenticated;
