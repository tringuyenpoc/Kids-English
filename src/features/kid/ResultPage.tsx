import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { GiftBox } from '../../components/GiftBox';
import { Star } from '../../components/Star';
import { stages } from '../../lib/content';
import { formatVnd, nextMilestone, stageRating, stageSummary } from '../../lib/scoring';
import { friendlyError, supabase } from '../../lib/supabase';
import { useKidData } from '../../lib/useKidData';
import { addPending, removePending } from '../../lib/pendingResults';
import type { PlayResult } from './PlayPage';
import './kid.css';

interface ServerResult {
  stage_stars: number;
  stage_best: number;
  gained: number;
  total: number;
}

// Màn kết quả: nộp kết quả lên server (server tự kiểm tra và tính sao mới), rồi hiển thị.
export function ResultPage() {
  const location = useLocation();
  const result = location.state as PlayResult | null;
  if (!result?.stageId) return <Navigate to="/" replace />;
  return <Result result={result} />;
}

function Result({ result }: { result: PlayResult }) {
  const { state } = useKidData();
  const [server, setServer] = useState<ServerResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const sentRef = useRef(false);
  const stage = stages.find((s) => s.id === result.stageId)!;
  const summary = stageSummary(result.stars);

  // Mã riêng cho lượt chơi này, để giữ lại trên máy nếu chưa lưu được (không lưu trùng).
  const [resultId] = useState(() => `${result.stageId}-${Date.now()}`);

  const send = useCallback(async () => {
    setSending(true);
    setError(null);
    const { data, error: err } = await supabase.rpc('submit_stage', {
      p_stage_id: result.stageId,
      p_stars: result.stars,
      p_durations: result.durations,
    });
    setSending(false);
    if (err) {
      // Không để bé mất công: giữ kết quả trên máy, app tự lưu lại lần mở sau.
      addPending({ id: resultId, ...result, savedAt: new Date().toISOString() });
      setError(`${friendlyError(err)} Kết quả đã được giữ trên máy, app sẽ tự lưu khi có thể.`);
    } else {
      removePending(resultId);
      setServer(data as ServerResult);
    }
  }, [result, resultId]);

  useEffect(() => {
    // Chỉ nộp 1 lần (React StrictMode chạy effect 2 lần khi phát triển).
    if (sentRef.current) return;
    sentRef.current = true;
    void send();
  }, [send]);

  const next =
    server && state.kind === 'ready'
      ? nextMilestone(server.total, state.data.milestones, state.data.openedLevels)
      : null;
  const rating = stageRating(summary.total, summary.max);

  return (
    <main className={stage.track === 'teen' ? 'page result teen-result' : 'page result'}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontWeight: 800 }}>{stage.title}</div>
        <h1
          style={{ margin: 0, fontFamily: 'var(--font-kid-title)', fontSize: 34, lineHeight: 1.1 }}
        >
          {summary.correct >= result.stars.length * 0.7 ? 'Giỏi quá!' : 'Cố lên nào!'}
        </h1>
      </div>

      <div
        style={{ display: 'flex', justifyContent: 'center', alignItems: 'flex-end', gap: 6 }}
        aria-label={`${rating} trên 3 sao`}
      >
        <Star size={72} filled={rating >= 1} />
        <span style={{ marginBottom: 8 }}>
          <Star size={96} filled={rating >= 2} />
        </span>
        <Star size={72} filled={rating >= 3} />
      </div>

      <div className="stat-grid">
        <div className="stat">
          <b>
            {summary.correct}/{result.stars.length}
          </b>
          <span className="muted" style={{ fontSize: 13 }}>
            câu đúng
          </span>
        </div>
        <div className="stat">
          <b>
            {summary.total}/{summary.max}
          </b>
          <span className="muted" style={{ fontSize: 13 }}>
            sao chặng này
          </span>
        </div>
        <div className="stat" style={{ background: 'var(--sun)' }}>
          <b>{server ? `+${server.gained}` : '…'}</b>
          <span style={{ fontSize: 13, fontWeight: 700 }}>sao mới</span>
        </div>
      </div>

      <div
        className="card"
        style={{ display: 'flex', flexDirection: 'column', gap: 8, color: 'var(--ink)' }}
      >
        <div className="muted" style={{ fontSize: 14 }}>
          Sao từng câu
        </div>
        <div className="q-grid">
          {result.stars.map((n, i) => (
            <div
              key={i}
              className="q-cell"
              style={{
                background: n === 3 ? '#FFC83D' : n === 0 ? '#FDE3E0' : '#FFF3CF',
                color: n === 0 ? '#B3362B' : '#1F2A44',
              }}
            >
              {n}
            </div>
          ))}
        </div>
        {server && server.gained === 0 && (
          <div className="muted" style={{ fontSize: 13 }}>
            Lần trước con được {server.stage_best} sao, lần này chưa vượt nên chưa cộng thêm.
          </div>
        )}
      </div>

      {sending && <div className="card muted">Đang lưu kết quả…</div>}
      {error && (
        <div
          className="card"
          style={{ color: 'var(--ink)', display: 'flex', flexDirection: 'column', gap: 10 }}
        >
          <p className="error" style={{ margin: 0 }}>
            {error}
          </p>
          <button className="pill-btn" onClick={() => void send()}>
            Lưu lại kết quả
          </button>
        </div>
      )}

      {server && next && (
        <div
          className="card"
          style={{
            color: 'var(--ink)',
            display: 'flex',
            gap: 12,
            alignItems: 'center',
            border: next.ready ? '4px solid var(--sun)' : undefined,
          }}
        >
          <GiftBox size={56} />
          <div>
            <div style={{ fontFamily: 'var(--font-kid-title)', fontSize: 20, fontWeight: 800 }}>
              Con đã có {server.total} sao!
            </div>
            <div className="muted" style={{ fontSize: 14 }}>
              {next.ready
                ? `Đủ mốc ${next.stars_required} sao để mở hộp ${formatVnd(next.value_vnd)}`
                : `Còn ${next.stars_required - server.total} sao nữa để mở hộp ${formatVnd(next.value_vnd)}`}
            </div>
            {next.ready && (
              <Link to="/mo-qua" className="pill-btn" style={{ marginTop: 8 }}>
                Mở hộp quà
              </Link>
            )}
          </div>
        </div>
      )}

      <div style={{ display: 'flex', gap: 10, marginTop: 'auto' }}>
        <Link
          to={`/choi/${stage.id}`}
          className="pill-btn"
          style={{
            flex: 1,
            background: 'transparent',
            color: '#fff',
            border: '2px solid #DCE7FF',
            boxShadow: 'none',
          }}
        >
          Chơi lại
        </Link>
        <Link
          to="/"
          className="pill-btn"
          style={{ flex: 1, background: '#fff', boxShadow: 'none' }}
        >
          Về bản đồ
        </Link>
      </div>
    </main>
  );
}
