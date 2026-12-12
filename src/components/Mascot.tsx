// Linh vật gấu vàng (giống mockup). size tính bằng px.
export function Mascot({ size = 48, happy = false }: { size?: number; happy?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <circle cx="24" cy="26" r="20" fill="#FFC83D" />
      <circle cx="10" cy="10" r="6" fill="#FFC83D" />
      <circle cx="38" cy="10" r="6" fill="#FFC83D" />
      {happy ? (
        <path
          d="M14 24q3-4 6 0M28 24q3-4 6 0"
          stroke="#1F2A44"
          strokeWidth="2.5"
          fill="none"
          strokeLinecap="round"
        />
      ) : (
        <>
          <circle cx="17" cy="24" r="3.5" fill="#1F2A44" />
          <circle cx="31" cy="24" r="3.5" fill="#1F2A44" />
          <circle cx="18" cy="23" r="1.2" fill="#fff" />
          <circle cx="32" cy="23" r="1.2" fill="#fff" />
        </>
      )}
      <path
        d="M19 32q5 5 10 0"
        stroke="#1F2A44"
        strokeWidth="2.5"
        fill="none"
        strokeLinecap="round"
      />
      <circle cx="12" cy="31" r="3" fill="#FF8A7A" opacity=".7" />
      <circle cx="36" cy="31" r="3" fill="#FF8A7A" opacity=".7" />
    </svg>
  );
}
