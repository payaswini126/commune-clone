import { useState, type FormEvent } from 'react';
import { POST_TYPES, api, type Post, type PostType, type Project } from '../api';
import { useStore } from '../store';
import Avatar from './Avatar';

export default function Composer({ projects, onPosted, fixedProject }: { projects: Project[]; onPosted: (p: Post) => void; fixedProject?: Project }) {
  const { me, celebrate, toast } = useStore();
  const [type, setType] = useState<PostType>('progress');
  const [body, setBody] = useState('');
  const [projectId, setProjectId] = useState<number | ''>(fixedProject?.id ?? '');
  const [busy, setBusy] = useState(false);
  const mine = projects.filter((p) => p.owner?.isMe);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (body.trim().length < 3) return toast('Write at least a few words', 'err');
    setBusy(true);
    try {
      const r = await api.createPost({ type, body: body.trim(), projectId: projectId || null });
      onPosted(r.post); setBody('');
      celebrate(r.reward, 'Posted to the feed');
    } catch (err) { toast((err as Error).message, 'err'); } finally { setBusy(false); }
  };

  return (
    <form className="composer" onSubmit={submit} aria-label="Share an update">
      <div className="composer-top">
        {me && <Avatar m={me.maker} />}
        <label className="sr-only" htmlFor="composer-body">What are you building?</label>
        <textarea id="composer-body" value={body} onChange={(e) => setBody(e.target.value)} maxLength={600} rows={3} placeholder="What did you build, learn or get stuck on today?" />
      </div>
      <div className="type-picker" role="radiogroup" aria-label="Post type">
        {POST_TYPES.map((t) => (
          <button type="button" key={t.id} role="radio" aria-checked={type === t.id} className={`chip ${type === t.id ? 'on' : ''}`} style={{ ['--c' as string]: t.color }} onClick={() => setType(t.id)}>
            {t.emoji} {t.label}
          </button>
        ))}
      </div>
      <div className="composer-bottom">
        {!fixedProject && (
          <>
            <label className="sr-only" htmlFor="composer-project">Attach to project</label>
            <select id="composer-project" value={projectId} onChange={(e) => setProjectId(e.target.value ? Number(e.target.value) : '')}>
              <option value="">No project</option>
              {mine.map((p) => <option key={p.id} value={p.id}>{p.emoji} {p.name}</option>)}
            </select>
          </>
        )}
        <span className="muted mono small">{body.length}/600</span>
        <button className="btn btn-ink" disabled={busy}>{busy ? 'Posting…' : 'Post update'}</button>
      </div>
    </form>
  );
}
