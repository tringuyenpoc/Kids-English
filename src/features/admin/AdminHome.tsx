import { useCallback, useEffect, useState } from 'react';
import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useSession } from '../../lib/session';
import { AdminLogin } from './AdminLogin';
import { AdminKids } from './AdminKids';
import { AdminInbox } from './AdminInbox';
import { AdminRewards } from './AdminRewards';
import { AdminSettings } from './AdminSettings';
import './admin.css';

// Cổng vào trang quản trị: chưa đăng nhập → form đăng nhập; đăng nhập rồi → kiểm tra quyền.
export function AdminHome() {
  const { session, loading, isAnonymous } = useSession();
  // Lưu kết quả kiểm tra kèm user_id, để đổi tài khoản thì tự kiểm tra lại.
  const [result, setResult] = useState<{ uid: string; ok: boolean } | null>(null);
  const userId = session?.user.id;
  const check = result && result.uid === userId ? (result.ok ? 'yes' : 'no') : 'checking';

  useEffect(() => {
    if (!userId || isAnonymous) return;
    let cancelled = false;
    supabase.rpc('is_admin').then(({ data, error }) => {
      if (!cancelled) setResult({ uid: userId, ok: !error && data === true });
    });
    return () => {
      cancelled = true;
    };
  }, [userId, isAnonymous]);

  const location = useLocation();
  const [pendingCount, setPendingCount] = useState(0);
  const refreshCount = useCallback(() => {
    supabase
      .from('reward_claims')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'cho_duyet')
      .then(({ count }) => setPendingCount(count ?? 0));
  }, []);
  // Cập nhật số phiếu chờ mỗi khi đổi tab.
  useEffect(() => {
    if (check === 'yes') refreshCount();
  }, [check, location.pathname, refreshCount]);

  if (loading) return <p className="page muted">Đang tải…</p>;

  if (!session) return <AdminLogin />;

  if (isAnonymous) {
    return (
      <AdminLogin notice="Máy này đang được dùng làm máy của bé. Đăng nhập quản trị ở đây sẽ thoát tài khoản của bé trên máy này." />
    );
  }

  if (check === 'checking') return <p className="page muted">Đang kiểm tra quyền…</p>;

  if (check === 'no') {
    return (
      <main className="page">
        <p className="error">Tài khoản này không có quyền quản trị.</p>
        <button className="btn" onClick={() => supabase.auth.signOut()}>
          Đăng xuất
        </button>
      </main>
    );
  }

  return (
    <div className="admin">
      <Routes>
        <Route index element={<Navigate to="hop-thu" replace />} />
        <Route path="cac-be" element={<AdminKids />} />
        <Route path="hop-thu" element={<AdminInbox onChanged={refreshCount} />} />
        <Route path="moc-qua" element={<AdminRewards />} />
        <Route path="cai-dat" element={<AdminSettings email={session.user.email ?? ''} />} />
      </Routes>
      <nav className="admin-nav" aria-label="Quản trị">
        <NavLink to="/quan-tri/hop-thu">
          Hộp thư
          {pendingCount > 0 && (
            <span
              className="badge"
              style={{ marginLeft: 6 }}
              aria-label={`${pendingCount} phiếu chờ`}
            >
              {pendingCount}
            </span>
          )}
        </NavLink>
        <NavLink to="/quan-tri/cac-be">Các bé</NavLink>
        <NavLink to="/quan-tri/moc-qua">Mốc quà</NavLink>
        <NavLink to="/quan-tri/cai-dat">Cài đặt</NavLink>
      </nav>
    </div>
  );
}
