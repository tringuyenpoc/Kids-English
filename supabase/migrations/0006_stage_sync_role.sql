-- 0006_stage_sync_role.sql — Tài khoản riêng cho GitHub tự khai báo chặng mới
-- Tài khoản "stage_sync" CHỈ được đọc/thêm/sửa bảng stages. Không đọc được dữ liệu các bé,
-- không xóa được gì. File này KHÔNG chứa mật khẩu: đặt mật khẩu bằng lệnh riêng (xem README).

do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'stage_sync') then
    create role stage_sync nologin;
  end if;
end
$$;

grant usage on schema public to stage_sync;
grant select, insert, update on public.stages to stage_sync;

drop policy if exists stages_sync_write on public.stages;
create policy stages_sync_write on public.stages
  for all to stage_sync using (true) with check (true);
