import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { Mascot } from '../../components/Mascot';
import { Picture } from '../../components/Picture';
import { stages, type Question, type Stage } from '../../lib/content';
import { shuffle, starsForAnswer, type Timing } from '../../lib/scoring';
import { speak, speechSupported } from '../../lib/speech';
import { now } from '../../lib/clock';
import { useKidData } from '../../lib/useKidData';
import './kid.css';

export interface PlayResult {
  stageId: string;
  stars: number[];
  durations: number[];
}

// Màn chơi một chặng (nhánh Bé). Kết quả chuyển sang màn Kết quả để nộp lên server.
export function PlayPage() {
  const { stageId } = useParams();
  const { state } = useKidData();
  const stage = stages.find((s) => s.id === stageId);

  if (state.kind === 'loading') return <p className="page muted">Đang tải…</p>;
  if (state.kind !== 'ready' || !stage || stage.track !== state.data.track)
    return <Navigate to="/" replace />;
  // key: đổi chặng thì làm mới hoàn toàn màn chơi
  return <Game key={stage.id} stage={stage} timing={state.data.timing} />;
}

const PROMPTS: Record<Question['type'], string> = {
  listen_pick_image: 'Nghe rồi chọn hình đúng nhé!',
  pick_word: 'Nhìn hình rồi chọn từ đúng nhé!',
  spell_word: 'Xếp chữ thành từ đúng nhé!',
  fill_blank: 'Chọn từ đúng để điền vào chỗ trống',
  vocab_meaning: 'Chọn nghĩa tiếng Việt đúng',
  listen_pick_text: 'Nghe rồi chọn câu đúng',
};

function Game({ stage, timing }: { stage: Stage; timing: Timing }) {
  const navigate = useNavigate();
  // Xáo thứ tự câu hỏi và lựa chọn mỗi lần vào chặng, để chơi lại không bị nhàm.
  const [questions] = useState(() =>
    shuffle(stage.questions).map((q) => ({
      ...q,
      options: q.options ? shuffle(q.options) : undefined,
    })),
  );
  const [index, setIndex] = useState(0);
  const [stars, setStars] = useState<number[]>([]);
  const [durations, setDurations] = useState<number[]>([]);
  const [answer, setAnswer] = useState<{ value: string; stars: number } | null>(null);
  const [heardIndex, setHeardIndex] = useState(-1);
  const startRef = useRef(0);
  const q = questions[index];
  const teen = stage.track === 'teen';
  const needsAudio = q.type === 'listen_pick_image' || q.type === 'listen_pick_text';
  const ready = !needsAudio || heardIndex === index;

  // Mỗi câu mới: đọc câu hỏi (nếu có), rồi mới bắt đầu tính giờ.
  useEffect(() => {
    let cancelled = false;
    startRef.current = now();
    if ((q.type === 'listen_pick_image' || q.type === 'listen_pick_text') && q.say) {
      speak(q.say).then(() => {
        if (cancelled) return;
        startRef.current = now();
        setHeardIndex(index);
      });
    }
    return () => {
      cancelled = true;
    };
  }, [index, q]);

  function choose(value: string) {
    if (answer || !ready) return;
    const elapsed = Math.round(now() - startRef.current);
    const got = starsForAnswer(value === q.answer, elapsed, timing);
    setAnswer({ value, stars: got });
    setStars((s) => [...s, got]);
    setDurations((d) => [...d, elapsed]);
    // Đọc lại đáp án đúng bằng tiếng Anh (nghĩa tiếng Việt thì không đọc).
    if (got > 0 && q.type !== 'vocab_meaning') {
      void speak(q.type === 'fill_blank' && q.text ? q.text.replace('___', q.answer) : q.answer);
    }
  }

  function next() {
    if (index + 1 < questions.length) {
      setIndex(index + 1);
      setAnswer(null);
      return;
    }
    const result: PlayResult = { stageId: stage.id, stars, durations };
    navigate('/ket-qua', { replace: true, state: result });
  }

  const title = q.text
    ? q.text.replace('___', '______')
    : q.type === 'listen_pick_image'
      ? `Which one is ${q.say}?`
      : q.type === 'pick_word'
        ? 'What is this?'
        : q.type === 'vocab_meaning'
          ? `“${q.word}” nghĩa là gì?`
          : q.type === 'listen_pick_text'
            ? 'Bạn nghe được câu nào?'
            : 'Spell it!';
  const audioText =
    q.say ?? (q.type === 'vocab_meaning' ? q.word : q.type === 'spell_word' ? q.answer : undefined);

  return (
    <main className={teen ? 'page teen' : 'page'} style={{ gap: 14 }}>
      <div className="play-top">
        <Link to="/" className="icon-btn" aria-label="Thoát chặng">
          <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
            <path d="M4 4l12 12M16 4L4 16" stroke="#1F2A44" strokeWidth="3" strokeLinecap="round" />
          </svg>
        </Link>
        <div className="progress" aria-hidden="true">
          <div style={{ width: `${(index / questions.length) * 100}%` }} />
        </div>
        <div style={{ fontFamily: 'var(--font-kid-title)', fontWeight: 800, fontSize: 18 }}>
          {index + 1}/{questions.length}
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10 }}>
        {!teen && <Mascot size={64} />}
        <div className="bubble">
          {teen && <div className="t-tag">{stage.title.toUpperCase()}</div>}
          <div className="muted" style={{ fontSize: 14 }}>
            {PROMPTS[q.type]}
          </div>
          <h1>{title}</h1>
        </div>
      </div>

      {audioText && (
        <button className="listen-btn" onClick={() => void speak(audioText)}>
          <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 9h4l5-4v14l-5-4H4z" fill="#fff" />
            <path
              d="M16 8.5a5 5 0 010 7M18.5 6a8.5 8.5 0 010 12"
              stroke="#fff"
              strokeWidth="2"
              fill="none"
              strokeLinecap="round"
            />
          </svg>
          {ready ? 'Nghe lại' : 'Đang đọc…'}
        </button>
      )}
      {!speechSupported && (
        <p className="muted">Máy này không đọc được tiếng Anh, hãy nhìn chữ và hình để làm nhé.</p>
      )}

      {/* Thanh thời gian: chạy hết là qua mức 3 sao */}
      {ready && !answer && (
        <div className="bar" style={{ height: 10 }} aria-hidden="true">
          <div
            key={index}
            style={{ width: '100%', animation: `shrink ${timing.three}s linear forwards` }}
          />
        </div>
      )}

      {q.type === 'listen_pick_image' && (
        <div className="opt-grid">
          {q.options?.map((o) => (
            <button
              key={o}
              className={`opt ${optClass(o, q.answer, answer?.value)}`}
              onClick={() => choose(o)}
              disabled={!ready}
              aria-label={`Hình ${o}`}
            >
              <Picture name={o} size={96} />
            </button>
          ))}
        </div>
      )}

      {q.type === 'pick_word' && (
        <>
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <Picture name={q.image ?? q.answer} size={140} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {q.options?.map((o) => (
              <button
                key={o}
                className={`opt word ${optClass(o, q.answer, answer?.value)}`}
                onClick={() => choose(o)}
              >
                {o}
              </button>
            ))}
          </div>
        </>
      )}

      {(q.type === 'fill_blank' || q.type === 'vocab_meaning' || q.type === 'listen_pick_text') && (
        <div className="t-list">
          {q.options?.map((o, i) => (
            <button
              key={o}
              className={`t-opt ${optClass(o, q.answer, answer?.value)}`}
              onClick={() => choose(o)}
              disabled={!ready}
            >
              <span className="t-key">{'ABCD'[i]}</span>
              <span>{o}</span>
            </button>
          ))}
        </div>
      )}

      {q.type === 'spell_word' && (
        <SpellWord key={index} q={q} disabled={!!answer} onDone={choose} />
      )}

      {answer && (
        <div className={`feedback ${answer.stars > 0 ? 'ok' : 'bad'}`} role="status">
          <div style={{ flex: 1 }}>
            <div
              style={{
                fontFamily: 'var(--font-kid-title)',
                fontSize: 20,
                fontWeight: 800,
                color: answer.stars > 0 ? 'var(--ok)' : 'var(--bad)',
              }}
            >
              {answer.stars > 0 ? `Đúng rồi! +${answer.stars} sao` : 'Chưa đúng rồi'}
            </div>
            <div style={{ fontSize: 14, fontWeight: 700 }}>
              {answer.stars > 0
                ? answer.stars === 3
                  ? 'Con trả lời rất nhanh!'
                  : 'Lần sau nhanh hơn để được 3 sao nhé!'
                : `Đáp án đúng là: ${q.answer}`}
            </div>
            {q.explainVi && (
              <div style={{ fontSize: 14, fontWeight: 600, marginTop: 4, lineHeight: 1.45 }}>
                {q.explainVi}
              </div>
            )}
          </div>
          <button className="pill-btn" onClick={next}>
            {index + 1 < questions.length ? 'Tiếp' : 'Xem kết quả'}
          </button>
        </div>
      )}
    </main>
  );
}

