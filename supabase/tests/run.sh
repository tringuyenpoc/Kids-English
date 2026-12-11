#!/usr/bin/env bash
# Chạy toàn bộ migration + kịch bản kiểm thử trên Postgres cục bộ (database tạm "kidstest").
# Yêu cầu: Postgres đang chạy, có lệnh psql/createdb. KHÔNG trỏ tới Supabase thật.
set -euo pipefail
cd "$(dirname "$0")/../.."
DB=${TEST_DB:-kidstest}
PSQL="psql -X -q -v ON_ERROR_STOP=1 -d $DB"

dropdb --if-exists "$DB"
createdb "$DB"
$PSQL -f supabase/tests/fake_supabase.sql
for f in supabase/migrations/*.sql; do echo "-> $f"; $PSQL -f "$f"; done
$PSQL -f supabase/seed.sql
node scripts/sync-stages.mjs | $PSQL
$PSQL -f supabase/tests/scenario.sql
