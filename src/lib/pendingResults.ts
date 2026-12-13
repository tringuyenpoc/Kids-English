// Kết quả chặng chưa lưu được lên server (mất mạng, chặng chưa khai báo trên server…)
// được giữ lại trên máy và tự gửi lại khi bé mở app lần sau. Không bao giờ để bé mất công chơi.

export interface PendingResult {
  id: string; // để tránh lưu trùng
  stageId: string;
  stars: number[];
  durations: number[];
  savedAt: string;
}

export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const KEY = 'pending-results';
const MAX = 50;

function safeStore(): KeyValueStore | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

export function readPending(store: KeyValueStore | null = safeStore()): PendingResult[] {
  if (!store) return [];
  try {
    const list = JSON.parse(store.getItem(KEY) ?? '[]');
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function write(list: PendingResult[], store: KeyValueStore | null) {
  try {
    store?.setItem(KEY, JSON.stringify(list.slice(-MAX)));
  } catch {
    /* bộ nhớ đầy: bỏ qua */
  }
}

export function addPending(item: PendingResult, store: KeyValueStore | null = safeStore()) {
  const list = readPending(store).filter((p) => p.id !== item.id);
  write([...list, item], store);
}

export function removePending(id: string, store: KeyValueStore | null = safeStore()) {
  write(
    readPending(store).filter((p) => p.id !== id),
    store,
  );
}

/**
 * Gửi lại lần lượt các kết quả đang chờ. Kết quả gửi được thì xóa khỏi hàng chờ;
 * lỗi thì giữ lại cho lần sau. Trả về số kết quả đã lưu được.
 */
export async function flushPending(
  submit: (p: PendingResult) => Promise<boolean>,
  store: KeyValueStore | null = safeStore(),
): Promise<number> {
  let saved = 0;
  for (const p of readPending(store)) {
    if (await submit(p)) {
      removePending(p.id, store);
      saved++;
    }
  }
  return saved;
}
