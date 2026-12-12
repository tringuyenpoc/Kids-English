import { HashRouter, Route, Routes } from 'react-router-dom';
import { supabaseConfigured } from './lib/supabase';
import { KidHome } from './features/kid/KidHome';
import { ActivatePage } from './features/kid/ActivatePage';
import { AdminHome } from './features/admin/AdminHome';
import { PlayPage } from './features/kid/PlayPage';
import { ResultPage } from './features/kid/ResultPage';
import { GiftPage } from './features/kid/GiftPage';
import { MyGiftsPage } from './features/kid/MyGiftsPage';

// Đường dẫn (dạng #/...):
//   #/              trang của bé
//   #/kich-hoat?ma= màn kích hoạt máy bé (mở từ mã QR)
//   #/choi/:id      màn chơi một chặng
//   #/ket-qua       kết quả chặng vừa chơi
//   #/mo-qua        mở hộp quà / chọn quà (?phieu=<id>)
//   #/qua           quà của con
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
        <Route path="/mo-qua" element={<GiftPage />} />
        <Route path="/qua" element={<MyGiftsPage />} />
        <Route path="/quan-tri/*" element={<AdminHome />} />
      </Routes>
    </HashRouter>
  );
}
