import { HashRouter, Route, Routes } from 'react-router-dom';
import { supabaseConfigured } from './lib/supabase';
import { KidHome } from './features/kid/KidHome';
import { ActivatePage } from './features/kid/ActivatePage';
import { AdminHome } from './features/admin/AdminHome';
import { PlayPage } from './features/kid/PlayPage';
import { ResultPage } from './features/kid/ResultPage';

// Đường dẫn (dạng #/...):
//   #/              trang của bé
//   #/kich-hoat?ma= màn kích hoạt máy bé (mở từ mã QR)
//   #/choi/:id      màn chơi một chặng
//   #/ket-qua       kết quả chặng vừa chơi
//   #/quan-tri      trang quản trị
export function App() {
  if (!supabaseConfigured) {
    return (
      <main className="page">
        <p className="error">
          Chưa cấu hình Supabase. Tạo file .env.local theo mẫu .env.example rồi chạy lại.
        </p>
      </main>
    );
  }
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<KidHome />} />
        <Route path="/kich-hoat" element={<ActivatePage />} />
        <Route path="/choi/:stageId" element={<PlayPage />} />
        <Route path="/ket-qua" element={<ResultPage />} />
        <Route path="/quan-tri/*" element={<AdminHome />} />
      </Routes>
    </HashRouter>
  );
}
