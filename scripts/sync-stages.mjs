// Đọc các file bài học trong content/ và in ra câu SQL để cập nhật bảng stages.
// Cách dùng:  node scripts/sync-stages.mjs > supabase/stages.sql
// Rồi dán nội dung supabase/stages.sql vào SQL Editor của Supabase và bấm Run.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('../content/', import.meta.url).pathname;
const rows = [];
const errors = [];

for (const track of ['be', 'teen']) {
  const dir = join(root, track);
  for (const file of readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .sort()) {
    const stage = JSON.parse(readFileSync(join(dir, file), 'utf8'));
    const where = `${track}/${file}`;
    if (!/^[a-z0-9-]{3,60}$/.test(stage.id)) errors.push(`${where}: id không hợp lệ`);
    if (stage.track !== track) errors.push(`${where}: track phải là "${track}"`);
    if (!Number.isInteger(stage.order) || stage.order < 1)
      errors.push(`${where}: order phải là số nguyên ≥ 1`);
    if (
      !Array.isArray(stage.questions) ||
      stage.questions.length < 1 ||
      stage.questions.length > 50
    )
      errors.push(`${where}: cần 1–50 câu hỏi`);
    stage.questions?.forEach((q, i) => {
      if (q.options && !q.options.includes(q.answer))
        errors.push(`${where}: câu ${i + 1} có đáp án không nằm trong lựa chọn`);
    });
    rows.push(
      `  ('${stage.id}', '${track}', ${stage.order}, ${stage.questions?.length ?? 0}, true)`,
    );
  }
}

if (errors.length) {
  console.error('Lỗi nội dung:\n' + errors.join('\n'));
  process.exit(1);
}

console.log(`-- Tạo bởi scripts/sync-stages.mjs lúc ${new Date().toISOString()}
insert into public.stages (id, track, sort_order, question_count, active) values
${rows.join(',\n')}
on conflict (id) do update
  set track = excluded.track, sort_order = excluded.sort_order,
      question_count = excluded.question_count, active = excluded.active;`);
