-- 0002_rls.sql — Phân quyền ở tầng dữ liệu (Row Level Security)
-- Bé: chỉ ĐỌC dữ liệu của mình. Mọi thao tác ghi của bé đi qua hàm RPC (0003).
-- Quản trị: đọc tất cả, ghi trực tiếp các bảng cấu hình.

create or replace function public.is_admin()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid())
     and coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false;
$$;

create or replace function public.current_kid_id()
returns uuid
language sql stable security definer
set search_path = public
as $$
  select id from public.kids where auth_user_id = auth.uid() and active;
$$;

alter table public.admins enable row level security;
alter table public.kids enable row level security;
alter table public.stages enable row level security;
alter table public.stage_progress enable row level security;
alter table public.attempts enable row level security;
alter table public.milestones enable row level security;
alter table public.gift_catalog enable row level security;
alter table public.reward_claims enable row level security;
alter table public.settings enable row level security;

-- admins: chỉ thấy dòng của chính mình (để app biết mình là quản trị)
create policy admins_select_self on public.admins
  for select to authenticated using (user_id = auth.uid());

-- kids
create policy kids_select on public.kids
  for select to authenticated using (public.is_admin() or auth_user_id = auth.uid());
create policy kids_admin_insert on public.kids
  for insert to authenticated with check (public.is_admin());
create policy kids_admin_update on public.kids
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy kids_admin_delete on public.kids
  for delete to authenticated using (public.is_admin());

-- dữ liệu của bé: bé đọc của mình, quản trị đọc tất cả
create policy progress_select on public.stage_progress
  for select to authenticated using (public.is_admin() or kid_id = public.current_kid_id());
create policy attempts_select on public.attempts
  for select to authenticated using (public.is_admin() or kid_id = public.current_kid_id());
create policy claims_select on public.reward_claims
  for select to authenticated using (public.is_admin() or kid_id = public.current_kid_id());

-- bảng cấu hình: mọi người đã đăng nhập được đọc, chỉ quản trị được ghi
create policy stages_select on public.stages for select to authenticated using (true);
create policy stages_admin_write on public.stages
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy milestones_select on public.milestones for select to authenticated using (true);
create policy milestones_admin_write on public.milestones
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy gifts_select on public.gift_catalog for select to authenticated using (true);
create policy gifts_admin_write on public.gift_catalog
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy settings_select on public.settings for select to authenticated using (true);
create policy settings_admin_write on public.settings
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
