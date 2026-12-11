interface Props {
  title: string;
  note: string;
}

// Khung tạm cho các màn sẽ làm ở Giai đoạn 6.
export function Placeholder({ title, note }: Props) {
  return (
    <main className="page">
      <h1 style={{ fontFamily: 'var(--font-kid-title)', margin: 0 }}>{title}</h1>
      <div className="card muted">{note}</div>
    </main>
  );
}
