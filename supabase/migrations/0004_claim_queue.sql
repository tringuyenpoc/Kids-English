-- 0004_claim_queue.sql — Xếp hàng phiếu quà theo ngân sách tuần
-- Phiếu "chờ duyệt" xếp theo thứ tự mở hộp (ai mở trước được trước).
-- Lần lượt trừ vào phần ngân sách tuần còn lại; phiếu đầu tiên không vừa
-- và mọi phiếu sau nó đều chuyển sang tuần sau (giữ đúng thứ tự, công bằng giữa các bé).
-- Quản trị thấy mọi phiếu; máy bé chỉ thấy phiếu của mình.

create or replace function public.claim_queue()
returns table (claim_id uuid, fits_this_week boolean)
language plpgsql stable security definer
set search_path = public
as $$
declare
  v_admin boolean := public.is_admin();
  v_kid uuid := public.current_kid_id();
  v_cap int;
  v_left int;
  v_blocked boolean := false;
  r record;
begin
  if not v_admin and v_kid is null then raise exception 'not_allowed'; end if;

  select coalesce((value #>> '{}')::int, 50000) into v_cap from public.settings where key = 'weekly_cap_vnd';
  v_cap := coalesce(v_cap, 50000);
  select v_cap - coalesce(sum(value_vnd), 0)::int into v_left from public.reward_claims
   where status = 'da_trao' and delivered_at >= public.week_start_vn();

  for r in
    select id, kid_id, value_vnd from public.reward_claims
     where status = 'cho_duyet'
     order by created_at, id
  loop
    if not v_blocked and r.value_vnd <= v_left then
      v_left := v_left - r.value_vnd;
      if v_admin or r.kid_id = v_kid then
        claim_id := r.id; fits_this_week := true; return next;
      end if;
    else
      v_blocked := true;
      if v_admin or r.kid_id = v_kid then
        claim_id := r.id; fits_this_week := false; return next;
      end if;
    end if;
  end loop;
end;
$$;

revoke execute on function public.claim_queue() from public, anon;
grant execute on function public.claim_queue() to authenticated;
