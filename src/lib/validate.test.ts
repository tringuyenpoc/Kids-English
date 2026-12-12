import { describe, expect, it } from 'vitest';
import { checkMilestones, checkTiming, parseVnd } from './validate';

describe('checkMilestones', () => {
  const ok = [
    { level: 1, stars_required: 50, value_vnd: 10000 },
    { level: 2, stars_required: 120, value_vnd: 15000 },
  ];
  it('hợp lệ', () => expect(checkMilestones(ok)).toBeNull());
  it('sao phải tăng dần', () =>
    expect(checkMilestones([ok[0], { ...ok[1], stars_required: 40 }])).toMatch(/lớn hơn mốc 1/));
  it('thứ tự phải liên tục', () =>
    expect(checkMilestones([ok[0], { ...ok[1], level: 3 }])).toMatch(/liên tục/));
  it('giá trị tối thiểu', () =>
    expect(checkMilestones([{ ...ok[0], value_vnd: 500 }])).toMatch(/1.000đ/));
  it('không được rỗng', () => expect(checkMilestones([])).not.toBeNull());
});

describe('parseVnd', () => {
  it('đọc nhiều kiểu gõ', () => {
    expect(parseVnd('20.000')).toBe(20000);
    expect(parseVnd('20,000đ')).toBe(20000);
    expect(parseVnd('15000')).toBe(15000);
  });
  it('chữ thì không hợp lệ', () => expect(parseVnd('hai chục')).toBeNaN());
});

describe('checkTiming', () => {
  it('hợp lệ', () => expect(checkTiming(8, 15)).toBeNull());
  it('mức 2 sao phải lớn hơn mức 3 sao', () => expect(checkTiming(10, 10)).not.toBeNull());
});
