import { createClient } from '@supabase/supabase-js';

// Đọc từ .env.local (máy mình) hoặc GitHub Secrets (khi build lên GitHub Pages).
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

export const supabaseConfigured = Boolean(url && key);

export const supabase = createClient(url ?? 'http://localhost', key ?? 'missing-key', {
  auth: { persistSession: true, autoRefreshToken: true },
});

// Đổi mã lỗi từ server (0003_rpc.sql) sang câu dễ hiểu.
const MESSAGES: Record<string, string> = {
  invalid_code: 'Mã kích hoạt không đúng hoặc đã hết hạn. Nhờ bố tạo mã mới nhé.',
  not_a_kid: 'Máy này chưa được kích hoạt.',
  not_admin: 'Chỉ quản trị mới làm được việc này.',
  stage_locked: 'Chặng này chưa mở.',
  stage_not_found: 'Chặng này chưa được khai báo trên máy chủ (bố cần chạy file SQL chặng mới).',
  no_box_available: 'Chưa đủ sao để mở hộp quà.',
  gift_too_expensive: 'Món quà này lớn hơn giá trị hộp.',
  already_chosen: 'Con đã chọn quà rồi.',
  over_weekly_cap: 'Tuần này đã hết ngân sách quà. Phiếu này để sang tuần sau.',
  claim_not_pending: 'Phiếu này không còn ở trạng thái chờ duyệt.',
  too_many_attempts: 'Nhập sai mã quá nhiều lần. Chờ 1 tiếng rồi thử lại, hoặc nhờ bố tạo mã mới.',
  reward_claims_milestone_level_fkey: 'Mốc này đã có bé mở hộp nên không xóa được.',
  milestones_stars_required_key: 'Hai mốc không được trùng số sao.',
  'Failed to fetch': 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại nhé.',
  'Anonymous sign-ins are disabled':
    'Supabase chưa bật “Allow anonymous sign-ins”. Nhờ bố bật trong Dashboard.',
};

export function friendlyError(error: unknown): string {
  const raw =
    error instanceof Error
      ? error.message
      : String((error as { message?: string })?.message ?? error);
  const code = Object.keys(MESSAGES).find((k) => raw.includes(k));
  return code ? MESSAGES[code] : 'Có lỗi xảy ra, thử lại sau nhé.';
}
