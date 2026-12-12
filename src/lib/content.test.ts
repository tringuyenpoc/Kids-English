import { describe, expect, it } from 'vitest';
import { stages, stagesFor } from './content';
import { hasPicture } from '../components/pictures';

// Kiểm tra chất lượng nội dung: chạy mỗi khi đẩy code lên GitHub.
describe('nội dung bài học', () => {
  it('nhánh Bé có ít nhất 6 chặng, thứ tự 1..n liên tục', () => {
    const be = stagesFor('be');
    expect(be.length).toBeGreaterThanOrEqual(6);
    expect(be.map((s) => s.order)).toEqual(be.map((_, i) => i + 1));
  });

  it('id chặng không trùng', () => {
    const ids = stages.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  for (const stage of stagesFor('be')) {
    describe(stage.id, () => {
      it('đủ 10 câu', () => expect(stage.questions).toHaveLength(10));

      stage.questions.forEach((q, i) => {
        it(`câu ${i + 1} (${q.type}) hợp lệ`, () => {
          if (q.options) {
            expect(q.options).toContain(q.answer);
            expect(new Set(q.options).size).toBe(q.options.length);
          }
          if (q.type === 'listen_pick_image') {
            expect(q.say).toBe(q.answer);
            q.options!.forEach((o) => expect(hasPicture(o), `thiếu hình "${o}"`).toBe(true));
          }
          if (q.type === 'pick_word' || q.type === 'spell_word') {
            expect(hasPicture(q.image ?? q.answer), `thiếu hình "${q.image}"`).toBe(true);
          }
          if (q.type === 'spell_word') {
            expect(q.answer).toMatch(/^[a-z]{2,6}$/);
          }
        });
      });
    });
  }
});

describe('nội dung nhánh Teen', () => {
  it('có ít nhất 5 chủ đề, thứ tự liên tục', () => {
    const teen = stagesFor('teen');
    expect(teen.length).toBeGreaterThanOrEqual(5);
    expect(teen.map((s) => s.order)).toEqual(teen.map((_, i) => i + 1));
  });

  for (const stage of stagesFor('teen')) {
    describe(stage.id, () => {
      it('đủ 10 câu', () => expect(stage.questions).toHaveLength(10));
      stage.questions.forEach((q, i) => {
        it(`câu ${i + 1} (${q.type}) hợp lệ`, () => {
          expect(['fill_blank', 'vocab_meaning', 'listen_pick_text']).toContain(q.type);
          expect(q.options).toContain(q.answer);
          expect(new Set(q.options).size).toBe(q.options!.length);
          if (q.type === 'fill_blank') {
            expect(q.text).toContain('___');
            expect(q.explainVi, 'thiếu giải thích tiếng Việt').toBeTruthy();
          }
          if (q.type === 'vocab_meaning') expect(q.word).toBeTruthy();
          if (q.type === 'listen_pick_text') expect(q.say).toBe(q.answer);
        });
      });
    });
  }
});
