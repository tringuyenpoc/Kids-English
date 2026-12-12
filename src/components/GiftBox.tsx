export function GiftBox({ size = 64 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect x="8" y="26" width="48" height="32" rx="6" fill="#FF6B57" />
      <rect x="4" y="18" width="56" height="12" rx="5" fill="#FF8A7A" />
      <rect x="28" y="18" width="8" height="40" fill="#FFC83D" />
      <path
        d="M32 18c-6-10-18-8-14-1 3 4 14 1 14 1zM32 18c6-10 18-8 14-1-3 4-14 1-14 1z"
        fill="#FFC83D"
        stroke="#E0A800"
        strokeWidth="1.5"
      />
    </svg>
  );
}
