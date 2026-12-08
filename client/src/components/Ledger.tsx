import { timeAgo } from '../api';
import { useStore } from '../store';

export default function Ledger() {
  const { me } = useStore();
  if (!me) return null;
  return (
    <section className="card ledger" aria-labelledby="ledger-title">
      <h3 id="ledger-title" className="mono small">ACTIVITY LEDGER</h3>
      <ul>
        {me.ledger.slice(0, 6).map((l, i) => (
          <li key={i}>
            <span>{l.note}<br /><span className="muted small">{timeAgo(l.at)}</span></span>
            <b className="mono small">{[l.xp ? `${l.xp > 0 ? '+' : ''}${l.xp}⚡` : '', l.gold ? `${l.gold > 0 ? '+' : ''}${l.gold}🪙` : '', l.diamonds ? `+${l.diamonds}💎` : ''].filter(Boolean).join(' ')}</b>
          </li>
        ))}
      </ul>
    </section>
  );
}
