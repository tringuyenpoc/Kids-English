import { useCallback, useEffect, useState, type FormEvent } from 'react';
import QRCode from 'qrcode';
import { friendlyError, supabase } from '../../lib/supabase';
import { buildActivationLink } from '../../lib/activation';
import type { Track } from '../../lib/scoring';

interface Kid {
  id: string;
  nickname: string;
  track: Track;
  avatar_key: string;
  auth_user_id: string | null;
  active: boolean;
}

// Màu avatar có sẵn (không dùng ảnh thật của bé).
export const AVATAR_COLORS: Record<string, string> = {
  yellow: '#FFC83D',
  pink: '#FFB4A8',
  green: '#A7E3BF',
  blue: '#BFD3FF',
};

interface QrState {
  kid: Kid;
  code: string;
  link: string;
  image: string;
}

export function AdminKids() {
  const [kids, setKids] = useState<Kid[]>([]);
  const [stars, setStars] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [qr, setQr] = useState<QrState | null>(null);
  const [qrBusy, setQrBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [k, p] = await Promise.all([
      supabase
        .from('kids')
        .select('id,nickname,track,avatar_key,auth_user_id,active')
        .order('created_at'),
      supabase.from('stage_progress').select('kid_id,best_stars'),
    ]);
    if (k.error || p.error) {
      setError(friendlyError(k.error ?? p.error));
    } else {
      setKids(k.data as Kid[]);
      const totals: Record<string, number> = {};
      for (const row of p.data) totals[row.kid_id] = (totals[row.kid_id] ?? 0) + row.best_stars;
      setStars(totals);
      setError(null);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    // Nạp danh sách lần đầu (cập nhật state sau khi có dữ liệu từ server).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  // Xóa hẳn hồ sơ bé cùng toàn bộ sao, lịch sử chơi và phiếu quà (theo yêu cầu của bé/cha mẹ).
  async function removeKid(kid: Kid) {
    const typed = window.prompt(
      `Xóa vĩnh viễn ${kid.nickname} cùng toàn bộ sao và phiếu quà? Không khôi phục được (trừ khi có file sao lưu).\nGõ XOA để xác nhận:`,
    );
    if (typed?.trim().toUpperCase() !== 'XOA') return;
    const { error: err } = await supabase.from('kids').delete().eq('id', kid.id);
    if (err) setError(friendlyError(err));
    await load();
  }

  async function showQr(kid: Kid) {
    setQrBusy(kid.id);
    const { data, error: err } = await supabase.rpc('admin_create_claim_code', { p_kid: kid.id });
    setQrBusy(null);
    if (err || typeof data !== 'string') {
      setError(friendlyError(err));
      return;
    }
    const link = buildActivationLink(data, window.location);
    const image = await QRCode.toDataURL(link, { width: 240, margin: 1 });
    setQr({ kid, code: data, link, image });
  }

  return (
    <main className="admin-main">
      <div className="admin-row">
        <h1>Các bé</h1>
        <button className="btn" onClick={() => setAdding((v) => !v)}>
          {adding ? 'Đóng' : '+ Thêm bé'}
        </button>
      </div>

      {adding && (
        <AddKidForm
          onDone={async () => {
            setAdding(false);
            await load();
          }}
        />
      )}
      {error && <p className="error">{error}</p>}
      {loading && <p className="muted">Đang tải…</p>}
      {!loading && kids.length === 0 && (
        <div className="admin-card muted">Chưa có bé nào. Bấm “+ Thêm bé” để bắt đầu.</div>
      )}

      {kids.map((kid) => (
        <div key={kid.id} className="admin-card kid-row">
          <div
            className="kid-avatar"
            style={{ background: AVATAR_COLORS[kid.avatar_key] ?? '#FFC83D' }}
          >
            {kid.nickname
              .replace(/^(Bé|Anh|Chị|Em)\s+/i, '')
              .charAt(0)
              .toUpperCase()}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 800 }}>
              {kid.nickname}{' '}
              <span style={{ fontSize: 12, color: kid.track === 'teen' ? '#6B3FC4' : 'var(--ok)' }}>
                · {kid.track === 'teen' ? 'Teen' : 'Bé'}
              </span>
            </div>
            <div className="muted" style={{ fontSize: 13 }}>
              {stars[kid.id] ?? 0} sao · {kid.auth_user_id ? 'đã kích hoạt máy' : 'chưa kích hoạt'}
            </div>
          </div>
          <button
            className="btn btn-ghost"
            aria-label={`Xóa ${kid.nickname}`}
            style={{ padding: '0 12px' }}
            onClick={() => removeKid(kid)}
          >
            ✕
          </button>
          <button
            className="btn btn-ghost"
            disabled={qrBusy === kid.id}
            onClick={() => showQr(kid)}
          >
            {qrBusy === kid.id ? '…' : 'Mã QR'}
          </button>
        </div>
      ))}

      {qr && (
        <QrSheet
          qr={qr}
          onClose={() => {
            setQr(null);
            void load();
          }}
        />
      )}
    </main>
  );
}

