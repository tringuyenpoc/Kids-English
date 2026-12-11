-- 0001_schema.sql — Bảng dữ liệu chính
-- Chạy theo thứ tự số file. Không sửa file đã chạy; muốn đổi thì thêm file mới.

create extension if not exists pgcrypto with schema extensions;

-- Quản trị viên (Tri). Tạo tài khoản trong Supabase Dashboard rồi thêm user_id vào đây.
create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

-- Hồ sơ bé. Chỉ lưu biệt danh + avatar có sẵn, không lưu tên thật/ảnh/ngày sinh.
create table public.kids (
  id uuid primary key default gen_random_uuid(),
  nickname text not null check (char_length(nickname) between 1 and 30),
  avatar_key text not null default 'bear' check (char_length(avatar_key) <= 30),
  track text not null check (track in ('be', 'teen')),
  auth_user_id uuid unique references auth.users (id) on delete set null,
  claim_code_hash text,
  claim_expires_at timestamptz,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Danh sách chặng (đồng bộ từ file JSON trong content/ bằng scripts/sync-stages.mjs).
create table public.stages (
  id text primary key check (id ~ '^[a-z0-9-]{3,60}$'),
  track text not null check (track in ('be', 'teen')),
  sort_order int not null check (sort_order > 0),
  question_count int not null check (question_count between 1 and 50),
  active boolean not null default true,
  unique (track, sort_order)
);

-- Kết quả tốt nhất mỗi chặng của mỗi bé. Tổng sao = SUM(best_stars).
create table public.stage_progress (
  kid_id uuid not null references public.kids (id) on delete cascade,
  stage_id text not null references public.stages (id) on delete cascade,
  best_stars int not null default 0 check (best_stars >= 0),
  attempts int not null default 0 check (attempts >= 0),
  updated_at timestamptz not null default now(),
  primary key (kid_id, stage_id)
);

-- Lịch sử từng lần chơi (dùng để chỉnh ngưỡng thời gian).
create table public.attempts (
  id bigint generated always as identity primary key,
  kid_id uuid not null references public.kids (id) on delete cascade,
  stage_id text not null references public.stages (id) on delete cascade,
  stars int not null check (stars >= 0),
  max_stars int not null check (max_stars > 0),
  duration_ms int not null check (duration_ms >= 0),
  created_at timestamptz not null default now()
);
create index attempts_kid_created_idx on public.attempts (kid_id, created_at desc);

-- Mốc quà (áp dụng cho từng bé).
create table public.milestones (
  level int primary key check (level > 0),
  stars_required int not null unique check (stars_required > 0),
  value_vnd int not null check (value_vnd > 0)
);

-- Danh sách quà để bé chọn.
create table public.gift_catalog (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 60),
  icon_key text not null default 'gift' check (char_length(icon_key) <= 30),
  value_vnd int not null check (value_vnd > 0),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Phiếu quà. Mỗi bé chỉ mở mỗi mốc 1 lần (unique).
create table public.reward_claims (
  id uuid primary key default gen_random_uuid(),
  kid_id uuid not null references public.kids (id) on delete cascade,
  milestone_level int not null references public.milestones (level),
  value_vnd int not null check (value_vnd > 0),
  choice text check (choice in ('cash', 'gift', 'custom')),
  gift_id uuid references public.gift_catalog (id),
  custom_text text check (char_length(custom_text) <= 100),
  status text not null default 'cho_chon'
    check (status in ('cho_chon', 'cho_duyet', 'chon_lai', 'da_trao')),
  admin_note text check (char_length(admin_note) <= 200),
  created_at timestamptz not null default now(),
  delivered_at timestamptz,
  unique (kid_id, milestone_level)
);
create index reward_claims_status_idx on public.reward_claims (status, created_at);

-- Cài đặt chung (trần ngân sách, ngưỡng thời gian...).
create table public.settings (
  key text primary key check (char_length(key) <= 60),
  value jsonb not null
);
