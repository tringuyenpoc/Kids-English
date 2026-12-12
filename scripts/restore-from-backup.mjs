// Tạo câu SQL khôi phục dữ liệu từ file sao lưu (nút "Xuất dữ liệu" trong trang Quản trị).
// Cách dùng:
//   node scripts/restore-from-backup.mjs hoc-tieng-anh-sao-luu-2026-12-12.json > restore.sql
// Rồi chạy restore.sql trong Supabase SQL Editor (database đã chạy đủ các file migrations).
//
// - Dòng đã có (trùng id) sẽ được GHI ĐÈ bằng dữ liệu trong file sao lưu.
// - Sau khi khôi phục, các máy bé phải KÍCH HOẠT LẠI (file sao lưu không chứa phiên đăng nhập).
// - Tài khoản quản trị không nằm trong file sao lưu; nếu là project Supabase mới thì tạo lại (README mục 1).
import { readFileSync } from 'node:fs';

const file = process.argv[2];
if (!file) {
  console.error('Thiếu tên file. Ví dụ: node scripts/restore-from-backup.mjs sao-luu.json > restore.sql');
  process.exit(1);
}
const data = JSON.parse(readFileSync(file, 'utf8'));

const lit = (v, asJson = false) => {
  if (v === null || v === undefined) return 'null';
  if (asJson) return `'${JSON.stringify(v).replace(/'/g, "''")}'::jsonb`;
  if (typeof v === 'number') return String(v);
  if (typeof v === 'boolean') return v ? 'true' : 'false';
  if (typeof v === 'object') return `'${JSON.stringify(v).replace(/'/g, "''")}'::jsonb`;
  return `'${String(v).replace(/'/g, "''")}'`;
};

function upsert(table, rows, cols, conflict, { identity = false, jsonCols = [] } = {}) {
  if (!rows?.length) return `-- ${table}: không có dữ liệu`;
  const values = rows
    .map((r) => `  (${cols.map((c) => lit(r[c], jsonCols.includes(c))).join(', ')})`)
    .join(',\n');
  const updates = cols.filter((c) => !conflict.includes(c)).map((c) => `${c} = excluded.${c}`);
  return `insert into public.${table} (${cols.join(', ')})${identity ? ' overriding system value' : ''} values
${values}
on conflict (${conflict.join(', ')}) do ${updates.length ? `update set ${updates.join(', ')}` : 'nothing'};`;
}

const out = [
  `-- Khôi phục từ file sao lưu xuất lúc ${data.exported_at}`,
  'begin;',
  upsert('settings', data.settings, ['key', 'value'], ['key'], { jsonCols: ['value'] }),
  upsert('milestones', data.milestones, ['level', 'stars_required', 'value_vnd'], ['level']),
  upsert('gift_catalog', data.gift_catalog, ['id', 'name', 'icon_key', 'value_vnd', 'active', 'created_at'], ['id']),
  upsert('stages', data.stages, ['id', 'track', 'sort_order', 'question_count', 'active'], ['id']),
  upsert('kids', data.kids, ['id', 'nickname', 'avatar_key', 'track', 'active', 'created_at'], ['id']),
  upsert('stage_progress', data.stage_progress, ['kid_id', 'stage_id', 'best_stars', 'attempts', 'updated_at'], ['kid_id', 'stage_id']),
  upsert('attempts', data.attempts, ['id', 'kid_id', 'stage_id', 'stars', 'max_stars', 'duration_ms', 'created_at'], ['id'], { identity: true }),
  upsert(
    'reward_claims',
    data.reward_claims,
    ['id', 'kid_id', 'milestone_level', 'value_vnd', 'choice', 'gift_id', 'custom_text', 'status', 'admin_note', 'created_at', 'delivered_at'],
    ['id'],
  ),
  "select setval(pg_get_serial_sequence('public.attempts', 'id'), coalesce((select max(id) from public.attempts), 1));",
  'commit;',
];
console.log(out.join('\n\n'));
