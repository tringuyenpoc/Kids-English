import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { flushPending, readPending } from '../../lib/pendingResults';
import { supabase } from '../../lib/supabase';
import { Mascot } from '../../components/Mascot';
import { Star } from '../../components/Star';
import { stagesFor } from '../../lib/content';
import { formatVnd, nextMilestone, stageRating, stageStatuses } from '../../lib/scoring';
import { useKidData, type KidData } from '../../lib/useKidData';
import { GiftBox } from '../../components/GiftBox';
import { KidNav } from '../../components/KidNav';
import { TeenHome } from './TeenHome';
import './kid.css';

// Trang chính của bé: chào, tổng sao, tiến độ hộp quà, bản đồ chặng.
export function KidHome() {
  const { state, reload } = useKidData();
  const [resent, setResent] = useState(0);
  const online = state.kind === 'ready' && !state.offline;

  // Gửi bù các lượt chơi trước đó chưa lưu được (mất mạng, chặng mới chưa khai báo…).
  useEffect(() => {
    if (!online || readPending().length === 0) return;
    let cancelled = false;
    flushPending(async (p) => {
      const { error } = await supabase.rpc('submit_stage', {
        p_stage_id: p.stageId,
        p_stars: p.stars,
        p_durations: p.durations,
      });
      return !error;
    }).then((n) => {
      if (cancelled || n === 0) return;
      setResent(n);
      reload();
    });
    return () => {
      cancelled = true;
    };
  }, [online, reload]);

  if (state.kind === 'loading') return <p className="page muted">Đang tải…</p>;
  if (state.kind === 'error')
    return (
      <main className="page">
        <p className="error">{state.message}</p>
      </main>
    );

  if (state.kind === 'admin') {
    return (
      <main className="page">
        <p className="card muted">Máy này đang đăng nhập quản trị.</p>
        <Link to="/quan-tri" className="pill-btn">
          Vào trang quản trị
        </Link>
      </main>
    );
  }

  if (state.kind === 'no-session' || state.kind === 'not-activated') {
    return (
      <main className="page" style={{ alignItems: 'center', textAlign: 'center' }}>
        <Mascot size={120} />
        <h1 style={{ margin: 0, fontFamily: 'var(--font-kid-title)' }}>Máy này chưa kích hoạt</h1>
        <p className="muted">Nhờ bố tạo mã QR trong trang quản trị rồi quét bằng camera nhé.</p>
        <Link to="/kich-hoat" className="pill-btn">
          Gõ mã kích hoạt
        </Link>
      </main>
    );
  }

  return (
    <>
      {resent > 0 && (
        <div className="offline-banner" role="status" style={{ background: 'var(--ok)' }}>
          Đã lưu bù {resent} lượt chơi trước đó. Sao đã được cộng!
        </div>
      )}
      {state.offline && (
        <div className="offline-banner" role="status">
          Đang không có mạng – vẫn học được, kết quả sẽ lưu khi có mạng lại.
        </div>
      )}
      {state.data.track === 'teen' ? <TeenHome kid={state.data} /> : <StageMap kid={state.data} />}
    </>
  );
}

const LOOK = {
  done: { bg: '#2763D8', ring: '#5C8EF5', shadow: '#1D4FB8', num: '#fff' },
  current: { bg: '#FFC83D', ring: '#fff', shadow: '#D9A21E', num: '#1F2A44' },
  locked: { bg: '#D5E1EE', ring: '#E3EDF7', shadow: '#B8C7D8', num: '#4F5F7E' },
} as const;