function optClass(option: string, correct: string, picked?: string) {
  if (!picked) return '';
  if (option === correct) return 'right';
  if (option === picked) return 'wrong';
  return '';
}

// Dạng câu xếp chữ: bấm các ô chữ theo đúng thứ tự.
function SpellWord({
  q,
  disabled,
  onDone,
}: {
  q: Question;
  disabled: boolean;
  onDone: (v: string) => void;
}) {
  const letters = q.answer.split('');
  const [tiles] = useState(() => shuffle(letters.map((ch, i) => ({ ch, id: i }))));
  const [picked, setPicked] = useState<number[]>([]);

  function tap(id: number) {
    if (disabled || picked.includes(id)) return;
    const nextPicked = [...picked, id];
    setPicked(nextPicked);
    if (nextPicked.length === letters.length) {
      onDone(nextPicked.map((p) => tiles.find((t) => t.id === p)!.ch).join(''));
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'center' }}>
      <Picture name={q.image ?? q.answer} size={120} />
      <div className="slots" aria-label="Chữ con đã xếp">
        {letters.map((_, i) => (
          <div key={i} className="slot">
            {picked[i] !== undefined ? tiles.find((t) => t.id === picked[i])!.ch : ''}
          </div>
        ))}
      </div>
      <div className="tiles">
        {tiles.map((t) => (
          <button
            key={t.id}
            className="tile"
            disabled={disabled || picked.includes(t.id)}
            onClick={() => tap(t.id)}
          >
            {t.ch}
          </button>
        ))}
      </div>
      {!disabled && picked.length > 0 && (
        <button
          className="icon-btn"
          style={{ width: 'auto', padding: '0 16px', fontWeight: 800 }}
          onClick={() => setPicked(picked.slice(0, -1))}
        >
          Xóa chữ cuối
        </button>
      )}
    </div>
  );
}
