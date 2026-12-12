#!/usr/bin/env bash
# Kiểm thử sao lưu → khôi phục trên Postgres cục bộ.
# 1) Chạy run.sh để có database "kidstest" chứa dữ liệu mẫu.
# 2) Gọi admin_export() với quyền quản trị → file JSON.
# 3) Tạo database mới "kidsrestore" (chỉ migrations, không seed) → chạy SQL khôi phục.
# 4) So sánh số dòng từng bảng giữa 2 database.
set -euo pipefail
cd "$(dirname "$0")/../.."
SRC=kidstest
DST=kidsrestore
OUT=$(mktemp -d)

bash supabase/tests/run.sh > /dev/null

psql -X -q -d "$SRC" -At -c "set role authenticated;
  select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
  select set_config('request.jwt.claims', '{\"is_anonymous\":false}', false);
  select public.admin_export()::jsonb::text;" | tail -n 1 > "$OUT/backup.json"

dropdb --if-exists "$DST"
createdb "$DST"
psql -X -q -v ON_ERROR_STOP=1 -d "$DST" -f supabase/tests/fake_supabase.sql > /dev/null
for f in supabase/migrations/*.sql; do psql -X -q -v ON_ERROR_STOP=1 -d "$DST" -f "$f" > /dev/null; done
node scripts/restore-from-backup.mjs "$OUT/backup.json" > "$OUT/restore.sql"
psql -X -q -v ON_ERROR_STOP=1 -d "$DST" -f "$OUT/restore.sql" > /dev/null
# Chạy lần 2 để chắc chắn khôi phục lặp lại không lỗi (ghi đè an toàn)
psql -X -q -v ON_ERROR_STOP=1 -d "$DST" -f "$OUT/restore.sql" > /dev/null

fail=0
for t in kids stages stage_progress attempts milestones gift_catalog reward_claims settings; do
  a=$(psql -X -At -d "$SRC" -c "select count(*) from public.$t")
  b=$(psql -X -At -d "$DST" -c "select count(*) from public.$t")
  if [ "$a" = "$b" ]; then echo "OK   $t: $a dòng"; else echo "SAI  $t: gốc $a, khôi phục $b"; fail=1; fi
done
s1=$(psql -X -At -d "$SRC" -c "select sum(best_stars) from public.stage_progress")
s2=$(psql -X -At -d "$DST" -c "select sum(best_stars) from public.stage_progress")
[ "$s1" = "$s2" ] && echo "OK   tổng sao khớp: $s1" || { echo "SAI  tổng sao: $s1 vs $s2"; fail=1; }
# Sau khôi phục: tạo phiếu mới vẫn chạy (sequence attempts đúng)
psql -X -q -v ON_ERROR_STOP=1 -d "$DST" -c "insert into public.attempts (kid_id, stage_id, stars, max_stars, duration_ms)
  select id, 'be-01-colors', 1, 30, 1000 from public.kids limit 1" && echo "OK   ghi lịch sử mới sau khôi phục"
exit $fail
