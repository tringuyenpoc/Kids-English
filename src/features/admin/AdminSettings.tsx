import { useCallback, useEffect, useState } from 'react';
import { DEFAULT_TIMING, formatVnd, type Timing } from '../../lib/scoring';
import { friendlyError, supabase } from '../../lib/supabase';
import { checkTiming, parseVnd } from '../../lib/validate';

// Cài đặt: trần ngân sách tuần, ngưỡng giây để được sao, sao lưu dữ liệu, đăng xuất.
export function AdminSettings({ email }: { email: string }) {
  const [cap, setCap] = useState('');
  const [timing, setTiming] = useState<Record<'be' | 'teen', { three: string; two: string }>>({
    be: { three: '8', two: '15' },
    teen: { three: '12', two: '25' },
  });
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await supabase.from('settings').select('key,value');
    if (error) return setMsg({ ok: false, text: friendlyError(error) });
    const get = (k: string) => data?.find((r) => r.key === k)?.value;
    setCap(formatVnd(Number(get('weekly_cap_vnd') ?? 50000)).replace('đ', ''));
    const t = (get('timing') ?? DEFAULT_TIMING) as Record<'be' | 'teen', Timing>;
    setTiming({
      be: { three: String(t.be?.three ?? 8), two: String(t.be?.two ?? 15) },
      teen: { three: String(t.teen?.three ?? 12), two: String(t.teen?.two ?? 25) },
    });
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  async function save() {
    const capValue = parseVnd(cap);
    if (!(capValue >= 0)) return setMsg({ ok: false, text: 'Trần ngân sách phải là số tiền.' });
    const t = {
      be: { three: Number(timing.be.three), two: Number(timing.be.two) },
      teen: { three: Number(timing.teen.three), two: Number(timing.teen.two) },
    };
    const problem = checkTiming(t.be.three, t.be.two) ?? checkTiming(t.teen.three, t.teen.two);
    if (problem) return setMsg({ ok: false, text: problem });
    setBusy(true);
    const { error } = await supabase.from('settings').upsert([
      { key: 'weekly_cap_vnd', value: capValue },
      { key: 'timing', value: t },
    ]);
    setBusy(false);
    setMsg(
      error ? { ok: false, text: friendlyError(error) } : { ok: true, text: 'Đã lưu cài đặt.' },
    );
  }

  async function exportData() {
    setBusy(true);
    const { data, error } = await supabase.rpc('admin_export');
    setBusy(false);
    if (error) return setMsg({ ok: false, text: friendlyError(error) });
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hoc-tieng-anh-sao-luu-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMsg({
      ok: true,
      text: 'Đã tải file sao lưu. Hãy cất file ở nơi an toàn (OneDrive, Google Drive…).',
    });
  }

  const input = {
    minHeight: 44,
    minWidth: 0,
    border: '2px solid var(--line)',
    borderRadius: 10,
    padding: '0 12px',
    font: 'inherit',
    fontWeight: 700,
    fontSize: 16,
  } as const;

  return (
    <main className="admin-main">
      <h1>Cài đặt</h1>
      {msg && <p className={msg.ok ? 'admin-card ok-text' : 'error'}>{msg.text}</p>}

      <div className="admin-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <label className="field" htmlFor="cap">
          Trần ngân sách mỗi tuần (cả nhà)
        </label>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <input
            id="cap"
            inputMode="numeric"
            style={{ ...input, flex: 1 }}
            value={cap}
            onChange={(e) => setCap(e.target.value)}
          />
          <strong>đ</strong>
        </div>
        <span className="muted" style={{ fontSize: 13 }}>
          Tuần tính từ thứ Hai đến Chủ nhật (giờ Việt Nam)
        </span>
      </div>

      <div className="admin-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <strong>Thời gian để được sao (giây)</strong>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1.3fr 1fr 1fr',
            gap: 8,
            fontSize: 12,
            fontWeight: 800,
            color: 'var(--ink-soft)',
          }}
        >
          <span />
          <span>3 sao nếu ≤</span>
          <span>2 sao nếu ≤</span>
        </div>
        {(['be', 'teen'] as const).map((track) => (
          <div
            key={track}
            style={{
              display: 'grid',
              gridTemplateColumns: '1.3fr 1fr 1fr',
              gap: 8,
              alignItems: 'center',
            }}
          >
            <strong>{track === 'be' ? 'Bé (6–13)' : 'Teen (14+)'}</strong>
            {(['three', 'two'] as const).map((k) => (
              <input
                key={k}
                aria-label={`${track} ${k === 'three' ? '3 sao' : '2 sao'}`}
                inputMode="numeric"
                style={input}
                value={timing[track][k]}
                onChange={(e) =>
                  setTiming({ ...timing, [track]: { ...timing[track], [k]: e.target.value } })
                }
              />
            ))}
          </div>
        ))}
        <span className="muted" style={{ fontSize: 13 }}>
          Chậm hơn mức 2 sao vẫn được 1 sao. Sai = 0 sao.
        </span>
      </div>

      <button className="btn" disabled={busy} onClick={save}>
        Lưu cài đặt
      </button>

      <div className="admin-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <strong>Sao lưu dữ liệu</strong>
        <span className="muted" style={{ fontSize: 13 }}>
          Gói Free của Supabase không tự sao lưu. Nên tải file về mỗi tháng một lần.
        </span>
        <button className="btn" disabled={busy} onClick={exportData}>
          Xuất dữ liệu (file JSON)
        </button>
      </div>

      <div className="admin-card" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <strong>Dữ liệu của các bé</strong>
        <span className="muted" style={{ fontSize: 13, lineHeight: 1.5 }}>
          App chỉ lưu: biệt danh, màu avatar, nhánh học, số sao, lịch sử chơi (sao và thời gian từng
          chặng) và phiếu quà. Không lưu tên thật, ảnh, ngày sinh, số điện thoại. Dữ liệu nằm trên
          Supabase (máy chủ ở Mumbai, Ấn Độ) và chỉ bố đăng nhập quản trị xem được. Muốn xóa dữ liệu
          của một bé: tab Các bé → nút ✕.
        </span>
      </div>

      <div className="admin-card admin-row">
        <span className="muted" style={{ fontSize: 13, minWidth: 0, overflowWrap: 'anywhere' }}>
          Đang đăng nhập: {email}
        </span>
        <button className="btn btn-ghost" onClick={() => supabase.auth.signOut()}>
          Đăng xuất
        </button>
      </div>
      <p className="muted" style={{ fontSize: 12, textAlign: 'center' }}>
        Hình minh họa: Twemoji (github.com/jdecked/twemoji), giấy phép CC-BY 4.0.
      </p>
    </main>
  );
}
