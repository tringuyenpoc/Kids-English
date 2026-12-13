import { describe, expect, it } from 'vitest';
import { addPending, flushPending, readPending, type KeyValueStore } from './pendingResults';

function memStore(): KeyValueStore {
  const m = new Map<string, string>();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v) };
}
const item = (id: string, stageId = 'be-07-school') => ({
  id,
  stageId,
  stars: [3, 2],
  durations: [1000, 2000],
  savedAt: '2026-12-13T10:00:00Z',
});

describe('hàng chờ kết quả chưa lưu', () => {
  it('thêm và không lưu trùng', () => {
    const s = memStore();
    addPending(item('a'), s);
    addPending(item('a'), s);
    addPending(item('b'), s);
    expect(readPending(s).map((p) => p.id)).toEqual(['a', 'b']);
  });

  it('gửi được thì xóa, lỗi thì giữ lại', async () => {
    const s = memStore();
    addPending(item('a', 'be-07-school'), s);
    addPending(item('b', 'be-08-toys'), s);
    const saved = await flushPending(async (p) => p.stageId === 'be-07-school', s);
    expect(saved).toBe(1);
    expect(readPending(s).map((p) => p.id)).toEqual(['b']);
  });

  it('dữ liệu hỏng thì coi như rỗng', () => {
    const s = memStore();
    s.setItem('pending-results', '{hỏng');
    expect(readPending(s)).toEqual([]);
  });
});
