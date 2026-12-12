import { useEffect, useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { GiftBox } from '../../components/GiftBox';
import { Mascot } from '../../components/Mascot';
import { formatVnd } from '../../lib/scoring';
import { friendlyError, supabase } from '../../lib/supabase';
import { useKidData, type Claim } from '../../lib/useKidData';
import './kid.css';

interface Gift {
  id: string;
  name: string;
  value_vnd: number;
}

type Pick = { kind: 'cash' } | { kind: 'gift'; gift: Gift } | { kind: 'custom' };

// Mở hộp quà (#/mo-qua) hoặc chọn quà cho phiếu có sẵn (#/mo-qua?phieu=<id>).
export function GiftPage() {
  const [params] = useSearchParams();
  const claimId = params.get('phieu');
  const { state } = useKidData();

  if (state.kind === 'loading') return <p className="page muted">Đang tải…</p>;
  if (state.kind !== 'ready') return <Navigate to="/" replace />;

  if (claimId) {
    const claim = state.data.claims.find((c) => c.id === claimId);
    if (!claim || !['cho_chon', 'chon_lai'].includes(claim.status))
      return <Navigate to="/qua" replace />;
    return <ChooseGift claim={claim} />;
  }
  return <OpenBox />;
}

function OpenBox() {
  const [claim, setClaim] = useState<Claim | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function open() {
    if (busy) return;
    setBusy(true);
    setError(null);
    const { data, error: err } = await supabase.rpc('open_box');
    setBusy(false);
    if (err) setError(friendlyError(err));
    else setClaim(data as Claim);
  }

  if (claim) return <ChooseGift claim={claim} justOpened />;

  return (
    <main
      className="page gift-page"
      style={{ alignItems: 'center', textAlign: 'center', justifyContent: 'center' }}
    >
      <h1 style={{ margin: 0, fontFamily: 'var(--font-kid-title)', fontSize: 32 }}>
        Hộp quà của con!
      </h1>
      <button className="box-btn" onClick={open} disabled={busy} aria-label="Mở hộp quà">
        <GiftBox size={220} />
      </button>
      <div style={{ fontSize: 18, fontWeight: 800 }}>
        {busy ? 'Đang mở…' : 'Chạm vào hộp để mở'}
      </div>
      {error && <p className="error">{error}</p>}
      <Link to="/" className="muted">
        Để sau
      </Link>
    </main>
  );
}

function ChooseGift({ claim, justOpened = false }: { claim: Claim; justOpened?: boolean }) {
  const [gifts, setGifts] = useState<Gift[]>([]);
  const [pick, setPick] = useState<Pick>({ kind: 'cash' });
  const [wish, setWish] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<string | null>(null);

  useEffect(() => {
    supabase
      .from('gift_catalog')
      .select('id,name,value_vnd')
      .eq('active', true)
      .lte('value_vnd', claim.value_vnd)
      .order('value_vnd', { ascending: false })
      .then(({ data }) => setGifts((data ?? []) as Gift[]));
  }, [claim.value_vnd]);

  async function send() {
    const text = wish.trim();
    if (pick.kind === 'custom' && (text.length < 1 || text.length > 100)) {
      setError('Con viết điều con muốn (tối đa 100 chữ) nhé.');
      return;
    }
    setBusy(true);
    setError(null);
    const { error: err } = await supabase.rpc('choose_reward', {
      p_claim: claim.id,
      p_choice: pick.kind,
      p_gift: pick.kind === 'gift' ? pick.gift.id : null,
      p_custom: pick.kind === 'custom' ? text : null,
    });
    setBusy(false);
    if (err) setError(friendlyError(err));
    else
      setSent(
        pick.kind === 'cash'
          ? `tiền mặt ${formatVnd(claim.value_vnd)}`
          : pick.kind === 'gift'
            ? pick.gift.name
            : `“${text}”`,
      );
  }

  if (sent) {
    return (
      <main
        className="page gift-page"
        style={{ alignItems: 'center', textAlign: 'center', justifyContent: 'center' }}
      >
        <Mascot size={140} happy />
        <h1 style={{ margin: 0, fontFamily: 'var(--font-kid-title)', fontSize: 30 }}>
          Đã gửi cho bố rồi!
        </h1>
        <div style={{ fontSize: 17, fontWeight: 700, maxWidth: 320 }} className="muted">
          Con chọn: {sent}. Bố sẽ chuẩn bị quà cho con.
        </div>
        <Link to="/qua" className="pill-btn">
          Xem quà của con
        </Link>
        <Link to="/" className="muted">
          Học tiếp
        </Link>
      </main>
    );
  }

  const selected = (k: string) => (pick.kind === 'gift' ? `gift:${pick.gift.id}` : pick.kind) === k;

  return (
    <main className="page gift-page" style={{ gap: 12 }}>
      <Link to="/" className="muted" style={{ fontWeight: 800 }}>
        ‹ Bản đồ
      </Link>
      <div style={{ textAlign: 'center' }}>
        <div className="muted">
          {justOpened ? 'Trong hộp có' : `Hộp quà mốc ${claim.milestone_level}`}
        </div>
        <h1
          style={{ margin: 0, fontFamily: 'var(--font-kid-title)', fontSize: 40, lineHeight: 1.1 }}
        >
          {formatVnd(claim.value_vnd)}
        </h1>
        <div className="muted">Con muốn nhận gì?</div>
      </div>

      {claim.status === 'chon_lai' && (
        <div className="card" style={{ fontWeight: 700 }}>
          Bố nhờ con chọn lại{claim.admin_note ? `: “${claim.admin_note}”` : '.'}
        </div>
      )}

      <button
        className={`choice ${selected('cash') ? 'on' : ''}`}
        onClick={() => setPick({ kind: 'cash' })}
      >
        <span className="choice-name">Tiền mặt</span>
        <span className="muted">{formatVnd(claim.value_vnd)}</span>
      </button>
      {gifts.map((g) => (
        <button
          key={g.id}
          className={`choice ${selected(`gift:${g.id}`) ? 'on' : ''}`}
          onClick={() => setPick({ kind: 'gift', gift: g })}
        >
          <span className="choice-name">{g.name}</span>
          <span className="muted">{formatVnd(g.value_vnd)}</span>
        </button>
      ))}
      <div
        className={`choice ${selected('custom') ? 'on' : ''}`}
        style={{ flexDirection: 'column', alignItems: 'stretch' }}
      >
        <label htmlFor="wish" style={{ fontWeight: 800 }}>
          Hoặc con tự viết điều con muốn
        </label>
        <input
          id="wish"
          value={wish}
          maxLength={100}
          onFocus={() => setPick({ kind: 'custom' })}
          onChange={(e) => {
            setWish(e.target.value);
            setPick({ kind: 'custom' });
          }}
          placeholder="Ví dụ: hộp bút chì màu mới"
          style={{
            minHeight: 44,
            border: '2px solid #c9ddf0',
            borderRadius: 12,
            padding: '0 12px',
            font: 'inherit',
            fontSize: 16,
          }}
        />
        <div className="muted" style={{ fontSize: 13 }}>
          Bố sẽ xem và trả lời con
        </div>
      </div>

      {error && <p className="error">{error}</p>}
      <button className="btn-candy" onClick={send} disabled={busy}>
        {busy ? 'Đang gửi…' : 'Gửi cho bố'}
      </button>
    </main>
  );
}
