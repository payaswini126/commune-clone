import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AWARDS, api, timeAgo, typeMeta, type Post } from '../api';
import { useStore } from '../store';
import Avatar from './Avatar';

export default function PostCard({ post, onChange }: { post: Post; onChange: (p: Post) => void }) {
  const { celebrate, toast } = useStore();
  const [open, setOpen] = useState(false);
  const [awardOpen, setAwardOpen] = useState(false);
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState(false);
  const t = typeMeta(post.type);

  const run = async (fn: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    try { await fn(); } catch (e) { toast((e as Error).message, 'err'); } finally { setBusy(false); }
  };
  const cheer = () => run(async () => onChange((await api.cheer(post.id)).post));
  const award = (k: (typeof AWARDS)[number]) => run(async () => {
    const r = await api.award(post.id, k.id);
    onChange(r.post); setAwardOpen(false); celebrate(r.reward, `${k.emoji} ${k.label} sent to ${post.author.name.split(' ')[0]}`);
  });
  const sendReply = (e: FormEvent) => { e.preventDefault(); if (reply.trim().length < 2) return; void run(async () => {
    const r = await api.reply(post.id, reply.trim());
    onChange(r.post); setReply(''); celebrate(r.reward, 'Feedback posted');
  }); };
  const awardCount = Object.values(post.awards).reduce((a, b) => a + (b ?? 0), 0);

  return (
    <article className="post" style={{ ['--accent' as string]: t.color }}>
      <header className="post-head">
        <Avatar m={post.author} />
        <div className="post-who">
          <strong>{post.author.name}</strong>
          <span className="muted">Lv {post.author.level} · {timeAgo(post.createdAt)}</span>
        </div>
        <span className="badge" style={{ background: t.color }}>{t.emoji} {t.label}</span>
      </header>
      {post.project && (
        <Link to={`/projects/${post.project.slug}`} className="proj-chip" style={{ background: post.project.color }}>{post.project.emoji} {post.project.name}</Link>
      )}
      <p className="post-body">{post.body}</p>
      {awardCount > 0 && (
        <div className="award-row" aria-label="Awards received">
          {AWARDS.filter((a) => post.awards[a.id]).map((a) => <span key={a.id} className="award-chip" title={a.label}>{a.emoji} {post.awards[a.id]}</span>)}
        </div>
      )}
      <div className="post-actions">
        <button className={`act ${post.cheered ? 'on' : ''}`} onClick={cheer} aria-pressed={post.cheered} disabled={busy}>👏 <span>{post.cheers}</span><span className="sr-only"> cheers</span></button>
        <button className={`act ${open ? 'on' : ''}`} onClick={() => setOpen((o) => !o)} aria-expanded={open}>💬 <span>{post.replies.length}</span><span className="sr-only"> replies</span></button>
        {!post.author.isMe && (
          <div className="award-wrap">
            <button className="act" onClick={() => setAwardOpen((o) => !o)} aria-expanded={awardOpen}>🎁 Award</button>
            {awardOpen && (
              <div className="award-menu" role="menu">
                {AWARDS.map((a) => (
                  <button key={a.id} role="menuitem" onClick={() => award(a)} disabled={busy}>
                    <span>{a.emoji} {a.label}</span><b className="mono">{a.gold} 🪙</b>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
      {open && (
        <div className="replies">
          {post.replies.map((r) => (
            <div key={r.id} className="reply">
              <Avatar m={r.author} size={30} />
              <p><strong>{r.author.name}</strong> <span className="muted">{timeAgo(r.createdAt)}</span><br />{r.body}</p>
            </div>
          ))}
          <form onSubmit={sendReply} className="reply-form">
            <label className="sr-only" htmlFor={`r-${post.id}`}>Write a reply</label>
            <input id={`r-${post.id}`} value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Give helpful feedback (+4 XP)" maxLength={400} />
            <button className="btn btn-ink btn-sm" disabled={busy || reply.trim().length < 2}>Reply</button>
          </form>
        </div>
      )}
    </article>
  );
}
