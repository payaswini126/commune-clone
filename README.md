# 🏡 Makerhood: a Commune clone (educational)

**Makerhood** is a cozy home base for founders and indie makers: share progress in a feed, keep a public build timeline for each project, launch on a weekly Launchpad, find collaborators and earn **XP, Gold and Diamonds** for helping others.

> **Educational clone.** This project is inspired by **[Commune](https://commune.build/)**, which I found on **[BetaList (United States region)](https://betalist.com/regions/united-states)** ([Commune's BetaList listing](https://betalist.com/startups/commune-2)). It was built to learn and practise; it is not affiliated with or endorsed by Commune. All code, copy, illustrations and the "Makerhood" brand are my own. No logos, images, trademarks or text were copied from the original. All people, projects and posts are fictional demo data.

## What the original does
Commune is a community platform where founders, builders and indie makers post updates, gather feedback, give their projects a page with a timeline, launch on a merit-based Launchpad, get matched with collaborators and earn XP/Gold/Diamonds for contributing. Makerhood re-creates that core loop end to end with my own design.

## Live demo
**https://commune-clone.vercel.app** (to be imported on Vercel; see *Deploy* below).

## Features
- **Playful landing page**: an interactive "builder constellation" hero (canvas). Move the cursor to gather makers and light up links, drag a bubble to fling it, scroll to send them up. Includes mono HUD telemetry (coordinates, link count, lift %), a "Scroll to continue" cue, floating stickers, marquee strips, a bento grid with clip-path wipes, count-up stats and an Earn/Spend segmented toggle using View Transitions.
- **Feed** with 7 post types (progress, milestone, feedback ask, question, idea, launch, lesson), type filters, cheers, threaded replies and **awards** (🔥 Spark 10 Gold, 💡 Super helpful 15 Gold, 🚀 Rocket fuel 25 Gold).
- **Rewards economy**: posting earns +10 XP/+5 Gold (milestones and launches +15/+8), replies +4/+2 and new projects +20/+10. Levels follow `level = floor(sqrt(xp/50)) + 1`, and every level-up adds 💎. An activity ledger shows every change.
- **Projects directory** with search and tag filters, a "new project" form, and **project pages** with a dotted build timeline, follow button and an owner-only composer. Updates you post with a project attached show up both in the feed and on that project's timeline.
- **Weekly Launchpad** (ISO week, e.g. `2026-W50`): a ranked leaderboard with pill bars. Votes cost 5 Gold, with a maximum of 3 per project, and you can't vote for yourself. Launch your own project for +30 XP and +1 💎, which also posts an announcement to the feed.
- **Collaborator matching**: pick interests and matches re-rank live. The 0-99 score weighs shared interests (Jaccard), complementary skills and whether they're looking for someone with your skills, shown as a conic gauge.
- **Per-visitor demo workspace**: each browser gets its own seeded sandbox (no sign-up), and *Reset demo data* restores it.
- Frosted nav that shrinks on scroll, a mobile bottom tab bar, Lenis smooth scrolling, magnetic buttons, spring hovers, toasts. The UI is WCAG AA contrast, keyboard friendly, responsive at 390px and up, and fully supports `prefers-reduced-motion`.

## Tech stack
- **Client:** React 18 + TypeScript + Vite, React Router, Lenis, Canvas 2D, CSS (no UI kit), View Transitions API
- **Server:** Node 24 + Express 4 + Zod, SQLite via better-sqlite3 (file in `./data` locally, `/tmp` on Vercel, seeded on first use)
- **Tests:** Vitest + Supertest (API flows, rewards, limits, workspace isolation, snapshot sync) plus unit tests for levels, matching and ISO weeks
- **Deploy:** Vercel classic layout. Static `client/dist` plus one Express serverless function at `api/index.ts`.

Serverless instances each have their own `/tmp` database, so `server/src/wsync.ts` + `client/src/wsync.ts` keep a visitor's workspace consistent: the browser holds a versioned snapshot and replays it to any instance that is stale.

## Run locally
```bash
npm install
npm run dev        # API on :4120, web on :5175 (override with PORT / WEB_PORT)
npm test           # server tests
npm run lint       # type-check server and client
npm run build      # builds the client to client/dist
```
No environment variables are required (see `.env.example` for optional ones).

## API (all under `/api`, workspace id in the `x-workspace` header)
| Method | Route | What it does |
|---|---|---|
| GET | `/api/health` | Health check |
| GET | `/api/me` | Wallet, level progress, interests, ledger |
| PUT | `/api/me/interests` | Update interests (re-ranks matches) |
| GET | `/api/feed?type=` | Feed, optionally filtered by post type |
| POST | `/api/posts` | New post (optionally on your project) |
| POST | `/api/posts/:id/replies` · `/cheer` · `/award` | Reply, cheer, give an award |
| GET/POST | `/api/projects` · GET `/api/projects/:slug` | Directory, create, project timeline |
| POST | `/api/projects/:slug/follow` | Follow / unfollow |
| GET | `/api/launchpad` | This week's ranking and your launchable projects |
| POST | `/api/launchpad/:id/vote` · `/launch` | Vote with Gold, launch your project |
| GET | `/api/matches` · POST `/api/makers/:id/connect` | Collaborator matches, say hi |
| POST | `/api/reset` | Restore demo data |

## Deploy on Vercel
Import the repo with: project name `commune-clone`, Framework Preset **Other** (`vercel.json` sets everything), Root Directory `./`, no build/output/install overrides, and **no environment variables**. `vercel.json` builds the client and rewrites `/api/*` to the Express function.

## Screenshots
| Landing | Feed |
|---|---|
| ![Landing](docs/screenshots/landing-desktop.png) | ![Feed](docs/screenshots/feed-desktop.png) |
| **Launchpad** | **Match** |
| ![Launchpad](docs/screenshots/launchpad.png) | ![Match](docs/screenshots/match.png) |
| **Project timeline** | **Mobile** |
| ![Project timeline](docs/screenshots/project-timeline.png) | ![Mobile](docs/screenshots/landing-mobile.png) |

## Credits
- Original product: [Commune](https://commune.build/), found via [BetaList](https://betalist.com/regions/united-states) ([listing](https://betalist.com/startups/commune-2)).
- Fonts: Bricolage Grotesque, Instrument Serif, JetBrains Mono (Google Fonts). Avatars are system emoji.
- Built by **Payaswini N** as an educational clone. MIT licensed (my code only).
