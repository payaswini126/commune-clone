import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import { seedWorkspace } from './seed.js';

export type DB = Database.Database;

function resolveFile(): string {
  if (process.env.SQLITE_FILE) return process.env.SQLITE_FILE;
  // Vercel functions only have a writable /tmp.
  if (process.env.VERCEL) return '/tmp/makerhood.sqlite';
  const dir = path.resolve(process.cwd(), 'data');
  fs.mkdirSync(dir, { recursive: true });
  return path.join(dir, 'makerhood.sqlite');
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS workspaces (
  id TEXT PRIMARY KEY,
  xp INTEGER NOT NULL DEFAULT 0,
  gold INTEGER NOT NULL DEFAULT 0,
  diamonds INTEGER NOT NULL DEFAULT 0,
  interests TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS makers (
  id INTEGER PRIMARY KEY,
  workspace TEXT NOT NULL,
  handle TEXT NOT NULL,
  name TEXT NOT NULL,
  emoji TEXT NOT NULL,
  color TEXT NOT NULL,
  bio TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  skills TEXT NOT NULL DEFAULT '[]',
  interests TEXT NOT NULL DEFAULT '[]',
  looking_for TEXT NOT NULL DEFAULT '',
  xp INTEGER NOT NULL DEFAULT 0,
  is_me INTEGER NOT NULL DEFAULT 0,
  connected INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_makers_ws ON makers(workspace);
CREATE TABLE IF NOT EXISTS projects (
  id INTEGER PRIMARY KEY,
  workspace TEXT NOT NULL,
  slug TEXT NOT NULL,
  name TEXT NOT NULL,
  tagline TEXT NOT NULL,
  emoji TEXT NOT NULL,
  color TEXT NOT NULL,
  stage TEXT NOT NULL,
  tags TEXT NOT NULL DEFAULT '[]',
  url TEXT NOT NULL DEFAULT '',
  owner_id INTEGER NOT NULL,
  followers INTEGER NOT NULL DEFAULT 0,
  following INTEGER NOT NULL DEFAULT 0,
  launched_week TEXT,
  votes INTEGER NOT NULL DEFAULT 0,
  my_votes INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_projects_ws ON projects(workspace);
CREATE TABLE IF NOT EXISTS posts (
  id INTEGER PRIMARY KEY,
  workspace TEXT NOT NULL,
  author_id INTEGER NOT NULL,
  project_id INTEGER,
  type TEXT NOT NULL,
  body TEXT NOT NULL,
  cheers INTEGER NOT NULL DEFAULT 0,
  cheered INTEGER NOT NULL DEFAULT 0,
  awards TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_posts_ws ON posts(workspace, created_at);
CREATE TABLE IF NOT EXISTS replies (
  id INTEGER PRIMARY KEY,
  workspace TEXT NOT NULL,
  post_id INTEGER NOT NULL,
  author_id INTEGER NOT NULL,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_replies_post ON replies(workspace, post_id);
CREATE TABLE IF NOT EXISTS ledger (
  id INTEGER PRIMARY KEY,
  workspace TEXT NOT NULL,
  kind TEXT NOT NULL,
  xp INTEGER NOT NULL DEFAULT 0,
  gold INTEGER NOT NULL DEFAULT 0,
  diamonds INTEGER NOT NULL DEFAULT 0,
  note TEXT NOT NULL,
  at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_ledger_ws ON ledger(workspace, at);
`;

let db: DB | null = null;

export function getDb(): DB {
  if (db) return db;
  let file = resolveFile();
  try {
    db = new Database(file);
  } catch (err) {
    console.warn(`Could not open ${file}, falling back to in-memory SQLite`, err);
    file = ':memory:';
    db = new Database(file);
  }
  if (file !== ':memory:') db.pragma('journal_mode = WAL');
  db.exec(SCHEMA);
  return db;
}

export const WS_TABLES = ['workspaces', 'makers', 'projects', 'posts', 'replies', 'ledger'] as const;

/** Creates the workspace and loads demo data the first time it is seen. */
export function ensureWorkspace(id: string): void {
  const d = getDb();
  if (d.prepare('SELECT id FROM workspaces WHERE id = ?').get(id)) return;
  d.transaction(() => seedWorkspace(d, id))();
}

export function resetWorkspace(id: string): void {
  const d = getDb();
  d.transaction(() => {
    for (const t of WS_TABLES) d.prepare(`DELETE FROM ${t} WHERE ${t === 'workspaces' ? 'id' : 'workspace'} = ?`).run(id);
    seedWorkspace(d, id);
  })();
}
