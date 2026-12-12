// Đọc tiếng Anh bằng giọng có sẵn trên máy (Web Speech API, miễn phí).
// Chất lượng giọng tùy máy; nếu máy không hỗ trợ thì bỏ qua, app vẫn chơi được.

function pickVoice(): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices();
  return (
    voices.find((v) => v.lang === 'en-US' && v.localService) ??
    voices.find((v) => v.lang === 'en-US') ??
    voices.find((v) => v.lang.startsWith('en'))
  );
}

export const speechSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

/** Đọc câu, trả về khi đọc xong (tối đa ~4 giây để không treo nếu máy không báo xong). */
export function speak(text: string, rate = 0.85): Promise<void> {
  if (!speechSupported) return Promise.resolve();
  return new Promise((resolve) => {
    const synth = window.speechSynthesis;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US';
    u.rate = rate;
    const voice = pickVoice();
    if (voice) u.voice = voice;
    const timer = window.setTimeout(resolve, 4000);
    u.onend = u.onerror = () => {
      window.clearTimeout(timer);
      resolve();
    };
    synth.speak(u);
  });
}
