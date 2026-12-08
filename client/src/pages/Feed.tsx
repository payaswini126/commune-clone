import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { POST_TYPES, api, type Launchpad, type Post, type PostType, type Project } from '../api';
import Composer from '../components/Composer';
import Ledger from '../components/Ledger';
import PostCard from '../components/PostCard';
import WalletCard from '../components/WalletCard';
import { withTransition } from '../motion';
import { useStore } from '../store';

export default function Feed() {
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [lp, setLp] = useState<Launchpad | null>(null);
  const [filter, setFilter] = useState<PostType | ''>('');
  const [err, setErr] = useState('');
  const { refreshMe, toast } = useStore();

  useEffect(() => {
    let live = true;
    api.feed(filter).then((p) => live && withTransition(() => setPosts(p))).catch((e) => live && setErr((e as Error).message));
    return () => { live = false; };
  }, [filter]);
  useEffect(() => {
    api.projects().then(setProjects).catch(() => {});
    api.launchpad().then(setLp).catch(() => {});
  }, []);

  const update = (p: Post) => setPosts((list) => (list ?? []).map((x) => (x.id === p.id ? p : x)));
  const reset = async () => {
    await api.reset();
    toast('Demo data restored', 'info');
    setPosts(await api.feed(filter)); setProjects(await api.projects()); setLp(await api.launchpad()); void refreshMe();
  };

  return (
    <div className="app-grid wrap">
      <aside className="side-left">
        <WalletCard />
        <Ledger />
        <button className="btn btn-ghost btn-sm" onClick={reset}>↺ Reset demo data</button>
      </aside>
      <section className="feed" aria-labelledby="feed-title">
        <div className="page-head">
          <p className="mono kicker">THE FEED · LIVE</p>
          <h1 id="feed-title">What builders are <em>shipping</em></h1>
        </div>
        <Composer projects={projects} onPosted={(p) => setPosts((l) => [p, ...(l ?? [])])} />
        <div className="filters" role="toolbar" aria-label="Filter by post type">
          <button className={`chip ${filter === '' ? 'on' : ''}`} style={{ ['--c' as string]: '#DFFF3A' }} aria-pressed={filter === ''} onClick={() => setFilter('')}>✦ All</button>
          {POST_TYPES.map((t) => (
            <button key={t.id} className={`chip ${filter === t.id ? 'on' : ''}`} style={{ ['--c' as string]: t.color }} aria-pressed={filter === t.id} onClick={() => setFilter(t.id)}>{t.emoji} {t.label}</button>
          ))}
        </div>
        {err && <p className="error" role="alert">{err}</p>}
        {!posts && !err && <div className="post skeleton" aria-busy="true" />}
        {posts?.length === 0 && <p className="empty">No posts of this type yet. Be the first! ✨</p>}
        <div className="post-list">
          {posts?.map((p) => <PostCard key={p.id} post={p} onChange={update} />)}
        </div>
      </section>
      <aside className="side-right">
        <section className="card lp-mini" aria-labelledby="lpm">
          <h3 id="lpm" className="mono small">LAUNCHPAD · {lp?.week ?? '…'}</h3>
          <ol>
            {lp?.ranking.slice(0, 4).map((p, i) => (
              <li key={p.id}><span className={`rank r${i + 1}`}>{i + 1}</span><Link to={`/projects/${p.slug}`}>{p.emoji} {p.name}</Link><b className="mono">{p.votes}</b></li>
            ))}
          </ol>
          <Link to="/launchpad" className="btn btn-lime btn-sm">Vote with Gold →</Link>
        </section>
        <section className="card tip">
          <p className="mono small">TIP</p>
          <p>Replies earn XP. The best feedback gets awards, and awards give the author XP too.</p>
        </section>
      </aside>
    </div>
  );
}
