import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { GiftBox } from '../../components/GiftBox';
import { KidNav } from '../../components/KidNav';
import { formatVnd, nextMilestone } from '../../lib/scoring';
import { supabase } from '../../lib/supabase';
import { useKidData, type Claim } from '../../lib/useKidData';
import './kid.css';

// "Quà của con": hộp đang chờ mở, phiếu chưa chọn quà, quà đang chuẩn bị, quà đã nhận.
export function MyGiftsPage() {
  const { state } = useKidData();
  const [fits, setFits] = useState<Record<string, boolean>>({});
  const [giftNames, setGiftNames] = useState<Record<string, string>>({});

  const ready = state.kind === 'ready';
  useEffect(() => {
    if (!ready) return;
    supabase.rpc('claim_queue').then(({ data }) => {
      const map: Record<string, boolean> = {};
      for (const r of (data ?? []) as { claim_id: string; fits_this_week: boolean }[])
        map[r.claim_id] = r.fits_this_week;
      setFits(map);
    });
    supabase
      .from('gift_catalog')
      .select('id,name')
      .then(({ data }) =>
        setGiftNames(Object.fromEntries((data ?? []).map((g) => [g.id, g.name]))),
      );
  }, [ready]);

  if (state.kind === 'loading') return <p className="page muted">Đang tải…</p>;
  if (state.kind !== 'ready') return <Navigate to="/" replace />;

  const kid = state.data;
  const next = nextMilestone(kid.total, kid.milestones, kid.openedLevels);
  const todo = kid.claims.filter((c) => c.status === 'cho_chon' || c.status === 'chon_lai').length;

  return (
    <main className="page with-nav">
      <h1 style={{ margin: 0, fontFamily: 'var(--font-kid-title)', fontSize: 28 }}>Quà của con</h1>

      {next?.ready ? (
        <Link
          to="/mo-qua"
          className="gift-card"
          style={{ textDecoration: 'none', color: 'var(--ink)', border: '4px solid var(--sun)' }}
        >
          <GiftBox size={64} />
          <div style={{ flex: 1 }}>
            <div style={{ fontFamily: 'var(--font-kid-title)', fontSize: 20, fontWeight: 800 }}>
              Có hộp quà chờ con mở!
            </div>
            <div className="muted">Hộp {formatVnd(next.value_vnd)} · chạm để mở</div>
          </div>
        </Link>
      ) : next ? (
        <div className="gift-card">
          <GiftBox size={56} />
          <div className="muted" style={{ flex: 1 }}>
            Còn {next.missing} sao nữa để mở hộp {formatVnd(next.value_vnd)}.
          </div>
        </div>
      ) : (
        <div className="card muted">Con đã mở hết các hộp quà hiện có. Giỏi quá!</div>
      )}

      {kid.claims.length === 0 && (
        <div className="card muted">Con chưa có phiếu quà nào. Học để tích sao nhé!</div>
      )}

      {kid.claims.map((c) => (
        <ClaimCard
          key={c.id}
          claim={c}
          fits={fits[c.id]}
          giftName={c.gift_id ? giftNames[c.gift_id] : undefined}
        />
      ))}

      <KidNav badge={todo + (next?.ready ? 1 : 0)} />
    </main>
  );
}

function ClaimCard({ claim, fits, giftName }: { claim: Claim; fits?: boolean; giftName?: string }) {
  const what =
    claim.choice === 'cash'
      ? 'Tiền mặt'
      : claim.choice === 'gift'
        ? (giftName ?? 'Quà trong danh sách')
        : claim.choice === 'custom'
          ? `Con tự viết: “${claim.custom_text}”`
          : 'Chưa chọn quà';

  const status = {
    cho_chon: { text: 'Chưa chọn quà', bg: '#FDE3E0', color: '#B3362B' },
    chon_lai: { text: 'Bố nhờ con chọn lại', bg: '#FDE3E0', color: '#B3362B' },
    cho_duyet:
      fits === false
        ? { text: 'Quà sẽ đến tuần sau', bg: '#FFF3CF', color: '#7A5200' }
        : { text: 'Bố đang chuẩn bị quà', bg: '#E3EDFF', color: '#1D4FB8' },
    da_trao: { text: 'Đã nhận quà', bg: '#DDF5E6', color: '#1F7A44' },
  }[claim.status];

  return (
    <div className="claim">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <span style={{ fontWeight: 800 }}>Hộp mốc {claim.milestone_level}</span>
        <span style={{ fontFamily: 'var(--font-kid-title)', fontWeight: 800, fontSize: 18 }}>
          {formatVnd(claim.value_vnd)}
        </span>
      </div>
      <div style={{ fontWeight: 700 }}>{what}</div>
      {claim.status === 'chon_lai' && claim.admin_note && (
        <div className="muted">Bố nhắn: “{claim.admin_note}”</div>
      )}
      <span className="status" style={{ background: status.bg, color: status.color }}>
        {status.text}
      </span>
      {(claim.status === 'cho_chon' || claim.status === 'chon_lai') && (
        <Link to={`/mo-qua?phieu=${claim.id}`} className="pill-btn">
          Chọn quà
        </Link>
      )}
    </div>
  );
}
