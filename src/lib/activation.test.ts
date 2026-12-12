import { describe, expect, it } from 'vitest';
import { buildActivationLink, normalizeCode } from './activation';

describe('normalizeCode', () => {
  it('chấp nhận chữ thường, khoảng trắng, gạch ngang', () =>
    expect(normalizeCode(' abcd-2345 ')).toBe('ABCD2345'));
  it('từ chối mã sai độ dài', () => expect(normalizeCode('ABC234')).toBeNull());
  it('từ chối ký tự dễ nhầm (O, 0, I, 1)', () => expect(normalizeCode('ABCDO012')).toBeNull());
});

describe('buildActivationLink', () => {
  it('tạo link dạng hash cho GitHub Pages', () =>
    expect(
      buildActivationLink('ABCD2345', {
        origin: 'https://tringuyenpoc.github.io',
        pathname: '/Kids-English/',
      }),
    ).toBe('https://tringuyenpoc.github.io/Kids-English/#/kich-hoat?ma=ABCD2345'));
});
