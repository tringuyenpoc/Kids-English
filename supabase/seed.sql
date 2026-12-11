-- seed.sql — Giá trị mặc định ban đầu (chạy 1 lần sau các migration).
-- Sau này sửa trong trang Quản trị, không cần chạy lại file này.

insert into public.settings (key, value) values
  ('weekly_cap_vnd', '50000'),
  ('timing', '{"be": {"three": 8, "two": 15}, "teen": {"three": 12, "two": 25}}')
on conflict (key) do nothing;

insert into public.milestones (level, stars_required, value_vnd) values
  (1, 50, 10000),
  (2, 120, 15000),
  (3, 200, 20000),
  (4, 300, 30000),
  (5, 420, 40000)
on conflict (level) do nothing;

insert into public.gift_catalog (name, icon_key, value_vnd) values
  ('Gấu bông nhỏ', 'bear', 20000),
  ('Truyện tranh', 'book', 18000),
  ('Bút sáp màu', 'pens', 15000),
  ('Kẹo dẻo', 'candy', 10000);
