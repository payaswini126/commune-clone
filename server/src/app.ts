import express, { type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import { ensureWorkspace, getDb, resetWorkspace } from './db.js';
import { newId } from './ids.js';
import { MAX_VOTES_PER_PROJECT, REWARDS, VOTE_COST, levelOf, matchScore, progress, slugify } from './logic.js';
import { AWARDS, INTERESTS, POST_TYPES, STAGES, weekOf, type AwardKind } from './seed.js';
import { createSync, type SyncDb } from './wsync.js';

const WS_RE = /^[a-z0-9-]{4,64}$/;

declare module 'express-serve-static-core' {
  interface Request { ws: string }
}

type Row = Record<string, unknown>;
interface MakerRow { id: number; handle: string; name: string; emoji: string; color: string; bio: string; city: string; skills: string; interests: string; looking_for: string; xp: number; is_me: number; connected: number }
interface ProjectRow { id: number; slug: string; name: string; tagline: string; emoji: string; color: string; stage: string; tags: string; url: string; owner_id: number; followers: number; following: number; launched_week: string | null; votes: number; my_votes: number; created_at: string }
interface PostRow { id: number; author_id: number; project_id: number | null; type: string; body: string; cheers: number; cheered: number; awards: string; created_at: string }
interface WalletRow { id: string; xp: number; gold: number; diamonds: number; interests: string }

const json = <T>(s: string, fallback: T): T => { try { return JSON.parse(s) as T; } catch { return fallback; } };

const postInput = z.object({
  type: z.enum(POST_TYPES),
  body: z.string().trim().min(3).max(600),
  projectId: z.number().int().positive().nullable().optional(),
});
const projectInput = z.object({
  name: z.string().trim().min(2).max(40),
  tagline: z.string().trim().min(4).max(90),
  emoji: z.string().trim().min(1).max(8).default('✨'),
  stage: z.enum(STAGES).default('idea'),
  tags: z.array(z.enum(INTERESTS)).max(4).default([]),
  url: z.union([z.string().trim().url().max(200), z.literal('')]).default(''),
});
const PALETTE = ['#A99BF0', '#DFFF3A', '#F26B5B', '#F9D65C', '#BDEFD5', '#6FA8F5', '#F7A8D8', '#C9F25B'];

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  // Keeps each visitor's demo data consistent across serverless instances (see wsync.ts).
  app.use(createSync({
    db: () => getDb() as unknown as SyncDb,
    wsOf: (req) => String(req.header('x-workspace') ?? 'demo').toLowerCase(),
    tables: [
      { name: 'workspaces', where: 'id = ?' },
      { name: 'makers', where: 'workspace = ?' },
      { name: 'projects', where: 'workspace = ?' },
      { name: 'posts', where: 'workspace = ?' },
      { name: 'replies', where: 'workspace = ?' },
      { name: 'ledger', where: 'workspace = ?' },
    ],
  }).middleware);
  app.use(express.json({ limit: '50kb' }));

  app.get('/api/health', (_req, res) => {
    getDb();
    res.json({ status: 'ok', service: 'makerhood api', week: weekOf(), postTypes: POST_TYPES });
  });

  app.get('/api/meta', (_req, res) => res.json({ postTypes: POST_TYPES, stages: STAGES, interests: INTERESTS, awards: AWARDS, voteCost: VOTE_COST, maxVotes: MAX_VOTES_PER_PROJECT, rewards: REWARDS, week: weekOf() }));

  // Every visitor gets a private demo workspace (id kept in localStorage), seeded on first use.
  app.use('/api', (req: Request, res: Response, next: NextFunction) => {
    const raw = String(req.header('x-workspace') ?? 'demo').toLowerCase();
    if (!WS_RE.test(raw)) return res.status(400).json({ error: 'Invalid workspace id' });
    req.ws = raw;
    ensureWorkspace(raw);
    next();
  });

  const db = () => getDb();
  const wallet = (ws: string) => db().prepare('SELECT * FROM workspaces WHERE id = ?').get(ws) as WalletRow;
  const me = (ws: string) => db().prepare('SELECT * FROM makers WHERE workspace = ? AND is_me = 1').get(ws) as MakerRow;
  const makersById = (ws: string) => new Map((db().prepare('SELECT * FROM makers WHERE workspace = ?').all(ws) as MakerRow[]).map((m) => [m.id, m]));
  const projectsById = (ws: string) => new Map((db().prepare('SELECT * FROM projects WHERE workspace = ?').all(ws) as ProjectRow[]).map((p) => [p.id, p]));
  const pubMaker = (m: MakerRow) => ({ id: m.id, handle: m.handle, name: m.name, emoji: m.emoji, color: m.color, bio: m.bio, city: m.city, skills: json<string[]>(m.skills, []), interests: json<string[]>(m.interests, []), lookingFor: m.looking_for, xp: m.xp, level: levelOf(m.xp), isMe: !!m.is_me, connected: !!m.connected });
  const pubProject = (p: ProjectRow, owner?: MakerRow) => ({ id: p.id, slug: p.slug, name: p.name, tagline: p.tagline, emoji: p.emoji, color: p.color, stage: p.stage, tags: json<string[]>(p.tags, []), url: p.url, followers: p.followers, following: !!p.following, launchedWeek: p.launched_week, votes: p.votes, myVotes: p.my_votes, createdAt: p.created_at, owner: owner ? pubMaker(owner) : null });

  function grant(ws: string, kind: string, r: { xp?: number; gold?: number; diamonds?: number }, note: string) {
    const before = wallet(ws);
    const xp = r.xp ?? 0;
    const gold = r.gold ?? 0;
    let diamonds = r.diamonds ?? 0;
    const levelUp = levelOf(before.xp + xp) > levelOf(before.xp);
    if (levelUp) diamonds += 1;
    db().prepare('UPDATE workspaces SET xp = xp + ?, gold = gold + ?, diamonds = diamonds + ? WHERE id = ?').run(xp, gold, diamonds, ws);
    db().prepare('UPDATE makers SET xp = xp + ? WHERE workspace = ? AND is_me = 1').run(xp, ws);
    db().prepare('INSERT INTO ledger (id, workspace, kind, xp, gold, diamonds, note, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(newId(), ws, kind, xp, gold, diamonds, levelUp ? `${note} · Level up! +1 💎` : note, new Date().toISOString());
    return { xp, gold, diamonds, levelUp, level: levelOf(before.xp + xp) };
  }

  function hydratePosts(ws: string, rows: PostRow[]) {
    const makers = makersById(ws);
    const projects = projectsById(ws);
    const replies = db().prepare('SELECT * FROM replies WHERE workspace = ? ORDER BY created_at').all(ws) as (Row & { post_id: number; author_id: number })[];
    return rows.map((p) => {
      const proj = p.project_id ? projects.get(p.project_id) : undefined;
      return {
        id: p.id, type: p.type, body: p.body, cheers: p.cheers, cheered: !!p.cheered, awards: json<Record<string, number>>(p.awards, {}), createdAt: p.created_at,
        author: pubMaker(makers.get(p.author_id)!),
        project: proj ? { id: proj.id, slug: proj.slug, name: proj.name, emoji: proj.emoji, color: proj.color } : null,
        replies: replies.filter((r) => r.post_id === p.id).map((r) => ({ id: r.id, body: r.body, createdAt: r.created_at, author: pubMaker(makers.get(r.author_id)!) })),
      };
    });
  }

  app.get('/api/me', (req, res) => {
    const w = wallet(req.ws);
    const m = me(req.ws);
    const ledger = db().prepare('SELECT kind, xp, gold, diamonds, note, at FROM ledger WHERE workspace = ? ORDER BY at DESC LIMIT 12').all(req.ws);
    res.json({ maker: pubMaker(m), xp: w.xp, gold: w.gold, diamonds: w.diamonds, interests: json<string[]>(w.interests, []), progress: progress(w.xp), ledger });
  });

  app.put('/api/me/interests', (req, res) => {
    const parsed = z.object({ interests: z.array(z.enum(INTERESTS)).min(1).max(6) }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Pick 1 to 6 interests' });
    const s = JSON.stringify(parsed.data.interests);
    db().prepare('UPDATE workspaces SET interests = ? WHERE id = ?').run(s, req.ws);
    db().prepare('UPDATE makers SET interests = ? WHERE workspace = ? AND is_me = 1').run(s, req.ws);
    res.json({ interests: parsed.data.interests });
  });

  // ---- Feed ----
  app.get('/api/feed', (req, res) => {
    const type = String(req.query.type ?? '');
    const rows = (POST_TYPES as readonly string[]).includes(type)
      ? db().prepare('SELECT * FROM posts WHERE workspace = ? AND type = ? ORDER BY created_at DESC').all(req.ws, type)
      : db().prepare('SELECT * FROM posts WHERE workspace = ? ORDER BY created_at DESC').all(req.ws);
    res.json(hydratePosts(req.ws, rows as PostRow[]));
  });

  app.post('/api/posts', (req, res) => {
    const parsed = postInput.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Posts need a type and 3-600 characters', issues: parsed.error.issues });
    const { type, body, projectId } = parsed.data;
    const m = me(req.ws);
    if (projectId) {
      const p = db().prepare('SELECT owner_id FROM projects WHERE workspace = ? AND id = ?').get(req.ws, projectId) as { owner_id: number } | undefined;
      if (!p) return res.status(404).json({ error: 'Project not found' });
      if (p.owner_id !== m.id) return res.status(403).json({ error: 'You can only post updates to your own projects' });
    }
    const id = newId();
    db().prepare('INSERT INTO posts (id, workspace, author_id, project_id, type, body, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)').run(id, req.ws, m.id, projectId ?? null, type, body, new Date().toISOString());
    const reward = grant(req.ws, 'post', type === 'milestone' || type === 'launch' ? REWARDS.bigPost : REWARDS.post, `Posted a ${type}`);
    const row = db().prepare('SELECT * FROM posts WHERE id = ?').get(id) as PostRow;
    res.status(201).json({ post: hydratePosts(req.ws, [row])[0], reward });
  });

  const postOf = (req: Request) => db().prepare('SELECT * FROM posts WHERE workspace = ? AND id = ?').get(req.ws, Number(req.params.id)) as PostRow | undefined;

  app.post('/api/posts/:id/replies', (req, res) => {
    const post = postOf(req);
    if (!post) return res.status(404).json({ error: 'Post not found' });
    const parsed = z.object({ body: z.string().trim().min(2).max(400) }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Replies need 2-400 characters' });
    db().prepare('INSERT INTO replies (id, workspace, post_id, author_id, body, created_at) VALUES (?, ?, ?, ?, ?, ?)').run(newId(), req.ws, post.id, me(req.ws).id, parsed.data.body, new Date().toISOString());
    const reward = grant(req.ws, 'reply', REWARDS.reply, 'Gave feedback on a post');
    res.status(201).json({ post: hydratePosts(req.ws, [postOf(req)!])[0], reward });
  });

  app.post('/api/posts/:id/cheer', (req, res) => {
    const post = postOf(req);
    if (!post) return res.status(404).json({ error: 'Post not found' });
    const on = post.cheered ? 0 : 1;
    db().prepare('UPDATE posts SET cheered = ?, cheers = cheers + ? WHERE id = ?').run(on, on ? 1 : -1, post.id);
    res.json({ post: hydratePosts(req.ws, [postOf(req)!])[0] });
  });

  app.post('/api/posts/:id/award', (req, res) => {
    const post = postOf(req);
    if (!post) return res.status(404).json({ error: 'Post not found' });
    const parsed = z.object({ kind: z.enum(Object.keys(AWARDS) as [AwardKind, ...AwardKind[]]) }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Unknown award' });
    const m = me(req.ws);
    if (post.author_id === m.id) return res.status(400).json({ error: 'Awards are for other builders' });
    const a = AWARDS[parsed.data.kind];
    if (wallet(req.ws).gold < a.gold) return res.status(402).json({ error: `You need ${a.gold} Gold for ${a.label}. Post or reply to earn more.` });
    const awards = json<Record<string, number>>(post.awards, {});
    awards[parsed.data.kind] = (awards[parsed.data.kind] ?? 0) + 1;
    db().prepare('UPDATE posts SET awards = ? WHERE id = ?').run(JSON.stringify(awards), post.id);
    db().prepare('UPDATE makers SET xp = xp + ? WHERE id = ?').run(a.xp, post.author_id);
    const reward = grant(req.ws, 'award', { gold: -a.gold, xp: 2 }, `Gave ${a.emoji} ${a.label}`);
    res.json({ post: hydratePosts(req.ws, [postOf(req)!])[0], reward });
  });

  // ---- Projects ----
  app.get('/api/projects', (req, res) => {
    const makers = makersById(req.ws);
    const rows = db().prepare('SELECT * FROM projects WHERE workspace = ? ORDER BY followers DESC').all(req.ws) as ProjectRow[];
    const counts = new Map((db().prepare('SELECT project_id, COUNT(*) AS n FROM posts WHERE workspace = ? AND project_id IS NOT NULL GROUP BY project_id').all(req.ws) as { project_id: number; n: number }[]).map((r) => [r.project_id, r.n]));
    res.json(rows.map((p) => ({ ...pubProject(p, makers.get(p.owner_id)), updates: counts.get(p.id) ?? 0 })));
  });

  app.get('/api/projects/:slug', (req, res) => {
    const p = db().prepare('SELECT * FROM projects WHERE workspace = ? AND slug = ?').get(req.ws, req.params.slug) as ProjectRow | undefined;
    if (!p) return res.status(404).json({ error: 'Project not found' });
    const posts = db().prepare('SELECT * FROM posts WHERE workspace = ? AND project_id = ? ORDER BY created_at DESC').all(req.ws, p.id) as PostRow[];
    res.json({ ...pubProject(p, makersById(req.ws).get(p.owner_id)), timeline: hydratePosts(req.ws, posts) });
  });

  app.post('/api/projects', (req, res) => {
    const parsed = projectInput.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Projects need a name (2-40) and tagline (4-90)', issues: parsed.error.issues });
    const d = parsed.data;
    let slug = slugify(d.name);
    while (db().prepare('SELECT 1 FROM projects WHERE workspace = ? AND slug = ?').get(req.ws, slug)) slug = `${slugify(d.name)}-${Math.random().toString(36).slice(2, 5)}`;
    const id = newId();
    const color = PALETTE[Math.floor(Math.random() * PALETTE.length)];
    db().prepare('INSERT INTO projects (id, workspace, slug, name, tagline, emoji, color, stage, tags, url, owner_id, followers, following, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, ?)')
      .run(id, req.ws, slug, d.name, d.tagline, d.emoji, color, d.stage, JSON.stringify(d.tags), d.url, me(req.ws).id, new Date().toISOString());
    const reward = grant(req.ws, 'project', REWARDS.project, `Created project ${d.name}`);
    res.status(201).json({ project: pubProject(db().prepare('SELECT * FROM projects WHERE id = ?').get(id) as ProjectRow, me(req.ws)), reward });
  });

  app.post('/api/projects/:slug/follow', (req, res) => {
    const p = db().prepare('SELECT * FROM projects WHERE workspace = ? AND slug = ?').get(req.ws, req.params.slug) as ProjectRow | undefined;
    if (!p) return res.status(404).json({ error: 'Project not found' });
    const on = p.following ? 0 : 1;
    db().prepare('UPDATE projects SET following = ?, followers = followers + ? WHERE id = ?').run(on, on ? 1 : -1, p.id);
    res.json({ following: !!on, followers: p.followers + (on ? 1 : -1) });
  });

  // ---- Launchpad ----
  app.get('/api/launchpad', (req, res) => {
    const week = weekOf();
    const makers = makersById(req.ws);
    const rows = db().prepare('SELECT * FROM projects WHERE workspace = ? AND launched_week = ? ORDER BY votes DESC, created_at').all(req.ws, week) as ProjectRow[];
    const mine = (db().prepare('SELECT * FROM projects WHERE workspace = ? AND owner_id = ? AND (launched_week IS NULL OR launched_week != ?)').all(req.ws, me(req.ws).id, week) as ProjectRow[]).map((p) => pubProject(p));
    res.json({ week, voteCost: VOTE_COST, maxVotes: MAX_VOTES_PER_PROJECT, ranking: rows.map((p, i) => ({ rank: i + 1, ...pubProject(p, makers.get(p.owner_id)) })), launchable: mine });
  });

  app.post('/api/launchpad/:id/vote', (req, res) => {
    const p = db().prepare('SELECT * FROM projects WHERE workspace = ? AND id = ?').get(req.ws, Number(req.params.id)) as ProjectRow | undefined;
    if (!p || p.launched_week !== weekOf()) return res.status(404).json({ error: 'Project is not launching this week' });
    if (p.owner_id === me(req.ws).id) return res.status(400).json({ error: "You can't vote for your own launch" });
    if (p.my_votes >= MAX_VOTES_PER_PROJECT) return res.status(400).json({ error: `Max ${MAX_VOTES_PER_PROJECT} votes per project` });
    if (wallet(req.ws).gold < VOTE_COST) return res.status(402).json({ error: `Votes cost ${VOTE_COST} Gold. Post or reply to earn more.` });
    db().prepare('UPDATE projects SET votes = votes + 1, my_votes = my_votes + 1 WHERE id = ?').run(p.id);
    const reward = grant(req.ws, 'vote', { gold: -VOTE_COST, xp: 1 }, `Voted for ${p.name}`);
    res.json({ votes: p.votes + 1, myVotes: p.my_votes + 1, reward });
  });

  app.post('/api/launchpad/:id/launch', (req, res) => {
    const p = db().prepare('SELECT * FROM projects WHERE workspace = ? AND id = ?').get(req.ws, Number(req.params.id)) as ProjectRow | undefined;
    if (!p) return res.status(404).json({ error: 'Project not found' });
    if (p.owner_id !== me(req.ws).id) return res.status(403).json({ error: 'Only the owner can launch a project' });
    if (p.launched_week === weekOf()) return res.status(400).json({ error: 'Already launching this week' });
    db().prepare('UPDATE projects SET launched_week = ?, votes = 0, my_votes = 0 WHERE id = ?').run(weekOf(), p.id);
    db().prepare('INSERT INTO posts (id, workspace, author_id, project_id, type, body, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(newId(), req.ws, p.owner_id, p.id, 'launch', `${p.name} just joined this week's Launchpad: ${p.tagline}. Votes and feedback welcome!`, new Date().toISOString());
    const reward = grant(req.ws, 'launch', REWARDS.launch, `Launched ${p.name}`);
    res.json({ ok: true, reward });
  });

  // ---- Collaborator matching ----
  app.get('/api/matches', (req, res) => {
    const w = wallet(req.ws);
    const m = me(req.ws);
    const myInterests = json<string[]>(w.interests, []);
    const mySkills = json<string[]>(m.skills, []);
    const others = db().prepare('SELECT * FROM makers WHERE workspace = ? AND is_me = 0').all(req.ws) as MakerRow[];
    const out = others.map((o) => ({ maker: pubMaker(o), ...matchScore({ myInterests, mySkills, theirInterests: json(o.interests, []), theirSkills: json(o.skills, []), theirLookingFor: o.looking_for }) }))
      .sort((a, b) => b.score - a.score);
    res.json(out);
  });

  app.post('/api/makers/:id/connect', (req, res) => {
    const o = db().prepare('SELECT * FROM makers WHERE workspace = ? AND id = ? AND is_me = 0').get(req.ws, Number(req.params.id)) as MakerRow | undefined;
    if (!o) return res.status(404).json({ error: 'Maker not found' });
    const on = o.connected ? 0 : 1;
    db().prepare('UPDATE makers SET connected = ? WHERE id = ?').run(on, o.id);
    res.json({ connected: !!on });
  });

  app.post('/api/reset', (req, res) => {
    resetWorkspace(req.ws);
    res.json({ ok: true });
  });

  app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }));
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error(err);
    res.status(500).json({ error: 'Something went wrong' });
  });
  return app;
}

const app = createApp();
export default app;
