/** Pure helpers for rewards and matching (unit-tested in tests/logic.test.ts). */
export const levelOf = (xp: number) => Math.floor(Math.sqrt(Math.max(0, xp) / 50)) + 1;
export const xpForLevel = (level: number) => (level - 1) ** 2 * 50;

export function progress(xp: number) {
  const level = levelOf(xp);
  const from = xpForLevel(level);
  const to = xpForLevel(level + 1);
  return { level, from, to, pct: Math.round(((xp - from) / (to - from)) * 100) };
}

export const REWARDS = {
  post: { xp: 10, gold: 5 },
  bigPost: { xp: 15, gold: 8 }, // milestones and launches
  reply: { xp: 4, gold: 2 },
  launch: { xp: 30, gold: 0, diamonds: 1 },
  project: { xp: 20, gold: 10 },
} as const;

export const VOTE_COST = 5;
export const MAX_VOTES_PER_PROJECT = 3;

export interface MatchInput {
  myInterests: string[];
  mySkills: string[];
  theirInterests: string[];
  theirSkills: string[];
  theirLookingFor: string;
}

/**
 * Collaborator match score (0-99): shared interests carry most of the weight, complementary skills
 * (things they can do that you can't) add a bonus, and a nudge if what they look for matches your skills.
 */
export function matchScore(m: MatchInput): { score: number; shared: string[]; complements: string[]; wantsYou: boolean } {
  const mine = new Set(m.myInterests.map((s) => s.toLowerCase()));
  const shared = m.theirInterests.filter((i) => mine.has(i.toLowerCase()));
  const mySkills = new Set(m.mySkills.map((s) => s.toLowerCase()));
  const complements = m.theirSkills.filter((s) => !mySkills.has(s.toLowerCase()));
  const looking = m.theirLookingFor.toLowerCase();
  const wantsYou = m.mySkills.some((s) => looking.includes(s.toLowerCase().split(' ')[0])) || (/front|design|ux|react/.test(looking) && mySkills.has('react'));
  const union = new Set([...mine, ...m.theirInterests.map((s) => s.toLowerCase())]).size || 1;
  const score = Math.min(99, Math.round(18 + (shared.length / union) * 55 + Math.min(complements.length, 3) * 6 + (wantsYou ? 12 : 0)));
  return { score, shared, complements, wantsYou };
}

export function slugify(name: string): string {
  return name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'project';
}
