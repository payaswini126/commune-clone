import { Link } from 'react-router-dom';
import { useStore } from '../store';
import Avatar from './Avatar';

export default function WalletCard() {
  const { me } = useStore();
  if (!me) return <div className="card wallet skeleton" aria-busy="true" />;
  return (
    <section className="card wallet" aria-label="Your profile and wallet">
      <div className="wallet-head">
        <Avatar m={me.maker} size={52} />
        <div><strong>{me.maker.name}</strong><span className="muted">{me.maker.city} · Level {me.progress.level}</span></div>
      </div>
      <div className="lvl" aria-label={`Level progress ${me.progress.pct}%`}>
        <div className="lvl-bar"><i style={{ width: `${me.progress.pct}%` }} /></div>
        <span className="mono small">{me.xp} / {me.progress.to} XP to Lv {me.progress.level + 1}</span>
      </div>
      <div className="coins">
        <div className="coin c-xp"><b>{me.xp}</b><span>XP</span></div>
        <div className="coin c-gold"><b>{me.gold}</b><span>Gold</span></div>
        <div className="coin c-dia"><b>{me.diamonds}</b><span>Diamonds</span></div>
      </div>
      <p className="small muted">Interests: {me.interests.join(', ')} · <Link to="/match">edit in Match</Link></p>
    </section>
  );
}
