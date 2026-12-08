import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';

const app = createApp();
const WS = 'ws-test-one';
const api = (m: 'get' | 'post' | 'put', url: string) => request(app)[m](url).set('x-workspace', WS);

describe('Makerhood API', () => {
  it('reports health', async () => {
    const r = await request(app).get('/api/health');
    expect(r.status).toBe(200);
    expect(r.body.status).toBe('ok');
  });

  it('seeds a demo workspace with feed, projects, launchpad and wallet', async () => {
    const feed = await api('get', '/api/feed');
    expect(feed.body.length).toBeGreaterThanOrEqual(10);
    expect(feed.body[0].author.name).toBeTruthy();
    const projects = await api('get', '/api/projects');
    expect(projects.body.length).toBe(8);
    const lp = await api('get', '/api/launchpad');
    expect(lp.body.ranking.length).toBeGreaterThan(3);
    expect(lp.body.ranking[0].votes).toBeGreaterThanOrEqual(lp.body.ranking[1].votes);
    const me = await api('get', '/api/me');
    expect(me.body.gold).toBe(60);
  });

  it('rewards posting and replying with XP and Gold', async () => {
    const before = (await api('get', '/api/me')).body;
    const projects = (await api('get', '/api/projects')).body as { id: number; slug: string; owner: { isMe: boolean } }[];
    const mine = projects.find((p) => p.owner.isMe)!;
    const post = await api('post', '/api/posts').send({ type: 'milestone', body: 'Shipped dark mode for NightOwl', projectId: mine.id });
    expect(post.status).toBe(201);
    expect(post.body.reward.xp).toBe(15);
    const reply = await api('post', `/api/posts/${post.body.post.id}/replies`).send({ body: 'Thanks everyone!' });
    expect(reply.body.post.replies).toHaveLength(1);
    const after = (await api('get', '/api/me')).body;
    expect(after.xp).toBe(before.xp + 19);
    expect(after.gold).toBe(before.gold + 10);
    const timeline = await api('get', `/api/projects/${mine.slug}`);
    expect(timeline.body.timeline.some((p: { body: string }) => p.body.includes('dark mode'))).toBe(true);
  });

  it('rejects posting to someone else’s project and invalid posts', async () => {
    const projects = (await api('get', '/api/projects')).body as { id: number; owner: { isMe: boolean } }[];
    const other = projects.find((p) => !p.owner.isMe)!;
    expect((await api('post', '/api/posts').send({ type: 'progress', body: 'hello there', projectId: other.id })).status).toBe(403);
    expect((await api('post', '/api/posts').send({ type: 'nope', body: 'x' })).status).toBe(400);
  });

  it('spends Gold on awards and launch votes, with limits', async () => {
    const feed = (await api('get', '/api/feed')).body as { id: number; author: { isMe: boolean } }[];
    const target = feed.find((p) => !p.author.isMe)!;
    const g0 = (await api('get', '/api/me')).body.gold;
    const aw = await api('post', `/api/posts/${target.id}/award`).send({ kind: 'spark' });
    expect(aw.status).toBe(200);
    expect(aw.body.post.awards.spark).toBeGreaterThanOrEqual(1);
    expect((await api('get', '/api/me')).body.gold).toBe(g0 - 10);
    const lp = (await api('get', '/api/launchpad')).body;
    const p = lp.ranking.find((r: { owner: { isMe: boolean } }) => !r.owner.isMe);
    for (let i = 0; i < 3; i++) expect((await api('post', `/api/launchpad/${p.id}/vote`)).status).toBe(200);
    expect((await api('post', `/api/launchpad/${p.id}/vote`)).status).toBe(400);
  });

  it('launches my project and ranks matches', async () => {
    const lp = (await api('get', '/api/launchpad')).body;
    const mine = lp.launchable[0];
    const r = await api('post', `/api/launchpad/${mine.id}/launch`);
    expect(r.body.reward.diamonds).toBeGreaterThanOrEqual(1);
    const lp2 = (await api('get', '/api/launchpad')).body;
    expect(lp2.ranking.some((x: { id: number }) => x.id === mine.id)).toBe(true);
    const matches = (await api('get', '/api/matches')).body;
    expect(matches[0].score).toBeGreaterThanOrEqual(matches[matches.length - 1].score);
    const c = await api('post', `/api/makers/${matches[0].maker.id}/connect`);
    expect(c.body.connected).toBe(true);
  });

  it('isolates workspaces and resets', async () => {
    const other = await request(app).get('/api/me').set('x-workspace', 'ws-test-two');
    expect(other.body.gold).toBe(60);
    await api('post', '/api/reset');
    expect((await api('get', '/api/me')).body.gold).toBe(60);
    expect((await request(app).get('/api/me').set('x-workspace', 'BAD ID!')).status).toBe(400);
  });

  it('syncs a workspace snapshot through the envelope', async () => {
    const r = await request(app).post('/api/__run').set('x-workspace', 'ws-sync-1').send({ method: 'GET', url: '/api/me' });
    expect(r.body.status).toBe(200);
    expect(r.body.snap.posts.length).toBeGreaterThan(5);
    expect(r.body.tag).toBeTruthy();
  });
});
