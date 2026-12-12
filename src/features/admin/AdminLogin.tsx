import { useState, type FormEvent } from 'react';
import { supabase } from '../../lib/supabase';

// Đăng nhập quản trị bằng email + mật khẩu tạo trong Supabase Dashboard.
export function AdminLogin({ notice }: { notice?: string }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error: err } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setBusy(false);
    if (err) setError('Email hoặc mật khẩu không đúng.');
  }

  return (
    <div className="admin">
      <main className="admin-main">
        <h1>Đăng nhập quản trị</h1>
        {notice && <p className="error">{notice}</p>}
        <form
          className="admin-card"
          onSubmit={onSubmit}
          style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
        >
          <label className="field">
            Email
            <input
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label className="field">
            Mật khẩu
            <input
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          {error && (
            <p className="error" style={{ margin: 0 }}>
              {error}
            </p>
          )}
          <button className="btn" type="submit" disabled={busy}>
            {busy ? 'Đang đăng nhập…' : 'Đăng nhập'}
          </button>
        </form>
      </main>
    </div>
  );
}
