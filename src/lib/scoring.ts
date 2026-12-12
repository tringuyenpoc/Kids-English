// Tính sao cho từng câu và cho cả chặng.
// Quy tắc (PRD mục 4): sai = 0 sao; đúng và nhanh = 3; đúng nhưng chậm = 2 hoặc 1.
// Thời gian tính từ lúc đọc/phát xong câu hỏi.

export type Track = 'be' | 'teen';

export interface Timing {
  /** Số giây tối đa để được 3 sao */
  three: number;
  /** Số giây tối đa để được 2 sao (chậm hơn nữa vẫn được 1 sao) */
  two: number;
}

export const DEFAULT_TIMING: Record<Track, Timing> = {
  be: { three: 8, two: 15 },
  teen: { three: 12, two: 25 },
};

export function starsForAnswer(correct: boolean, elapsedMs: number, timing: Timing): 0 | 1 | 2 | 3 {
  if (!correct) return 0;
  const seconds = Math.max(0, elapsedMs) / 1000;
  if (seconds <= timing.three) return 3;
  if (seconds <= timing.two) return 2;
  return 1;
}

export function stageSummary(stars: number[]) {
  const total = stars.reduce((sum, s) => sum + s, 0);
  return {
    total,
    max: stars.length * 3,
    correct: stars.filter((s) => s > 0).length,
  };
}

/** Mốc tiếp theo bé chưa mở và còn thiếu bao nhiêu sao. */
export function nextMilestone(
  totalStars: number,
  milestones: { level: number; stars_required: number; value_vnd: number }[],
  openedLevels: number[],
) {
  const next = [...milestones]
    .sort((a, b) => a.level - b.level)
    .find((m) => !openedLevels.includes(m.level));
  if (!next) return null;
  return {
    ...next,
    missing: Math.max(0, next.stars_required - totalStars),
    ready: totalStars >= next.stars_required,
  };
}

export function formatVnd(value: number) {
  return `${value.toLocaleString('vi-VN')}đ`;
}

/** Số sao hiển thị cho cả chặng trên bản đồ (0–3), từ sao tốt nhất / tối đa. */
export function stageRating(best: number, max: number): 0 | 1 | 2 | 3 {
  if (max <= 0 || best <= 0) return 0;
  const ratio = best / max;
  if (ratio >= 0.9) return 3;
  if (ratio >= 0.7) return 2;
  return 1;
}

/** Trạng thái từng chặng: đã chơi / đang tới lượt / còn khóa (chặng trước phải chơi rồi). */
export function stageStatuses(stageIds: string[], played: Set<string>) {
  let unlocked = true;
  return stageIds.map((id) => {
    const status = played.has(id) ? 'done' : unlocked ? 'current' : 'locked';
    if (!played.has(id)) unlocked = false;
    return { id, status } as const;
  });
}

/** Xáo trộn (Fisher–Yates), trả mảng mới. */
export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
