// Kiểm tra dữ liệu quản trị nhập vào, trước khi gửi lên server.

export interface MilestoneInput {
  level: number;
  stars_required: number;
  value_vnd: number;
}

/** Trả về câu lỗi đầu tiên, hoặc null nếu hợp lệ. */
export function checkMilestones(rows: MilestoneInput[]): string | null {
  if (rows.length === 0) return 'Cần ít nhất 1 mốc quà.';
  const sorted = [...rows].sort((a, b) => a.level - b.level);
  for (let i = 0; i < sorted.length; i++) {
    const m = sorted[i];
    if (m.level !== i + 1) return 'Số thứ tự mốc phải liên tục 1, 2, 3…';
    if (!Number.isInteger(m.stars_required) || m.stars_required <= 0)
      return `Mốc ${m.level}: số sao phải là số nguyên lớn hơn 0.`;
    if (!Number.isInteger(m.value_vnd) || m.value_vnd < 1000)
      return `Mốc ${m.level}: giá trị phải từ 1.000đ trở lên.`;
    if (i > 0 && m.stars_required <= sorted[i - 1].stars_required)
      return `Mốc ${m.level}: số sao phải lớn hơn mốc ${m.level - 1}.`;
  }
  return null;
}

/** Đọc số tiền người dùng gõ: "20.000", "20000", "20,000đ" → 20000. Không hợp lệ → NaN. */
export function parseVnd(text: string): number {
  const digits = text.replace(/[.,\sđd]/gi, '');
  return /^\d+$/.test(digits) ? Number(digits) : NaN;
}

export function checkTiming(three: number, two: number): string | null {
  if (!Number.isFinite(three) || !Number.isFinite(two)) return 'Thời gian phải là số.';
  if (three < 2 || three > 120) return 'Mức 3 sao nên trong khoảng 2–120 giây.';
  if (two <= three) return 'Mức 2 sao phải lớn hơn mức 3 sao.';
  if (two > 300) return 'Mức 2 sao tối đa 300 giây.';
  return null;
}
