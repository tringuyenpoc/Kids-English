import { describe, expect, it } from 'vitest';
import {
  DEFAULT_TIMING,
  formatVnd,
  nextMilestone,
  shuffle,
  stageRating,
  stageStatuses,
  stageSummary,
  starsForAnswer,
} from './scoring';

const be = DEFAULT_TIMING.be;

describe('starsForAnswer', () => {
  it('sai thì 0 sao dù nhanh', () => expect(starsForAnswer(false, 1000, be)).toBe(0));
  it('đúng trong 8 giây được 3 sao (tính cả biên)', () => {
    expect(starsForAnswer(true, 2000, be)).toBe(3);
    expect(starsForAnswer(true, 8000, be)).toBe(3);
  });
  it('đúng 8–15 giây được 2 sao', () => {
    expect(starsForAnswer(true, 8001, be)).toBe(2);
    expect(starsForAnswer(true, 15000, be)).toBe(2);
  });
  it('đúng nhưng quá 15 giây vẫn được 1 sao', () =>
    expect(starsForAnswer(true, 60000, be)).toBe(1));
  it('thời gian âm (lỗi đồng hồ) coi như 0 giây', () =>
    expect(starsForAnswer(true, -5, be)).toBe(3));
});

describe('stageSummary', () => {
  it('cộng sao và đếm câu đúng', () =>
    expect(stageSummary([3, 3, 2, 3, 3, 0, 3, 2, 2, 3])).toEqual({
      total: 24,
      max: 30,
      correct: 9,
    }));
});

describe('nextMilestone', () => {
  const ms = [
    { level: 2, stars_required: 120, value_vnd: 15000 },
    { level: 1, stars_required: 50, value_vnd: 10000 },
  ];
  it('chọn mốc thấp nhất chưa mở', () =>
    expect(nextMilestone(30, ms, [])).toMatchObject({ level: 1, missing: 20, ready: false }));
  it('đủ sao thì ready', () =>
    expect(nextMilestone(130, ms, [1])).toMatchObject({ level: 2, ready: true }));
  it('mở hết thì trả null', () => expect(nextMilestone(999, ms, [1, 2])).toBeNull());
});

describe('formatVnd', () => {
  it('định dạng kiểu Việt Nam', () => expect(formatVnd(20000)).toBe('20.000đ'));
});

describe('stageRating', () => {
  it('chưa có sao = 0', () => expect(stageRating(0, 30)).toBe(0));
  it('24/30 (80%) = 2 sao', () => expect(stageRating(24, 30)).toBe(2));
  it('27/30 (90%) = 3 sao', () => expect(stageRating(27, 30)).toBe(3));
  it('5/30 = 1 sao', () => expect(stageRating(5, 30)).toBe(1));
});

describe('stageStatuses', () => {
  it('chặng đầu mở sẵn, các chặng sau khóa', () =>
    expect(stageStatuses(['a', 'b', 'c'], new Set()).map((s) => s.status)).toEqual([
      'current',
      'locked',
      'locked',
    ]));
  it('chơi xong chặng a thì b tới lượt', () =>
    expect(stageStatuses(['a', 'b', 'c'], new Set(['a'])).map((s) => s.status)).toEqual([
      'done',
      'current',
      'locked',
    ]));
});

describe('shuffle', () => {
  it('giữ nguyên các phần tử', () => expect(shuffle([1, 2, 3, 4]).sort()).toEqual([1, 2, 3, 4]));
});
