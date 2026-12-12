import { Link } from 'react-router-dom';
import { KidNav } from '../../components/KidNav';
import { Star } from '../../components/Star';
import { stagesFor } from '../../lib/content';
import { formatVnd, nextMilestone, stageStatuses } from '../../lib/scoring';
import type { KidData } from '../../lib/useKidData';
import './kid.css';

// Trang chính nhánh Teen: gọn, ít "trẻ con" hơn (mockup 10).
export function TeenHome({ kid }: { kid: KidData }) {
  const units = stagesFor('teen');
  const statuses = stageStatuses(
    units.map((u) => u.id),
    new Set(Object.keys(kid.best)),
  );
  const next = nextMilestone(kid.total, kid.milestones, kid.openedLevels);
  const unchosen = kid.claims.find((c) => c.status === 'cho_chon' || c.status === 'chon_lai');
  const todo = kid.claims.filter((c) => c.status === 'cho_chon' || c.status === 'chon_lai').length;

  return (
    <main className="page teen with-nav">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <div className="muted" style={{ fontSize: 13, fontWeight: 600 }}>
            Chào {kid.nickname}
          </div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>Học tiếp nào</h1>
        </div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            background: '#fff',
            border: '1px solid #e2ddf7',
            borderRadius: 12,
            padding: '8px 12px',
            fontWeight: 800,
          }}
        >
          <Star size={18} />
          <span aria-label={`${kid.total} sao`}>{kid.total}</span>
        </div>
      </div>

      {next && (
        <div className="t-gift">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontWeight: 700,
              fontSize: 15,
            }}
          >
            <span>Hộp quà tiếp theo · {formatVnd(next.value_vnd)}</span>
            <span style={{ color: '#d6d2f2', fontSize: 13 }}>
              {kid.total}/{next.stars_required}
            </span>
          </div>
          <div className="bar">
            <div style={{ width: `${Math.min(100, (kid.total / next.stars_required) * 100)}%` }} />
          </div>
          {next.ready ? (
            <Link
              to="/mo-qua"
              className="pill-btn"
              style={{
                background: 'var(--sun)',
                color: 'var(--teen-ink)',
                alignSelf: 'flex-start',
              }}
            >
              Mở hộp quà
            </Link>
          ) : (
            <div style={{ fontSize: 13, color: '#d6d2f2', fontWeight: 600 }}>
              Còn {next.missing} sao
            </div>
          )}
        </div>
      )}

      {unchosen && (
        <Link
          to={`/mo-qua?phieu=${unchosen.id}`}
          className="t-unit"
          style={{ border: '2px solid var(--coral)', fontWeight: 700 }}
        >
          {unchosen.status === 'chon_lai'
            ? 'Bố nhờ chọn lại quà – chạm để chọn'
            : 'Có hộp quà chưa chọn quà – chạm để chọn'}
        </Link>
      )}

      <h2 style={{ margin: '6px 0 0', fontSize: 17, fontWeight: 800 }}>Các chủ đề</h2>
      {units.map((u, i) => {
        const status = statuses[i].status;
        const best = kid.best[u.id];
        const body = (
          <>
            <div
              className="t-badge"
              style={
                status === 'locked'
                  ? { background: '#dcd7f0', color: '#55527a' }
                  : status === 'current'
                    ? { background: 'var(--teen)', color: '#fff' }
                    : { background: '#fff3cf', color: 'var(--teen-ink)' }
              }
            >
              {i + 1}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  fontWeight: 800,
                  fontSize: 15,
                  color: status === 'locked' ? '#55527a' : undefined,
                }}
              >
                {u.title}
              </div>
              <div className="muted" style={{ fontSize: 12, fontWeight: 600 }}>
                {u.titleVi}
              </div>
            </div>
            <span
              style={{
                fontSize: 13,
                fontWeight: 800,
                color: status === 'locked' ? '#55527a' : 'var(--teen)',
              }}
            >
              {status === 'locked'
                ? 'Khóa'
                : status === 'current'
                  ? 'Bắt đầu'
                  : `${best}/${u.questions.length * 3}`}
            </span>
          </>
        );
        return status === 'locked' ? (
          <div key={u.id} className="t-unit locked">
            {body}
          </div>
        ) : (
          <Link key={u.id} to={`/choi/${u.id}`} className={`t-unit ${status}`}>
            {body}
          </Link>
        );
      })}
      <KidNav badge={todo + (next?.ready ? 1 : 0)} />
    </main>
  );
}