function StageMap({ kid }: { kid: KidData }) {
  const stages = stagesFor(kid.track);
  const statuses = stageStatuses(
    stages.map((s) => s.id),
    new Set(Object.keys(kid.best)),
  );
  const next = nextMilestone(kid.total, kid.milestones, kid.openedLevels);
  const unchosen = kid.claims.find((c) => c.status === 'cho_chon' || c.status === 'chon_lai');
  const todo = kid.claims.filter((c) => c.status === 'cho_chon' || c.status === 'chon_lai').length;

  return (
    <main className="page with-nav">
      <div className="kid-top">
        <Mascot size={48} />
        <div style={{ flex: 1 }}>
          <div className="muted" style={{ fontSize: 14 }}>
            Chào con,
          </div>
          <h1>{kid.nickname}</h1>
        </div>
        <div className="star-pill">
          <Star size={22} />
          <span aria-label={`${kid.total} sao`}>{kid.total}</span>
        </div>
      </div>

      {next && (
        <div className="gift-card">
          <GiftBox size={60} />
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ fontFamily: 'var(--font-kid-title)', fontSize: 18, fontWeight: 800 }}>
              {next.ready ? 'Con đủ sao mở hộp quà rồi!' : 'Hộp quà tiếp theo'}
            </div>
            <div className="bar">
              <div
                style={{ width: `${Math.min(100, (kid.total / next.stars_required) * 100)}%` }}
              />
            </div>
            <div className="muted" style={{ fontSize: 14 }}>
              {next.ready
                ? `Hộp ${formatVnd(next.value_vnd)} đang chờ con`
                : `${kid.total} / ${next.stars_required} sao · còn ${next.missing} sao để mở hộp ${formatVnd(next.value_vnd)}`}
            </div>
            {next.ready && (
              <Link to="/mo-qua" className="pill-btn" style={{ alignSelf: 'flex-start' }}>
                Mở hộp quà
              </Link>
            )}
          </div>
        </div>
      )}

      {unchosen && (
        <Link
          to={`/mo-qua?phieu=${unchosen.id}`}
          className="card"
          style={{
            textDecoration: 'none',
            color: 'var(--ink)',
            fontWeight: 800,
            border: '3px solid var(--coral)',
          }}
        >
          {unchosen.status === 'chon_lai'
            ? 'Bố nhờ con chọn lại quà. Chạm để chọn nhé!'
            : 'Con có hộp quà chưa chọn quà. Chạm để chọn nhé!'}
        </Link>
      )}

      {kid.track === 'teen' ? (
        <div className="card muted">Bài học nhánh Teen sẽ có ở bản cập nhật sau.</div>
      ) : (
        <>
          <h2 style={{ margin: '8px 0 0', fontFamily: 'var(--font-kid-title)', fontSize: 26 }}>
            Hành trình của con
          </h2>
          <div className="map">
            {stages.map((stage, i) => {
              const status = statuses[i].status;
              const left = i % 2 === 0;
              const rating = stageRating(kid.best[stage.id] ?? 0, stage.questions.length * 3);
              const look = LOOK[status];
              return (
                <div
                  key={stage.id}
                  className="map-row"
                  style={{ justifyContent: left ? 'flex-start' : 'flex-end' }}
                >
                  <div className="map-node" style={{ flexDirection: left ? 'row' : 'row-reverse' }}>
                    <div
                      className="map-circle"
                      style={{
                        background: look.bg,
                        borderColor: look.ring,
                        color: look.num,
                        boxShadow: `0 4px 0 ${look.shadow}`,
                      }}
                    >
                      {i + 1}
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 2,
                        alignItems: left ? 'flex-start' : 'flex-end',
                      }}
                    >
                      <div
                        className="map-title"
                        style={{ color: status === 'locked' ? '#4F5F7E' : 'var(--ink)' }}
                      >
                        {stage.title}
                      </div>
                      <div style={{ display: 'flex', gap: 2 }} aria-label={`${rating} trên 3 sao`}>
                        {[0, 1, 2].map((k) => (
                          <Star key={k} filled={k < rating} />
                        ))}
                      </div>
                      {status !== 'locked' && (
                        <Link
                          to={`/choi/${stage.id}`}
                          className="pill-btn"
                          style={{ marginTop: 4, minHeight: 40 }}
                        >
                          {status === 'done' ? 'Chơi lại' : 'Chơi'}
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          <p className="muted" style={{ fontSize: 11, textAlign: 'center', marginTop: 16 }}>
            Hình minh họa: Twemoji, CC-BY 4.0
          </p>
        </>
      )}
      <KidNav badge={todo + (next?.ready ? 1 : 0)} />
    </main>
  );
}
