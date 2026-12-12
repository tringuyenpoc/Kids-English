const PATH = 'M12 2l3 6.5 7 .8-5.2 4.8 1.5 7L12 17.6 5.7 21.1l1.5-7L2 9.3l7-.8z';

export function Star({ filled = true, size = 20 }: { filled?: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d={PATH}
        fill={filled ? '#FFB800' : '#fff'}
        stroke={filled ? '#E09A00' : '#B8C7D8'}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}
