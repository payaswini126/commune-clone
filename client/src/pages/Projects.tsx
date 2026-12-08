import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { INTERESTS, api, type Project } from '../api';
import { useReveal } from '../motion';
import { useStore } from '../store';

const STAGES = ['idea', 'building', 'beta', 'live'];

export default function Projects() {
  const [list, setList] = useState<Project[] | null>(null);
  const [q, setQ] = useState('');
  const [tag, setTag] = useState('');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', tagline: '', emoji: '✨', stage: 'idea', tags: [] as string[], url: '' });
  const { celebrate, toast } = useStore();
  useEffect(() => { api.projects().then(setList).catch((e) => toast((e as Error).message, 'err')); }, [toast]);
  useReveal([list?.length]);

  const shown = (list ?? []).filter((p) => (!tag || p.tags.includes(tag)) && `${p.name} ${p.tagline}`.toLowerCase().includes(q.toLowerCase()));
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const r = await api.createProject(form);
      setList((l) => [{ ...r.project, updates: 0 }, ...(l ?? [])]);
      setOpen(false); setForm({ name: '', tagline: '', emoji: '✨', stage: 'idea', tags: [], url: '' });
      celebrate(r.reward, `${r.project.name} has a home`);
    } catch (err) { toast((err as Error).message, 'err'); }
  };

  return (
    <div className="wrap page">
      <div className="page-head row">
        <div>
          <p className="mono kicker">DIRECTORY · {list?.length ?? '…'} PROJECTS</p>
          <h1>Things people are <em>building</em></h1>
        </div>
        <button className="btn btn-ink" onClick={() => setOpen((o) => !o)} aria-expanded={open}>{open ? 'Close' : '+ New project'}</button>
      </div>
      {open && (
        <form className="card new-project" onSubmit={submit}>
          <div className="fields">
            <label>Emoji<input value={form.emoji} maxLength={4} onChange={(e) => setForm({ ...form, emoji: e.target.value })} /></label>
            <label>Name<input required minLength={2} maxLength={40} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Chai Metrics" /></label>
            <label className="grow">Tagline<input required minLength={4} maxLength={90} value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} placeholder="One line on what it does" /></label>
            <label>Stage<select value={form.stage} onChange={(e) => setForm({ ...form, stage: e.target.value })}>{STAGES.map((s) => <option key={s}>{s}</option>)}</select></label>
          </div>
          <fieldset className="tag-pick"><legend className="small">Tags (up to 4)</legend>
            {INTERESTS.map((t) => {
              const on = form.tags.includes(t);
              return <button type="button" key={t} className={`chip ${on ? 'on' : ''}`} style={{ ['--c' as string]: '#BDEFD5' }} aria-pressed={on} onClick={() => setForm({ ...form, tags: on ? form.tags.filter((x) => x !== t) : form.tags.length < 4 ? [...form.tags, t] : form.tags })}>#{t}</button>;
            })}
          </fieldset>
          <button className="btn btn-lime">Create project (+20 XP)</button>
        </form>
      )}
      <div className="filters">
        <label className="sr-only" htmlFor="pq">Search projects</label>
        <input id="pq" className="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search projects…" />
        <button className={`chip ${tag === '' ? 'on' : ''}`} style={{ ['--c' as string]: '#DFFF3A' }} aria-pressed={tag === ''} onClick={() => setTag('')}>All</button>
        {INTERESTS.slice(0, 8).map((t) => <button key={t} className={`chip ${tag === t ? 'on' : ''}`} style={{ ['--c' as string]: '#BDEFD5' }} aria-pressed={tag === t} onClick={() => setTag(t)}>#{t}</button>)}
      </div>
      <div className="proj-grid">
        {shown.map((p, i) => (
          <Link key={p.id} to={`/projects/${p.slug}`} className="proj-card" data-reveal style={{ ['--d' as string]: `${(i % 6) * 60}ms`, ['--pc' as string]: p.color }}>
            <div className="proj-top"><span className="proj-emoji" aria-hidden="true">{p.emoji}</span><span className={`stage st-${p.stage}`}>{p.stage}</span></div>
            <h2>{p.name}</h2>
            <p>{p.tagline}</p>
            <div className="proj-meta">
              <span>{p.owner?.emoji} {p.owner?.isMe ? 'You' : p.owner?.name}</span>
              <span className="mono small">♥ {p.followers} · {p.updates ?? 0} update{(p.updates ?? 0) === 1 ? "" : "s"}</span>
            </div>
            <div className="tags">{p.tags.map((t) => <span key={t}>#{t}</span>)}</div>
          </Link>
        ))}
        {list && shown.length === 0 && <p className="empty">No projects match. Try another tag.</p>}
      </div>
    </div>
  );
}
