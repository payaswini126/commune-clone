import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, typeMeta, type Post, type Project } from '../api';
import Avatar from '../components/Avatar';
import Composer from '../components/Composer';
import PostCard from '../components/PostCard';
import { useStore } from '../store';

export default function ProjectPage() {
  const { slug = '' } = useParams();
  const [p, setP] = useState<(Project & { timeline: Post[] }) | null>(null);
  const [err, setErr] = useState('');
  const { toast } = useStore();
  useEffect(() => { setP(null); setErr(''); api.project(slug).then(setP).catch((e) => setErr((e as Error).message)); }, [slug]);

  if (err) return <div className="wrap page"><p className="error" role="alert">{err}</p><Link to="/projects" className="btn btn-ink">← All projects</Link></div>;
  if (!p) return <div className="wrap page"><div className="card skeleton tall" aria-busy="true" /></div>;

  const follow = async () => {
    try { const r = await api.follow(p.slug); setP({ ...p, following: r.following, followers: r.followers }); } catch (e) { toast((e as Error).message, 'err'); }
  };
  const update = (post: Post) => setP({ ...p, timeline: p.timeline.map((x) => (x.id === post.id ? post : x)) });

  return (
    <div className="wrap page">
      <Link to="/projects" className="back mono small">← ALL PROJECTS</Link>
      <header className="proj-hero" style={{ ['--pc' as string]: p.color }}>
        <span className="proj-emoji big" aria-hidden="true">{p.emoji}</span>
        <div className="grow">
          <p className="mono small">{p.stage.toUpperCase()} · {p.tags.map((t) => `#${t}`).join(' ')}</p>
          <h1>{p.name}</h1>
          <p className="lede">{p.tagline}</p>
          {p.owner && <p className="owner"><Avatar m={p.owner} size={30} /> by {p.owner.isMe ? 'you' : p.owner.name}{p.owner.city ? ` · ${p.owner.city}` : ''}</p>}
        </div>
        <div className="proj-side">
          <b className="big-num">{p.followers}</b><span className="small">followers</span>
          {!p.owner?.isMe && <button className={`btn ${p.following ? 'btn-ghost' : 'btn-ink'}`} onClick={follow} aria-pressed={p.following}>{p.following ? '✓ Following' : '+ Follow'}</button>}
          {p.launchedWeek && <span className="sticker-inline">🚀 Launching {p.launchedWeek}</span>}
        </div>
      </header>
      <div className="timeline-wrap">
        <h2 className="section-title small-title">Build timeline</h2>
        {p.owner?.isMe && <Composer projects={[p]} fixedProject={p} onPosted={(post) => setP({ ...p, timeline: [post, ...p.timeline] })} />}
        {p.timeline.length === 0 && <p className="empty">No updates yet.{p.owner?.isMe ? ' Post your first one above!' : ''}</p>}
        <ol className="timeline">
          {p.timeline.map((post) => (
            <li key={post.id} style={{ ['--tc' as string]: typeMeta(post.type).color }}>
              <span className="dot" aria-hidden="true">{typeMeta(post.type).emoji}</span>
              <PostCard post={post} onChange={update} />
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
