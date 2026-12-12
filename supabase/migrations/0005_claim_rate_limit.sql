-- 0005_claim_rate_limit.sql — Chặn dò mã kích hoạt
-- Mỗi phiên (máy) chỉ được nhập sai mã tối đa 10 lần mỗi giờ.
-- Để ghi lại được lần nhập sai, claim_kid không báo lỗi bằng exception (exception sẽ hủy cả việc ghi),
-- mà trả về {"error": "..."}; app đọc trường error.

create table public.claim_attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null,
  created_at timestamptz not null default now()
);
create index claim_attempts_user_idx on public.claim_attempts (user_id, created_at desc);
alter table public.claim_attempts enable row level security;
-- Không có policy: chỉ hàm server (security definer) đọc/ghi được.

create or replace function public.claim_kid(p_code text)
returns json
language plpgsql volatile security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
  v_kid public.kids;
  v_recent int;
begin
  if v_uid is null then raise exception 'not_authenticated'; end if;

  select count(*) into v_recent from public.claim_attempts
   where user_id = v_uid and created_at > now() - interval '1 hour';
  if v_recent >= 10 then
    return json_build_object('error', 'too_many_attempts');
  end if;

  if p_code is not null and char_length(trim(p_code)) = 8 then
    select * into v_kid from public.kids
     where claim_code_hash = encode(digest(upper(trim(p_code)), 'sha256'), 'hex')
       and claim_expires_at > now()
       and active
     for update;
  end if;

  if v_kid.id is null then
    insert into public.claim_attempts (user_id) values (v_uid);
    return json_build_object('error', 'invalid_code');
  end if;

  update public.kids set auth_user_id = null where auth_user_id = v_uid and id <> v_kid.id;
  update public.kids
     set auth_user_id = v_uid, claim_code_hash = null, claim_expires_at = null
   where id = v_kid.id;
  delete from public.claim_attempts where user_id = v_uid;

  return json_build_object('id', v_kid.id, 'nickname', v_kid.nickname,
                           'track', v_kid.track, 'avatar_key', v_kid.avatar_key);
end;
$$;

revoke execute on function public.claim_kid(text) from public, anon;
grant execute on function public.claim_kid(text) to authenticated;

-- Dọn lượt thử cũ hơn 1 ngày (gọi kèm khi quản trị tạo mã mới).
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
  delete from public.claim_attempts where created_at < now() - interval '1 day';
  return v_code;
end;
$$;