function AddKidForm({ onDone }: { onDone: () => Promise<void> }) {
  const [nickname, setNickname] = useState('');
  const [track, setTrack] = useState<Track>('be');
  const [avatar, setAvatar] = useState('yellow');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const name = nickname.trim();
    if (name.length < 1 || name.length > 30) {
      setError('Biệt danh dài 1–30 ký tự.');
      return;
    }
    setBusy(true);
    const { error: err } = await supabase
      .from('kids')
      .insert({ nickname: name, track, avatar_key: avatar });
    setBusy(false);
    if (err) setError(friendlyError(err));
    else await onDone();
  }

  return (
    <form
      className="admin-card"
      onSubmit={onSubmit}
      style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
    >
      <label className="field">
        Biệt danh (không cần tên thật)
        <input
          value={nickname}
          maxLength={30}
          placeholder="Ví dụ: Bé Na"
          onChange={(e) => setNickname(e.target.value)}
        />
      </label>
      <label className="field">
        Nhánh học
        <select value={track} onChange={(e) => setTrack(e.target.value as Track)}>
          <option value="be">Bé (6–13 tuổi)</option>
          <option value="teen">Teen (14+)</option>
        </select>
      </label>
      <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
        <legend className="field" style={{ marginBottom: 6 }}>
          Màu avatar
        </legend>
        <div style={{ display: 'flex', gap: 10 }}>
          {Object.entries(AVATAR_COLORS).map(([key, color]) => (
            <button
              key={key}
              type="button"
              aria-label={`Màu ${key}`}
              aria-pressed={avatar === key}
              onClick={() => setAvatar(key)}
              style={{
                width: 44,
                height: 44,
                borderRadius: '50%',
                background: color,
                border: avatar === key ? '3px solid var(--blue)' : '3px solid transparent',
                cursor: 'pointer',
              }}
            />
          ))}
        </div>
      </fieldset>
      {error && (
        <p className="error" style={{ margin: 0 }}>
          {error}
        </p>
      )}
      <button className="btn" type="submit" disabled={busy}>
        {busy ? 'Đang lưu…' : 'Lưu'}
      </button>
    </form>
  );
}

function QrSheet({ qr, onClose }: { qr: QrState; onClose: () => void }) {
  const [copied, setCopied] = useState(false);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(qr.link);
      setCopied(true);
    } catch {
      setCopied(false);
      window.prompt('Chép link này gửi sang máy bé:', qr.link);
    }
  }

  return (
    <div
      className="sheet-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Mã kích hoạt của ${qr.kid.nickname}`}
    >
      <div className="sheet">
        <h2 style={{ margin: 0, fontFamily: 'var(--font-kid-title)' }}>
          Kích hoạt máy của {qr.kid.nickname}
        </h2>
        <img src={qr.image} width={240} height={240} alt="Mã QR kích hoạt" />
        <div className="code-text">{qr.code}</div>
        <p className="muted" style={{ margin: 0, textAlign: 'center' }}>
          Mở camera máy bé và quét mã. Mã dùng 1 lần, hết hạn sau 7 ngày. Không quét được thì gõ mã
          trên vào máy bé.
        </p>
        {qr.kid.auth_user_id && (
          <p className="muted" style={{ margin: 0, textAlign: 'center' }}>
            Bé này đã có máy. Kích hoạt máy mới thì máy cũ sẽ không vào được nữa; sao và quà vẫn giữ
            nguyên.
          </p>
        )}
        <div style={{ display: 'flex', gap: 10, width: '100%' }}>
          <button className="btn btn-ghost" style={{ flex: 1 }} onClick={copyLink}>
            {copied ? 'Đã chép link' : 'Chép link'}
          </button>
          <button className="btn" style={{ flex: 1 }} onClick={onClose}>
            Xong
          </button>
        </div>
      </div>
    </div>
  );
}
