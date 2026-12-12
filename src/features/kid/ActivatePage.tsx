import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Mascot } from '../../components/Mascot';
import { normalizeCode } from '../../lib/activation';
import { friendlyError, supabase } from '../../lib/supabase';
import { useSession } from '../../lib/session';

interface ClaimedKid {
  nickname: string;
  track: 'be' | 'teen';
}

// Màn kích hoạt máy bé: mở từ QR (#/kich-hoat?ma=XXXXXXXX) hoặc gõ mã bằng tay.
export function ActivatePage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { session, loading, isAnonymous } = useSession();
  const [codeInput, setCodeInput] = useState(params.get('ma') ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [kid, setKid] = useState<ClaimedKid | null>(null);

  async function activate(e?: FormEvent) {
    e?.preventDefault();
    const code = normalizeCode(codeInput);
    if (!code) {
      setError('Mã gồm 8 ký tự, ví dụ ABCD2345.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      if (!session) {
        const { error: signInError } = await supabase.auth.signInAnonymously();
        if (signInError) throw signInError;
      }
      const { data, error: claimError } = await supabase.rpc('claim_kid', { p_code: code });
      if (claimError) throw claimError;
      const result = data as ClaimedKid & { error?: string };
      if (result.error) throw new Error(result.error);
      setKid(result);
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <p className="page muted">Đang tải…</p>;

  // Máy đang đăng nhập quản trị: không cho biến thành máy bé để khỏi mất phiên quản trị.
  if (session && !isAnonymous) {
    return (
      <main className="page" style={{ textAlign: 'center', alignItems: 'center' }}>
        <Mascot size={96} />
        <p className="error">
          Máy này đang đăng nhập quản trị. Muốn dùng làm máy của bé, hãy đăng xuất quản trị trước.
        </p>
        <button
          className="btn-candy"
          style={{ padding: '0 24px' }}
          onClick={() => supabase.auth.signOut()}
        >
          Đăng xuất quản trị
        </button>
        <Link to="/quan-tri" className="muted">
          Quay lại trang quản trị
        </Link>
      </main>
    );
  }

  if (kid) {
    return (
      <main className="page">
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 8,
            textAlign: 'center',
          }}
        >
          <Mascot size={120} happy />
          <div className="muted">Máy này là của</div>
          <h1 style={{ margin: 0, fontFamily: 'var(--font-kid-title)', fontSize: 36 }}>
            {kid.nickname}
          </h1>
          <div className="muted">Nhánh {kid.track === 'teen' ? 'Teen' : 'Bé'} · đã kích hoạt</div>
        </div>
        <button className="btn-candy" onClick={() => navigate('/', { replace: true })}>
          Đúng rồi, bắt đầu học!
        </button>
        <InstallGuide />
      </main>
    );
  }

  return (
    <main className="page">
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 8,
          textAlign: 'center',
        }}
      >
        <Mascot size={120} />
        <h1 style={{ margin: 0, fontFamily: 'var(--font-kid-title)', fontSize: 30 }}>
          Kích hoạt máy của con
        </h1>
        <div className="muted">Nhờ bố quét mã QR, hoặc gõ mã 8 ký tự vào đây</div>
      </div>
      <form
        className="card"
        onSubmit={activate}
        style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
      >
        <label style={{ fontWeight: 800 }} htmlFor="code">
          Mã kích hoạt
        </label>
        <input
          id="code"
          value={codeInput}
          onChange={(e) => setCodeInput(e.target.value)}
          autoCapitalize="characters"
          autoComplete="one-time-code"
          maxLength={12}
          placeholder="ABCD2345"
          style={{
            minHeight: 56,
            border: '2px solid #c9ddf0',
            borderRadius: 14,
            padding: '0 14px',
            font: 'inherit',
            fontSize: 24,
            fontWeight: 800,
            letterSpacing: '.12em',
            textAlign: 'center',
          }}
        />
        {error && (
          <p className="error" style={{ margin: 0 }}>
            {error}
          </p>
        )}
        <button className="btn-candy" type="submit" disabled={busy}>
          {busy ? 'Đang kích hoạt…' : 'Kích hoạt'}
        </button>
      </form>
    </main>
  );
}

function InstallGuide() {
  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ fontFamily: 'var(--font-kid-title)', fontSize: 19, fontWeight: 800 }}>
        Đưa app ra màn hình chính
      </div>
      <div style={{ fontSize: 15, fontWeight: 700, lineHeight: 1.45 }}>
        <b>iPhone:</b> mở bằng Safari, bấm nút Chia sẻ rồi chọn “Thêm vào Màn hình chính”.
      </div>
      <div style={{ fontSize: 15, fontWeight: 700, lineHeight: 1.45 }}>
        <b>Android:</b> mở bằng Chrome, bấm menu ⋮ rồi chọn “Thêm vào màn hình chính” hoặc “Cài đặt
        ứng dụng”.
      </div>
      <div className="muted" style={{ fontSize: 13 }}>
        Tên nút có thể hơi khác tùy phiên bản điện thoại. Bố mẹ làm giúp bước này một lần là xong.
      </div>
    </div>
  );
}
