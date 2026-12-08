import type Database from 'better-sqlite3';
import { newId } from './ids.js';

export const POST_TYPES = ['idea', 'progress', 'question', 'feedback', 'milestone', 'launch', 'lesson'] as const;
export type PostType = (typeof POST_TYPES)[number];
export const STAGES = ['idea', 'building', 'beta', 'live'] as const;
export const INTERESTS = ['ai', 'devtools', 'climate', 'fintech', 'health', 'education', 'design', 'creator-tools', 'productivity', 'open-source', 'games', 'community'] as const;

export const AWARDS = {
  spark: { emoji: '🔥', label: 'Spark', gold: 10, xp: 8 },
  helpful: { emoji: '💡', label: 'Super helpful', gold: 15, xp: 12 },
  rocket: { emoji: '🚀', label: 'Rocket fuel', gold: 25, xp: 20 },
} as const;
export type AwardKind = keyof typeof AWARDS;

/** ISO week label such as "2026-W50". */
export function weekOf(d = new Date()): string {
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((t.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${t.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

const MAKERS = [
  { handle: 'you', name: 'You (demo maker)', emoji: '🦊', color: '#DFFF3A', bio: 'Building a habit tracker for night owls in my evenings.', city: 'Bengaluru', skills: ['react', 'typescript', 'ui design'], interests: ['productivity', 'design', 'ai'], looking_for: 'a backend or growth partner', xp: 0, me: 1 },
  { handle: 'mira', name: 'Mira Osei', emoji: '🐙', color: '#A99BF0', bio: 'Ex-data engineer turning spreadsheets into calm dashboards.', city: 'Accra', skills: ['python', 'postgres', 'data viz'], interests: ['fintech', 'productivity', 'open-source'], looking_for: 'a frontend designer', xp: 640 },
  { handle: 'theo', name: 'Theo Lindqvist', emoji: '🦉', color: '#F9D65C', bio: 'Solo founder, shipping tiny tools for podcasters.', city: 'Stockholm', skills: ['node', 'audio', 'marketing'], interests: ['creator-tools', 'ai', 'community'], looking_for: 'a co-founder who loves UX', xp: 410 },
  { handle: 'aanya', name: 'Aanya Rao', emoji: '🐝', color: '#BDEFD5', bio: 'Climate nerd. Building carbon receipts for small cafes.', city: 'Pune', skills: ['go', 'aws', 'product'], interests: ['climate', 'fintech', 'community'], looking_for: 'a React developer', xp: 890 },
  { handle: 'juno', name: 'Juno Park', emoji: '🐧', color: '#F7A8D8', bio: 'Designer who codes. Making study rooms feel cozy online.', city: 'Seoul', skills: ['figma', 'react', 'motion'], interests: ['education', 'design', 'community'], looking_for: 'a backend engineer', xp: 520 },
  { handle: 'kofi', name: 'Kofi Mensah', emoji: '🦁', color: '#F26B5B', bio: 'Growth marketer learning to build my own SaaS.', city: 'London', skills: ['growth', 'seo', 'copywriting'], interests: ['productivity', 'ai', 'creator-tools'], looking_for: 'a technical co-founder', xp: 300 },
  { handle: 'lena', name: 'Lena Fischer', emoji: '🐢', color: '#6FA8F5', bio: 'Rust + WASM tinkerer. Open-source devtools only.', city: 'Berlin', skills: ['rust', 'wasm', 'cli'], interests: ['devtools', 'open-source', 'games'], looking_for: 'docs and community help', xp: 1180 },
  { handle: 'sam', name: 'Sam Rivera', emoji: '🐼', color: '#C9F25B', bio: 'Nurse by day, building shift-swap software by night.', city: 'Austin', skills: ['nursing ops', 'no-code', 'sales'], interests: ['health', 'productivity', 'community'], looking_for: 'a full-stack developer', xp: 260 },
  { handle: 'ivy', name: 'Ivy Chen', emoji: '🦄', color: '#A99BF0', bio: 'ML engineer. Small models, big kindness.', city: 'Toronto', skills: ['python', 'ml', 'llms'], interests: ['ai', 'education', 'health'], looking_for: 'a product-minded designer', xp: 970 },
];

const PROJECTS = [
  { slug: 'nightowl', name: 'NightOwl', tagline: 'Habits that start after 10pm', emoji: '🌙', color: '#A99BF0', stage: 'building', tags: ['productivity', 'design'], owner: 'you', followers: 12, launched: false },
  { slug: 'ledgerly', name: 'Ledgerly', tagline: 'Friendly cashflow dashboards for freelancers', emoji: '📒', color: '#BDEFD5', stage: 'beta', tags: ['fintech', 'productivity'], owner: 'mira', followers: 88, launched: true },
  { slug: 'podsnip', name: 'PodSnip', tagline: 'Turn long episodes into shareable clips', emoji: '🎙️', color: '#F9D65C', stage: 'live', tags: ['creator-tools', 'ai'], owner: 'theo', followers: 143, launched: true },
  { slug: 'cuppa-carbon', name: 'Cuppa Carbon', tagline: 'Carbon receipts for every coffee sold', emoji: '☕', color: '#C9F25B', stage: 'beta', tags: ['climate', 'fintech'], owner: 'aanya', followers: 61, launched: true },
  { slug: 'studynook', name: 'StudyNook', tagline: 'Cozy co-study rooms with lo-fi timers', emoji: '📚', color: '#F7A8D8', stage: 'building', tags: ['education', 'community'], owner: 'juno', followers: 47, launched: true },
  { slug: 'wasmlab', name: 'WasmLab', tagline: 'A playground to profile WASM in the browser', emoji: '🧪', color: '#6FA8F5', stage: 'live', tags: ['devtools', 'open-source'], owner: 'lena', followers: 210, launched: false },
  { slug: 'shiftswap', name: 'ShiftSwap', tagline: 'Trade hospital shifts without the group chat chaos', emoji: '🔁', color: '#F26B5B', stage: 'idea', tags: ['health', 'productivity'], owner: 'sam', followers: 19, launched: false },
  { slug: 'tinytutor', name: 'TinyTutor', tagline: 'A pocket tutor that runs fully on-device', emoji: '🤖', color: '#F9D65C', stage: 'beta', tags: ['ai', 'education'], owner: 'ivy', followers: 96, launched: true },
];

const POSTS: { by: string; project?: string; type: PostType; body: string; hoursAgo: number; cheers: number; awards?: Record<string, number>; replies?: [string, string][] }[] = [
  { by: 'theo', project: 'podsnip', type: 'milestone', body: 'PodSnip just crossed 1,000 clips exported. Most popular length is 47 seconds, which I did not expect at all.', hoursAgo: 2, cheers: 34, awards: { rocket: 2, spark: 3 }, replies: [['mira', 'Huge! Are people sharing them mostly on short-video apps?'], ['theo', 'About 60% short-video, the rest go to newsletters.']] },
  { by: 'juno', project: 'studynook', type: 'feedback', body: 'Redesigned the room lobby. Does the new timer feel calm or sleepy? Honest takes welcome.', hoursAgo: 4, cheers: 18, awards: { helpful: 1 }, replies: [['ivy', 'Calm! Maybe make the start button a bit warmer so it invites action.']] },
  { by: 'you', project: 'nightowl', type: 'progress', body: 'Day 9 of NightOwl: streaks now survive past midnight, so a 1am check-in still counts for "today".', hoursAgo: 6, cheers: 9 },
  { by: 'aanya', project: 'cuppa-carbon', type: 'question', body: 'For cafe owners: would you rather see carbon per cup or per day? Trying to pick the default view.', hoursAgo: 9, cheers: 12, replies: [['kofi', 'Per cup. It is the number a customer can picture.'], ['sam', 'Per cup on the receipt, per day in the owner dashboard?']] },
  { by: 'lena', project: 'wasmlab', type: 'lesson', body: 'Lesson from shipping WasmLab: publish the boring docs first. Issues dropped by half once the setup guide existed.', hoursAgo: 14, cheers: 41, awards: { helpful: 3 } },
  { by: 'kofi', type: 'idea', body: 'Idea: a tool that rewrites your landing page headline for five different audiences and A/B tests them for you.', hoursAgo: 20, cheers: 7, replies: [['theo', 'I would pay for that on day one.']] },
  { by: 'ivy', project: 'tinytutor', type: 'launch', body: 'TinyTutor is on the Launchpad this week! It explains fractions with zero network calls. Votes and feedback appreciated.', hoursAgo: 26, cheers: 52, awards: { rocket: 1, spark: 4 } },
  { by: 'mira', project: 'ledgerly', type: 'progress', body: 'Ledgerly can now import bank CSVs from 14 banks. Next up: guessing tax categories with fewer clicks.', hoursAgo: 31, cheers: 15 },
  { by: 'sam', project: 'shiftswap', type: 'idea', body: 'Validating ShiftSwap: interviewed 11 nurses, 9 said swaps happen in a messy group chat. Building a waitlist next.', hoursAgo: 40, cheers: 22, awards: { spark: 1 }, replies: [['aanya', 'Talk to charge nurses too, they approve the swaps.']] },
  { by: 'juno', project: 'studynook', type: 'milestone', body: 'StudyNook hosted its first 100-person study session. Everyone muted, everyone focused. Magic.', hoursAgo: 52, cheers: 37, awards: { rocket: 1 } },
  { by: 'theo', type: 'question', body: 'How are you all pricing your first paid tier? Flat monthly or usage-based?', hoursAgo: 60, cheers: 11, replies: [['lena', 'Flat. Usage pricing scared my first users.']] },
  { by: 'aanya', project: 'cuppa-carbon', type: 'launch', body: 'Cuppa Carbon is live on the Launchpad. 6 cafes in Pune are already printing carbon receipts.', hoursAgo: 70, cheers: 29, awards: { spark: 2 } },
];

export function seedWorkspace(d: Database.Database, ws: string): void {
  const now = Date.now();
  const iso = (hoursAgo: number) => new Date(now - hoursAgo * 3600_000).toISOString();
  const week = weekOf();
  d.prepare('INSERT OR IGNORE INTO workspaces (id, xp, gold, diamonds, interests, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .run(ws, 120, 60, 1, JSON.stringify(MAKERS[0].interests), iso(0));

  const makerId: Record<string, number> = {};
  const insMaker = d.prepare(`INSERT INTO makers (id, workspace, handle, name, emoji, color, bio, city, skills, interests, looking_for, xp, is_me)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  for (const m of MAKERS) {
    const id = newId();
    makerId[m.handle] = id;
    insMaker.run(id, ws, m.handle, m.name, m.emoji, m.color, m.bio, m.city, JSON.stringify(m.skills), JSON.stringify(m.interests), m.looking_for, m.xp, m.me ? 1 : 0);
  }

  const projectId: Record<string, number> = {};
  const insProject = d.prepare(`INSERT INTO projects (id, workspace, slug, name, tagline, emoji, color, stage, tags, owner_id, followers, launched_week, votes, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  PROJECTS.forEach((p, i) => {
    const id = newId();
    projectId[p.slug] = id;
    const votes = p.launched ? [0, 58, 41, 33, 27, 0, 0, 49][i] : 0;
    insProject.run(id, ws, p.slug, p.name, p.tagline, p.emoji, p.color, p.stage, JSON.stringify(p.tags), makerId[p.owner], p.followers, p.launched ? week : null, votes, iso(400 - i * 30));
  });

  const insPost = d.prepare(`INSERT INTO posts (id, workspace, author_id, project_id, type, body, cheers, awards, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  const insReply = d.prepare('INSERT INTO replies (id, workspace, post_id, author_id, body, created_at) VALUES (?, ?, ?, ?, ?, ?)');
  for (const p of POSTS) {
    const id = newId();
    insPost.run(id, ws, makerId[p.by], p.project ? projectId[p.project] : null, p.type, p.body, p.cheers, JSON.stringify(p.awards ?? {}), iso(p.hoursAgo));
    (p.replies ?? []).forEach(([by, body], i) => insReply.run(newId(), ws, id, makerId[by], body, iso(p.hoursAgo - 0.5 - i * 0.5)));
  }

  const insLedger = d.prepare('INSERT INTO ledger (id, workspace, kind, xp, gold, diamonds, note, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
  insLedger.run(newId(), ws, 'welcome', 100, 50, 1, 'Welcome bonus for joining Makerhood', iso(8));
  insLedger.run(newId(), ws, 'post', 20, 10, 0, 'Shared a progress update on NightOwl', iso(6));
}
