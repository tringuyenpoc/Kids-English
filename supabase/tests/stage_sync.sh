#!/usr/bin/env bash
# Kiểm thử tài khoản stage_sync trên Postgres cục bộ:
# - khai báo chặng được (giống GitHub Actions sẽ làm)
# - KHÔNG đọc được dữ liệu bé, KHÔNG xóa được chặng
set -euo pipefail
cd "$(dirname "$0")/../.."
DB=${TEST_DB:-kidstest}

bash supabase/tests/run.sh > /dev/null
psql -X -q -d "$DB" -c "alter role stage_sync with login password 'test-only-pw';"
URL="postgresql://stage_sync:test-only-pw@127.0.0.1:5432/$DB"

psql -X -q -d "$DB" -c "delete from public.stage_progress where stage_id = 'be-14-sea'; delete from public.stages where id = 'be-14-sea';"
node scripts/sync-stages.mjs > /tmp/stages_sync_test.sql
psql "$URL" -X -q -v ON_ERROR_STOP=1 -f /tmp/stages_sync_test.sql
n=$(psql -X -At -d "$DB" -c "select count(*) from public.stages where id = 'be-14-sea'")
[ "$n" = "1" ] && echo "OK   stage_sync khai báo được chặng mới" || { echo "SAI  không khai báo được"; exit 1; }
psql "$URL" -X -q -v ON_ERROR_STOP=1 -f /tmp/stages_sync_test.sql && echo "OK   chạy lại lần 2 không lỗi"

if psql "$URL" -X -At -c "select count(*) from public.kids" 2>/dev/null; then echo "SAI  stage_sync đọc được bảng kids"; exit 1; else echo "OK   stage_sync KHÔNG đọc được dữ liệu bé"; fi
if psql "$URL" -X -At -c "delete from public.stages" 2>/dev/null; then echo "SAI  stage_sync xóa được chặng"; exit 1; else echo "OK   stage_sync KHÔNG xóa được chặng"; fi
if psql "$URL" -X -At -c "select public.admin_export()" 2>/dev/null; then echo "SAI  stage_sync gọi được hàm quản trị"; exit 1; else echo "OK   stage_sync KHÔNG gọi được hàm quản trị"; fi
psql -X -q -d "$DB" -c "alter role stage_sync nologin;"
