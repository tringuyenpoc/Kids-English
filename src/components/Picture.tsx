import { COLORS, FILES, NUMBERS } from './pictures';

const BLOB = 'M48 10c20 0 36 14 36 36 0 24-16 40-38 40S10 72 12 46C14 24 28 10 48 10z';
const base = import.meta.env.BASE_URL;

// Hình minh họa cho câu hỏi: vệt màu, nhóm táo để đếm, hoặc hình SVG có sẵn.
export function Picture({ name, size = 96 }: { name: string; size?: number }) {
  const color = COLORS[name];
  if (color) {
    return (
      <svg width={size} height={size} viewBox="0 0 96 96" role="img" aria-label={`hình ${name}`}>
        <path
          d={BLOB}
          fill={color}
          stroke={name === 'white' ? '#C9DDF0' : 'none'}
          strokeWidth="3"
        />
        <ellipse cx="34" cy="32" rx="10" ry="6" fill="#fff" opacity={name === 'white' ? 0 : 0.35} />
      </svg>
    );
  }

  const count = NUMBERS[name];
  if (count) {
    const cols = count <= 4 ? 2 : count <= 9 ? 3 : 4;
    const cell = Math.floor(size / Math.max(cols, Math.ceil(count / cols)));
    return (
      <div
        role="img"
        aria-label={`hình ${name}`}
        style={{
          width: size,
          height: size,
          display: 'grid',
          gridTemplateColumns: `repeat(${cols}, ${cell}px)`,
          justifyContent: 'center',
          alignContent: 'center',
          gap: 2,
        }}
      >
        {Array.from({ length: count }, (_, i) => (
          <img
            key={i}
            src={`${base}pictures/apple.svg`}
            width={cell - 2}
            height={cell - 2}
            alt=""
          />
        ))}
      </div>
    );
  }

  if ((FILES as readonly string[]).includes(name)) {
    return (
      <img src={`${base}pictures/${name}.svg`} width={size} height={size} alt={`hình ${name}`} />
    );
  }

  return (
    <span style={{ fontSize: 20, fontWeight: 800 }} aria-label={name}>
      {name}
    </span>
  );
}
