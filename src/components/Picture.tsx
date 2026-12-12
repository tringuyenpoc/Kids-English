// Hình minh họa cho câu hỏi. Hiện có bộ hình màu sắc (chặng Colors).
// Thêm chủ đề mới (con vật, đồ ăn…) thì bổ sung hình vào PICTURES.

const COLORS: Record<string, string> = {
  red: '#E5483A',
  blue: '#2763D8',
  green: '#2E9E5B',
  yellow: '#FFC83D',
  orange: '#FF8A1F',
  purple: '#8B4FD8',
  pink: '#FF8FB8',
  black: '#1F2A44',
  white: '#FFFFFF',
  brown: '#8B5A2B',
};

const BLOB = 'M48 10c20 0 36 14 36 36 0 24-16 40-38 40S10 72 12 46C14 24 28 10 48 10z';

export function Picture({ name, size = 96 }: { name: string; size?: number }) {
  const color = COLORS[name];
  if (!color) {
    return (
      <span style={{ fontSize: 20, fontWeight: 800 }} aria-label={name}>
        {name}
      </span>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 96 96" role="img" aria-label={`màu ${name}`}>
      <path d={BLOB} fill={color} stroke={name === 'white' ? '#C9DDF0' : 'none'} strokeWidth="3" />
      <ellipse cx="34" cy="32" rx="10" ry="6" fill="#fff" opacity={name === 'white' ? 0 : 0.35} />
    </svg>
  );
}
