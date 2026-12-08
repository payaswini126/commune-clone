import { syncFetch } from './wsync';

export type PostType = 'idea' | 'progress' | 'question' | 'feedback' | 'milestone' | 'launch' | 'lesson';
export type AwardKind = 'spark' | 'helpful' | 'rocket';

export interface Maker { id: number; handle: string; name: string; emoji: string; color: string; bio: string; city: string; skills: string[]; interests: string[]; lookingFor: string; xp: number; level: number; isMe: boolean; connected: boolean }
export interface Reply { id: number; body: string; createdAt: string; author: Maker }
export interface Post { id: number; type: PostType; body: string; cheers: number; cheered: boolean; awards: Partial<Record<AwardKind, number>>; createdAt: string; author: Maker; project: { id: number; slug: string; name: string; emoji: string; color: string } | null; replies: Reply[] }
export interface Project { id: number; slug: string; name: string; tagline: string; emoji: string; color: string; stage: string; tags: string[]; url: string; followers: number; following: boolean; launchedWeek: string | null; votes: number; myVotes: number; createdAt: string; owner: Maker | null; updates?: number; rank?: number }
export interface Reward { xp: number; gold: number; diamonds: number; levelUp: boolean; level: number }
export interface Me { maker: Maker; xp: number; gold: number; diamonds: number; interests: string[]; progress: { level: number; from: number; to: number; pct: number }; ledger: { kind: string; xp: number; gold: number; diamonds: number; note: string; at: string }[] }
export interface Launchpad { week: string; voteCost: number; maxVotes: number; ranking: Project[]; launchable: Project[] }
export interface Match { maker: Maker; score: number; shared: string[]; complements: string[]; wantsYou: boolean }

export const POST_TYPES: { id: PostType; label: string; emoji: string; color: string }[] = [
  { id: 'progress', label: 'Progress', emoji: '🛠️', color: '#BDEFD5' },
  { id: 'milestone', label: 'Milestone', emoji: '🏁', color: '#DFFF3A' },
  { id: 'feedback', label: 'Feedback ask', emoji: '🔍', color: '#F7A8D8' },
  { id: 'question', label: 'Question', emoji: '❓', color: '#6FA8F5' },
  { id: 'idea', label: 'Idea', emoji: '💭', color: '#F9D65C' },
  { id: 'launch', label: 'Launch', emoji: '🚀', color: '#F26B5B' },
  { id: 'lesson', label: 'Lesson', emoji: '📓', color: '#A99BF0' },
];
export const typeMeta = (t: PostType) => POST_TYPES.find((p) => p.id === t) ?? POST_TYPES[0];

export const AWARDS: { id: AwardKind; emoji: string; label: string; gold: number }[] = [
  { id: 'spark', emoji: '🔥', label: 'Spark', gold: 10 },
  { id: 'helpful', emoji: '💡', label: 'Super helpful', gold: 15 },
  { id: 'rocket', emoji: '🚀', label: 'Rocket fuel', gold: 25 },
];

export const INTERESTS = ['ai', 'devtools', 'climate', 'fintech', 'health', 'education', 'design', 'creator-tools', 'productivity', 'open-source', 'games', 'community'];

function workspaceId(): string {
  const key = 'makerhood.workspace';
  try {
    let id = localStorage.getItem(key);
    if (!id) {
      id = `ws-${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
      localStorage.setItem(key, id);
    }
    return id;
  } catch {
    return 'demo';
  }
}

async function call<T>(method: string, url: string, body?: unknown): Promise<T> {
  const res = await syncFetch(url, {
    method,
    headers: { 'x-workspace': workspaceId(), ...(body !== undefined ? { 'content-type': 'application/json' } : {}) },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error ?? `Request failed (${res.status})`);
  return data as T;
}

export const api = {
  me: () => call<Me>('GET', '/api/me'),
  setInterests: (interests: string[]) => call<{ interests: string[] }>('PUT', '/api/me/interests', { interests }),
  feed: (type?: PostType | '') => call<Post[]>('GET', `/api/feed${type ? `?type=${type}` : ''}`),
  createPost: (b: { type: PostType; body: string; projectId?: number | null }) => call<{ post: Post; reward: Reward }>('POST', '/api/posts', b),
  reply: (id: number, body: string) => call<{ post: Post; reward: Reward }>('POST', `/api/posts/${id}/replies`, { body }),
  cheer: (id: number) => call<{ post: Post }>('POST', `/api/posts/${id}/cheer`, {}),
  award: (id: number, kind: AwardKind) => call<{ post: Post; reward: Reward }>('POST', `/api/posts/${id}/award`, { kind }),
  projects: () => call<Project[]>('GET', '/api/projects'),
  project: (slug: string) => call<Project & { timeline: Post[] }>('GET', `/api/projects/${encodeURIComponent(slug)}`),
  createProject: (b: { name: string; tagline: string; emoji: string; stage: string; tags: string[]; url: string }) => call<{ project: Project; reward: Reward }>('POST', '/api/projects', b),
  follow: (slug: string) => call<{ following: boolean; followers: number }>('POST', `/api/projects/${encodeURIComponent(slug)}/follow`, {}),
  launchpad: () => call<Launchpad>('GET', '/api/launchpad'),
  vote: (id: number) => call<{ votes: number; myVotes: number; reward: Reward }>('POST', `/api/launchpad/${id}/vote`, {}),
  launch: (id: number) => call<{ ok: true; reward: Reward }>('POST', `/api/launchpad/${id}/launch`, {}),
  matches: () => call<Match[]>('GET', '/api/matches'),
  connect: (id: number) => call<{ connected: boolean }>('POST', `/api/makers/${id}/connect`, {}),
  reset: () => call<{ ok: true }>('POST', '/api/reset', {}),
};

export function timeAgo(iso: string): string {
  const s = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.round(h / 24)}d ago`;
}
