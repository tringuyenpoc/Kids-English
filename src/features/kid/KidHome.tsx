import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Mascot } from '../../components/Mascot';
import { stagesFor } from '../../lib/content';
import { friendlyError, supabase } from '../../lib/supabase';
import { useSession } from '../../lib/session';

interface KidInfo {
  id: string;
  nickname: string;
  track: 'be' | 'teen';
  stars: number;
}

// Trang chính của bé. Chức năng 2 sẽ thay phần giữa bằng bản đồ chặng.
export function KidHome() {
  const { session, loading, isAnonymous } = useSession();
  const [kid, setKid] = useState<KidInfo | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const userId = session?.user.id;

  useEffect(() => {
    if (!userId || !isAnonymous) return;
    let cancelled = false;
    (async () => {
      // RLS: máy bé chỉ đọc được đúng hồ sơ và tiến độ của mình.
      const { data, error: err } = await supabase
        .from('kids')
        .select('id,nickname,track')
        .maybeSingle();
      if (cancelled) return;
      if (err) return setError(friendlyError(err));
      if (!data) return setKid(null);
      const progress = await supabase.from('stage_progress').select('best_stars');
      if (cancelled) return;
      const stars = (progress.data ?? []).reduce((sum, r) => sum + r.best_stars, 0);
      setKid({ ...(data as Omit<KidInfo, 'stars'>), stars });
    })();
    return () => {
      cancelled = true;
    };
  }, [userId, isAnonymous]);

  if (loading) return <p className="page muted">Đang tải…</p>;

  if (session && !isAnonymous) {
    return (
      <main className="page">
        <p className="card muted">Máy này đang đăng nhập quản trị.</p>
        <Link
          to="/quan-tri"
          className="btn-candy"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            textDecoration: 'none',
          }}
        >
          Vào trang quản trị
        </Link>
      </main>
    );
  }

  if (!session || kid === null) {
    return (
      <main className="page" style={{ alignItems: 'center', textAlign: 'center' }}>
        <Mascot size={120} />
        <h1 style={{ margin: 0, fontFamily: 'var(--font-kid-title)' }}>Máy này chưa kích hoạt</h1>
        <p className="muted">Nhờ bố tạo mã QR trong trang quản trị rồi quét bằng camera nhé.</p>
        <Link
          to="/kich-hoat"
          className="btn-candy"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            textDecoration: 'none',
            padding: '0 24px',
          }}
        >
          Gõ mã kích hoạt
        </Link>
      </main>
    );
  }

  if (error)
    return (
      <main className="page">
        <p className="error">{error}</p>
      </main>
    );
  if (kid === undefined) return <p className="page muted">Đang tải…</p>;

  const count = stagesFor(kid.track).length;
  return (
    <main className="page">
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <Mascot size={56} />
        <div style={{ flex: 1 }}>
          <div className="muted">Chào con,</div>
          <h1 style={{ margin: 0, fontFamily: 'var(--font-kid-title)', fontSize: 26 }}>
            {kid.nickname}
          </h1>
        </div>
        <div
          className="card"
          style={{
            padding: '8px 14px',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            fontFamily: 'var(--font-kid-title)',
            fontWeight: 800,
            fontSize: 20,
          }}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M12 2l3 6.5 7 .8-5.2 4.8 1.5 7L12 17.6 5.7 21.1l1.5-7L2 9.3l7-.8z"
              fill="#FFB800"
            />
          </svg>
          <span aria-label={`${kid.stars} sao`}>{kid.stars}</span>
        </div>
      </div>
      <div className="card muted">
        Máy đã kích hoạt xong. Bản đồ {count} chặng sẽ có ở chức năng 2.
      </div>
    </main>
  );
}
