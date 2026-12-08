import { useEffect, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { api, type Launchpad } from '../api';
import { withTransition } from '../motion';
import { useStore } from '../store';

export default function LaunchpadPage() {
  const [lp, setLp] = useState<Launchpad | null>(null);
  const [busy, setBusy] = useState<number | null>(null);
  const { celebrate, toast } = useStore();
  const load = () => api.launchpad().then((d) => withTransition(() => setLp(d))).catch((e) => toast((e as Error).message, 'err'));
  useEffect(() => { void load(); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const vote = async (id: number, name: string) => {
    setBusy(id);
    try { const r = await api.vote(id); celebrate(r.reward, `Voted for ${name}`); await load(); } catch (e) { toast((e as Error).message, 'err'); } finally { setBusy(null); }
  };
  const launch = async (id: number, name: string) => {
    setBusy(id);
    try { const r = await api.launch(id); celebrate(r.reward, `${name} is on the Launchpad`); await load(); } catch (e) { toast((e as Error).message, 'err'); } finally { setBusy(null); }
  };
  const max = Math.max(1, ...(lp?.ranking.map((p) => p.votes) ?? [1]));

  return (
    <div className="wrap page">
      <div className="page-head">
        <p className="mono kicker">LAUNCHPAD · WEEK {lp?.week ?? '…'}</p>
        <h1>The best project wins, <em>not</em> the loudest.</h1>
        <p className="lede">Votes cost {lp?.voteCost ?? 5} Gold each (max {lp?.maxVotes ?? 3} per project), so every vote is a real recommendation.</p>
      </div>
      <div className="lp-grid">
        <ol className="leaderboard" aria-label="This week's ranking">
          {lp?.ranking.map((p) => (
            <li key={p.id} className={`lb-row ${p.rank === 1 ? 'first' : ''}`} style={{ ['--pc' as string]: p.color, viewTransitionName: `lb-${p.id}` } as CSSProperties}>
              <span className={`rank r${p.rank}`}>{p.rank}</span>
              <span className="proj-emoji" aria-hidden="true">{p.emoji}</span>
              <div className="lb-main">
                <Link to={`/projects/${p.slug}`}><strong>{p.name}</strong></Link>
                <span className="small muted">{p.tagline} · by {p.owner?.isMe ? 'you' : p.owner?.name}</span>
                <div className="pill-bar" aria-hidden="true"><i style={{ width: `${(p.votes / max) * 100}%` }} /></div>
              </div>
              <div className="lb-vote">
                <b className="mono">{p.votes}</b>
                {p.owner?.isMe ? <span className="small muted">your launch</span> : (
                  <button className="btn btn-lime btn-sm" onClick={() => vote(p.id, p.name)} disabled={busy === p.id || p.myVotes >= (lp?.maxVotes ?? 3)} aria-label={`Vote for ${p.name} for ${lp?.voteCost} Gold`}>
                    ▲ Vote {p.myVotes > 0 ? `(${p.myVotes}/${lp?.maxVotes})` : ''}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ol>
        <aside className="card launch-yours">
          <h2 className="small-title">Launch your project</h2>
          {lp?.launchable.length ? lp.launchable.map((p) => (
            <div key={p.id} className="launch-item">
              <span>{p.emoji} <strong>{p.name}</strong><br /><span className="small muted">{p.tagline}</span></span>
              <button className="btn btn-ink btn-sm" onClick={() => launch(p.id, p.name)} disabled={busy === p.id}>🚀 Launch (+30 XP, +1 💎)</button>
            </div>
          )) : <p className="small">All your projects are already launching this week. <Link to="/projects">Create another →</Link></p>}
          <p className="small muted">Launching posts an announcement to the feed and resets your weekly votes to zero.</p>
        </aside>
      </div>
    </div>
  );
}
