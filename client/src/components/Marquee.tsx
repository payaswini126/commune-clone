export default function Marquee({ items, tone = 'lime', reverse = false }: { items: string[]; tone?: string; reverse?: boolean }) {
  const row = [...items, ...items];
  return (
    <div className={`marquee marquee-${tone}`} aria-hidden="true">
      <div className={`marquee-track ${reverse ? 'rev' : ''}`}>
        {row.map((t, i) => <span key={i}>{t}<i>✦</i></span>)}
      </div>
    </div>
  );
}
