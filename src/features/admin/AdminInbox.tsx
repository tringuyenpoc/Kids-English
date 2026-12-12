import { useCallback, useEffect, useState } from 'react';
import { formatVnd } from '../../lib/scoring';
import { friendlyError, supabase } from '../../lib/supabase';
import type { Claim } from '../../lib/useKidData';

interface Budget {
  cap: number;
  spent: number;
  week_start: string;
}

interface Row extends Claim {
  kid_id: string;
}

// Hộp thư của bố: phiếu chờ trao theo thứ tự, ngân sách tuần, quà đã trao tuần này.
export function AdminInbox({ onChanged }: { onChanged?: () => void }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [kids, setKids] = useState<Record<string, string>>({});
  const [gifts, setGifts] = useState<Record<string, string>>({});
  const [fits, setFits] = useState<Record<string, boolean>>({});
  const [budget, setBudget] = useState<Budget | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [note, setNote] = useState('');

  const load = useCallback(async () => {
    const [c, k, g, b, q] = await Promise.all([
      supabase
        .from('reward_claims')
        .select(
          'id,kid_id,milestone_level,value_vnd,status,choice,gift_id,custom_text,admin_note,created_at,delivered_at',
        )
        .order('created_at'),
      supabase.from('kids').select('id,nickname'),
      supabase.from('gift_catalog').select('id,name'),
      supabase.rpc('admin_week_budget'),
      supabase.rpc('claim_queue'),
    ]);
    const err = c.error ?? k.error ?? g.error ?? b.error ?? q.error;
    if (err) {
      setError(friendlyError(err));
    } else {
      setRows(c.data as Row[]);
      setKids(Object.fromEntries((k.data ?? []).map((x) => [x.id, x.nickname])));
      setGifts(Object.fromEntries((g.data ?? []).map((x) => [x.id, x.name])));
      setBudget(b.data as Budget);
      setFits(
        Object.fromEntries(
          ((q.data ?? []) as { claim_id: string; fits_this_week: boolean }[]).map((r) => [
            r.claim_id,
            r.fits_this_week,
          ]),
        ),
      );
      setError(null);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  async function deliver(row: Row) {
    if (!window.confirm(`Xác nhận đã trao ${formatVnd(row.value_vnd)} cho ${kids[row.kid_id]}?`))
      return;
    setBusyId(row.id);
    const { error: err } = await supabase.rpc('admin_mark_delivered', { p_claim: row.id });
    setBusyId(null);
    if (err) setError(friendlyError(err));
    await load();
    onChanged?.();
  }

  async function reject(row: Row) {
    setBusyId(row.id);
    const { error: err } = await supabase.rpc('admin_reject_choice', {
      p_claim: row.id,
      p_note: note.trim() || null,
    });
    setBusyId(null);
    setRejecting(null);
    setNote('');
    if (err) setError(friendlyError(err));
    await load();
    onChanged?.();
  }

  const describe = (r: Row) =>
    r.choice === 'cash'
      ? 'Tiền mặt'
      : r.choice === 'gift'
        ? (gifts[r.gift_id ?? ''] ?? 'Quà trong danh sách')
        : r.choice === 'custom'
          ? `Con tự viết: “${r.custom_text}”`
          : '—';

  const pending = rows.filter((r) => r.status === 'cho_duyet');
  const waitingKid = rows.filter((r) => r.status === 'cho_chon' || r.status === 'chon_lai');
  const weekStart = budget ? new Date(budget.week_start) : null;
  const deliveredThisWeek = rows.filter(
    (r) =>
      r.status === 'da_trao' &&
      weekStart &&
      r.delivered_at &&
      new Date(r.delivered_at) >= weekStart,
  );

  return (
    <main className="admin-main">
      <h1>Hộp thư của bố</h1>
      {error && <p className="error">{error}</p>}
      {loading && <p className="muted">Đang tải…</p>}

      {budget && (
        <div className="admin-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div className="admin-row" style={{ fontWeight: 800 }}>
            <span>Ngân sách tuần (cả nhà)</span>
            <span>
              {formatVnd(budget.spent)} / {formatVnd(budget.cap)}
            </span>
          </div>
          <div
            className="bar"
            style={{ height: 12, background: '#E3EDF7', borderRadius: 999, overflow: 'hidden' }}
          >
            <div
              style={{
                width: `${Math.min(100, (budget.spent / budget.cap) * 100)}%`,
                height: '100%',
                background: 'var(--blue)',
              }}
            />
          </div>
          <div className="muted" style={{ fontSize: 13 }}>
            Còn {formatVnd(Math.max(0, budget.cap - budget.spent))} cho tuần này (tuần tính từ thứ
            Hai)
          </div>
        </div>
      )}

      <div className="muted" style={{ fontWeight: 800 }}>
        Chờ trao ({pending.length}) – theo thứ tự mở hộp
      </div>
      {!loading && pending.length === 0 && (
        <div className="admin-card muted">Không có phiếu nào đang chờ.</div>
      )}
      {pending.map((r) => {
        const ok = fits[r.id] !== false;
        return (
          <div
            key={r.id}
            className="admin-card"
            style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
          >
            <div className="admin-row">
              <strong>
                {kids[r.kid_id] ?? 'Bé'} · Mốc {r.milestone_level}
              </strong>
              <strong>{formatVnd(r.value_vnd)}</strong>
            </div>
            <div style={{ fontWeight: 700 }}>{describe(r)}</div>
            <div style={{ fontSize: 13, fontWeight: 800, color: ok ? 'var(--ok)' : '#A35A00' }}>
              {ok ? 'Vừa ngân sách tuần này' : 'Sang tuần sau (vượt trần tuần)'}
            </div>
            {rejecting === r.id ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <label className="field">
                  Lời nhắn cho bé (không bắt buộc)
                  <input
                    value={note}
                    maxLength={200}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Ví dụ: Món này hết hàng, con chọn món khác nhé"
                  />
                </label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    className="btn btn-ghost"
                    style={{ flex: 1 }}
                    onClick={() => setRejecting(null)}
                  >
                    Thôi
                  </button>
                  <button
                    className="btn"
                    style={{ flex: 1 }}
                    disabled={busyId === r.id}
                    onClick={() => reject(r)}
                  >
                    Gửi cho bé
                  </button>
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  className="btn btn-ghost"
                  style={{ flex: 1 }}
                  onClick={() => setRejecting(r.id)}
                >
                  Nhờ chọn lại
                </button>
                <button
                  className="btn"
                  style={{ flex: 1, ...(ok ? {} : { background: '#E3EDF7', color: '#4A5878' }) }}
                  disabled={!ok || busyId === r.id}
                  onClick={() => deliver(r)}
                >
                  {ok ? 'Đã trao' : 'Chờ tuần sau'}
                </button>
              </div>
            )}
          </div>
        );
      })}

      {waitingKid.length > 0 && (
        <>
          <div className="muted" style={{ fontWeight: 800 }}>
            Bé đã mở hộp nhưng chưa chọn quà ({waitingKid.length})
          </div>
          <div className="admin-card">
            {waitingKid.map((r) => (
              <div key={r.id} className="admin-row" style={{ padding: '6px 0' }}>
                <span>
                  {kids[r.kid_id] ?? 'Bé'} · Mốc {r.milestone_level}
                  {r.status === 'chon_lai' ? ' · đang chọn lại' : ''}
                </span>
                <span>{formatVnd(r.value_vnd)}</span>
              </div>
            ))}
          </div>
        </>
      )}

      <div className="muted" style={{ fontWeight: 800 }}>
        Đã trao tuần này ({deliveredThisWeek.length})
      </div>
      <div className="admin-card">
        {deliveredThisWeek.length === 0 && (
          <span className="muted">Chưa trao quà nào tuần này.</span>
        )}
        {deliveredThisWeek.map((r) => (
          <div key={r.id} className="admin-row" style={{ padding: '6px 0' }}>
            <span>
              {kids[r.kid_id] ?? 'Bé'} · {describe(r)}
            </span>
            <span>{formatVnd(r.value_vnd)}</span>
          </div>
        ))}
      </div>
    </main>
  );
}
