import { useCallback, useEffect, useState } from 'react';
import { formatVnd } from '../../lib/scoring';
import { friendlyError, supabase } from '../../lib/supabase';
import { checkMilestones, parseVnd } from '../../lib/validate';

interface MsRow {
  level: number;
  stars: string;
  value: string;
}

interface GiftRow {
  id?: string;
  name: string;
  value: string;
  active: boolean;
}

// Mốc quà (sao cần có → giá trị hộp) và danh sách quà để bé chọn.
export function AdminRewards() {
  const [ms, setMs] = useState<MsRow[]>([]);
  const [savedLevels, setSavedLevels] = useState<number[]>([]);
  const [gifts, setGifts] = useState<GiftRow[]>([]);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [m, g] = await Promise.all([
      supabase.from('milestones').select('level,stars_required,value_vnd').order('level'),
      supabase.from('gift_catalog').select('id,name,value_vnd,active').order('created_at'),
    ]);
    if (m.error || g.error) return setMsg({ ok: false, text: friendlyError(m.error ?? g.error) });
    setMs(
      (m.data ?? []).map((r) => ({
        level: r.level,
        stars: String(r.stars_required),
        value: formatVnd(r.value_vnd).replace('đ', ''),
      })),
    );
    setSavedLevels((m.data ?? []).map((r) => r.level));
    setGifts(
      (g.data ?? []).map((r) => ({
        id: r.id,
        name: r.name,
        value: formatVnd(r.value_vnd).replace('đ', ''),
        active: r.active,
      })),
    );
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  function addLevel() {
    const last = ms[ms.length - 1];
    const lastStars = last ? Number(last.stars) || 0 : 0;
    const lastValue = last ? parseVnd(last.value) || 0 : 0;
    setMs([
      ...ms,
      { level: ms.length + 1, stars: String(lastStars + 100), value: String(lastValue + 10000) },
    ]);
  }

  async function saveMilestones() {
    const rows = ms.map((r) => ({
      level: r.level,
      stars_required: Number(r.stars),
      value_vnd: parseVnd(r.value),
    }));
    const problem = checkMilestones(rows);
    if (problem) return setMsg({ ok: false, text: problem });
    setBusy(true);
    const removed = savedLevels.filter((l) => !rows.some((r) => r.level === l));
    if (removed.length) {
      const del = await supabase.from('milestones').delete().in('level', removed);
      if (del.error) {
        setBusy(false);
        return setMsg({ ok: false, text: friendlyError(del.error) });
      }
    }
    const { error } = await supabase.from('milestones').upsert(rows);
    setBusy(false);
    if (error) return setMsg({ ok: false, text: friendlyError(error) });
    setMsg({ ok: true, text: 'Đã lưu mốc quà.' });
    await load();
  }

  async function saveGifts() {
    const parsed = gifts.map((g) => ({ ...g, name: g.name.trim(), value_vnd: parseVnd(g.value) }));
    const bad = parsed.find(
      (g) => g.name.length < 1 || g.name.length > 60 || !(g.value_vnd >= 1000),
    );
    if (bad)
      return setMsg({
        ok: false,
        text: `Quà “${bad.name || '(chưa đặt tên)'}”: cần tên 1–60 ký tự và giá từ 1.000đ.`,
      });
    setBusy(true);
    const existing = parsed
      .filter((g) => g.id)
      .map((g) => ({ id: g.id!, name: g.name, value_vnd: g.value_vnd, active: g.active }));
    const fresh = parsed
      .filter((g) => !g.id)
      .map((g) => ({ name: g.name, value_vnd: g.value_vnd, active: g.active }));
    const r1 = existing.length
      ? await supabase.from('gift_catalog').upsert(existing)
      : { error: null };
    const r2 =
      !r1.error && fresh.length
        ? await supabase.from('gift_catalog').insert(fresh)
        : { error: null };
    setBusy(false);
    const err = r1.error ?? r2.error;
    if (err) return setMsg({ ok: false, text: friendlyError(err) });
    setMsg({ ok: true, text: 'Đã lưu danh sách quà.' });
    await load();
  }

  const input = {
    minHeight: 40,
    minWidth: 0,
    border: '2px solid var(--line)',
    borderRadius: 10,
    padding: '0 10px',
    font: 'inherit',
    fontWeight: 700,
    fontSize: 16,
  } as const;

  return (
    <main className="admin-main">
      <div className="admin-row">
        <h1>
          Mốc quà <span style={{ fontSize: 14, color: 'var(--ink-soft)' }}>(mỗi bé)</span>
        </h1>
        <button className="btn btn-ghost" onClick={addLevel}>
          + Thêm mốc
        </button>
      </div>
      {msg && <p className={msg.ok ? 'admin-card ok-text' : 'error'}>{msg.text}</p>}

      <div className="admin-card">
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '44px 1fr 1fr 44px',
            gap: 8,
            fontSize: 12,
            fontWeight: 800,
            color: 'var(--ink-soft)',
            paddingBottom: 6,
          }}
        >
          <span>Mốc</span>
          <span>Sao cần có</span>
          <span>Giá trị (đ)</span>
          <span />
        </div>
        {ms.map((r, i) => (
          <div
            key={r.level}
            style={{
              display: 'grid',
              gridTemplateColumns: '44px 1fr 1fr 44px',
              gap: 8,
              alignItems: 'center',
              padding: '4px 0',
            }}
          >
            <strong style={{ fontFamily: 'var(--font-kid-title)', fontSize: 18 }}>{r.level}</strong>
            <input
              aria-label={`Sao cần cho mốc ${r.level}`}
              inputMode="numeric"
              style={input}
              value={r.stars}
              onChange={(e) =>
                setMs(ms.map((x, j) => (j === i ? { ...x, stars: e.target.value } : x)))
              }
            />
            <input
              aria-label={`Giá trị mốc ${r.level}`}
              inputMode="numeric"
              style={input}
              value={r.value}
              onChange={(e) =>
                setMs(ms.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))
              }
            />
            {i === ms.length - 1 && ms.length > 1 ? (
              <button
                className="btn btn-ghost"
                style={{ padding: 0 }}
                aria-label={`Xóa mốc ${r.level}`}
                onClick={() => setMs(ms.slice(0, -1))}
              >
                ✕
              </button>
            ) : (
              <span />
            )}
          </div>
        ))}
        <button
          className="btn"
          style={{ width: '100%', marginTop: 8 }}
          disabled={busy}
          onClick={saveMilestones}
        >
          Lưu mốc quà
        </button>
        <p className="muted" style={{ fontSize: 13, margin: '8px 0 0' }}>
          Chỉ xóa được mốc cuối. Mốc đã có bé mở hộp thì không xóa được.
        </p>
      </div>

      <div className="admin-row" style={{ marginTop: 8 }}>
        <h2 style={{ margin: 0, fontFamily: 'var(--font-kid-title)', fontSize: 20 }}>
          Danh sách quà
        </h2>
        <button
          className="btn btn-ghost"
          onClick={() => setGifts([...gifts, { name: '', value: '', active: true }])}
        >
          + Thêm quà
        </button>
      </div>
      <div className="admin-card">
        {gifts.map((g, i) => (
          <div
            key={g.id ?? `new-${i}`}
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 96px auto',
              gap: 8,
              alignItems: 'center',
              padding: '4px 0',
            }}
          >
            <input
              aria-label="Tên quà"
              style={input}
              value={g.name}
              placeholder="Tên quà"
              onChange={(e) =>
                setGifts(gifts.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))
              }
            />
            <input
              aria-label="Giá quà"
              inputMode="numeric"
              style={input}
              value={g.value}
              placeholder="Giá"
              onChange={(e) =>
                setGifts(gifts.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))
              }
            />
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 13,
                fontWeight: 800,
                minHeight: 44,
              }}
            >
              <input
                type="checkbox"
                checked={g.active}
                style={{ width: 20, height: 20, accentColor: 'var(--blue)' }}
                onChange={(e) =>
                  setGifts(gifts.map((x, j) => (j === i ? { ...x, active: e.target.checked } : x)))
                }
              />
              Hiện
            </label>
          </div>
        ))}
        <button
          className="btn"
          style={{ width: '100%', marginTop: 8 }}
          disabled={busy}
          onClick={saveGifts}
        >
          Lưu danh sách quà
        </button>
        <p className="muted" style={{ fontSize: 13, margin: '8px 0 0' }}>
          Bỏ dấu “Hiện” để ẩn món quà khỏi lựa chọn của bé (không xóa để giữ lịch sử phiếu cũ).
        </p>
      </div>
    </main>
  );
}
