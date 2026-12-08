import { useEffect, useState, type CSSProperties } from 'react';
import { INTERESTS, api, type Match as M } from '../api';
import Avatar from '../components/Avatar';
import { withTransition } from '../motion';
import { useStore } from '../store';

export default function Match() {
  const { me, refreshMe, toast } = useStore();
  const [matches, setMatches] = useState<M[] | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  useEffect(() => { if (me && !picked.length) setPicked(me.interests); }, [me, picked.length]);
  const load = () => api.matches().then((m) => withTransition(() => setMatches(m))).catch((e) => toast((e as Error).message, 'err'));
  useEffect(() => { void load(); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggle = async (t: string) => {
    const next = picked.includes(t) ? picked.filter((x) => x !== t) : [...picked, t].slice(-6);
    if (!next.length) return toast('Keep at least one interest', 'err');
    setPicked(next);
    try { await api.setInterests(next); await load(); void refreshMe(); } catch (e) { toast((e as Error).message, 'err'); }
  };
  const connect = async (m: M) => {
    try {
      const r = await api.connect(m.maker.id);
      setMatches((l) => (l ?? []).map((x) => (x.maker.id === m.maker.id ? { ...x, maker: { ...x.maker, connected: r.connected } } : x)));
      toast(r.connected ? `Intro sent to ${m.maker.name.split(' ')[0]} 👋` : 'Connection removed', r.connected ? 'win' : 'info');
    } catch (e) { toast((e as Error).message, 'err'); }
  };

  return (
    <div className="wrap page">
      <div className="page-head">
        <p className="mono kicker">COLLABORATOR MATCHING</p>
        <h1>Find makers who <em>complete</em> your team.</h1>
        <p className="lede">Pick what you care about. Scores weigh shared interests, skills you don’t have yet, and whether they’re looking for someone like you.</p>
      </div>
      <div className="interest-pick" role="group" aria-label="Your interests">
        {INTERESTS.map((t) => (
          <button key={t} className={`chip ${picked.includes(t) ? 'on' : ''}`} style={{ ['--c' as string]: '#F7A8D8' }} aria-pressed={picked.includes(t)} onClick={() => toggle(t)}>#{t}</button>
        ))}
      </div>
      <div className="match-grid">
        {matches?.map((m, i) => (
          <article key={m.maker.id} className="match-card" style={{ ['--mc' as string]: m.maker.color, viewTransitionName: `m-${m.maker.id}` } as CSSProperties}>
            <div className="match-top">
              <Avatar m={m.maker} size={56} />
              <div className="gauge" style={{ ['--p' as string]: `${m.score}` }} aria-label={`Match score ${m.score} out of 99`}><span>{m.score}</span></div>
            </div>
            <h2>{m.maker.name} {i === 0 && <span className="sticker-inline">top pick</span>}</h2>
            <p className="small muted">{m.maker.city} · Lv {m.maker.level}</p>
            <p>{m.maker.bio}</p>
            <p className="small"><strong>Looking for:</strong> {m.maker.lookingFor}</p>
            <div className="tags">
              {m.shared.map((s) => <span key={s} className="tag-shared">♥ {s}</span>)}
              {m.complements.slice(0, 3).map((s) => <span key={s}>+ {s}</span>)}
            </div>
            {m.wantsYou && <p className="small wants">✨ Your skills match what they’re looking for</p>}
            <button className={`btn ${m.maker.connected ? 'btn-ghost' : 'btn-ink'} btn-sm`} onClick={() => connect(m)} aria-pressed={m.maker.connected}>{m.maker.connected ? '✓ Intro sent' : 'Say hi 👋'}</button>
          </article>
        ))}
      </div>
    </div>
  );
}
