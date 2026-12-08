import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Hero from '../components/Hero';
import Marquee from '../components/Marquee';
import { CountUp, useMagnetic, useReveal, withTransition } from '../motion';

const FEATURES = [
  { emoji: '📰', title: 'A feed that feels like a studio', body: 'Seven post types, from half-baked ideas to shipped milestones, so people know how to help.', color: 'lilac', span: 'wide' },
  { emoji: '🧵', title: 'Project timelines', body: 'Every update lands on your project page. A year of work reads like a story.', color: 'mint' },
  { emoji: '🚀', title: 'Weekly Launchpad', body: 'Launch to a crowd that cares. Votes cost Gold, so they mean something.', color: 'coral' },
  { emoji: '🤝', title: 'Collaborator matching', body: 'Scored on shared interests and skills you are missing. Skip the cold intro.', color: 'sky' },
  { emoji: '🪙', title: 'XP, Gold and Diamonds', body: 'Help others, earn currency, spend it on awards and launch votes. Level up for Diamonds.', color: 'yellow', span: 'wide' },
  { emoji: '💬', title: 'Feedback that helps', body: 'Replies earn XP, awards reward effort over virality.', color: 'pink' },
];

const EARN = [
  ['🛠️', 'Post progress or a question', '+10 XP · +5 Gold'],
  ['🏁', 'Share a milestone or launch', '+15 XP · +8 Gold'],
  ['💬', 'Reply with feedback', '+4 XP · +2 Gold'],
  ['📦', 'Create a project page', '+20 XP · +10 Gold'],
  ['⭐', 'Level up', '+1 💎'],
];
const SPEND = [
  ['🔥', 'Spark award', '10 Gold'],
  ['💡', 'Super helpful award', '15 Gold'],
  ['🚀', 'Rocket fuel award', '25 Gold'],
  ['🗳️', 'Launchpad vote (max 3 per project)', '5 Gold'],
];

export default function Landing() {
  useReveal([]);
  useMagnetic([]);
  const [hud, setHud] = useState({ x: 0, y: 0, links: 0, lift: 0 });
  const [tab, setTab] = useState<'earn' | 'spend'>('earn');
  const last = useRef(0);
  const onHud = (h: typeof hud) => {
    const now = performance.now();
    if (now - last.current > 120) { last.current = now; setHud(h); }
  };

  return (
    <div className="landing">
      <section className="hero" aria-labelledby="hero-title">
        <Hero onHud={onHud} />
        <div className="hud hud-tl mono">MAKERHOOD // 2026 EDITION · ISSUE No.050</div>
        <div className="hud hud-tr mono" aria-hidden="true">X {String(hud.x).padStart(4, '0')} · Y {String(hud.y).padStart(4, '0')}<br />LINKS {hud.links} · LIFT {hud.lift}%</div>
        <div className="hero-copy">
          <p className="eyebrow mono reveal-load" style={{ ['--d' as string]: '0ms' }}>● Where builders find their people</p>
          <h1 id="hero-title" className="reveal-load" style={{ ['--d' as string]: '80ms' }}>
            Build <em>meaningful</em> things, side by side.
          </h1>
          <p className="lede reveal-load" style={{ ['--d' as string]: '160ms' }}>
            Makerhood is a cozy home base for founders and indie makers. Post progress, trade honest feedback, launch to people who care and earn your keep along the way.
          </p>
          <div className="cta-row reveal-load" style={{ ['--d' as string]: '240ms' }}>
            <Link to="/app" className="btn btn-ink btn-big magnetic">Enter the hood, free →</Link>
            <Link to="/launchpad" className="btn btn-ghost btn-big">See this week’s launches</Link>
          </div>
        </div>
        <span className="sticker s1" aria-hidden="true">ship it! ✶</span>
        <span className="sticker s2" aria-hidden="true">+15 XP</span>
        <span className="sticker s3" aria-hidden="true">launch week 🚀</span>
        <ol className="hud hud-bl mono directions" aria-label="How to play with the hero">
          <li>DIRECTIONS:</li>
          <li>1. Move to gather builders</li>
          <li>2. Drag one to fling it</li>
          <li>3. Scroll to launch</li>
        </ol>
        <a href="#story" className="scroll-cue mono" aria-label="Scroll to continue">
          <span>Scroll to continue</span>
          <i aria-hidden="true" />
        </a>
      </section>

      <Marquee items={['🛠️ Progress', '🏁 Milestones', '🔍 Feedback asks', '❓ Questions', '💭 Ideas', '🚀 Launches', '📓 Lessons']} />

      <section id="story" className="story wrap">
        <p className="mono kicker" data-reveal>01 · Why makers move in</p>
        <h2 className="big-serif" data-reveal>
          Five tools, one <span className="hl">neighbourhood</span>. Community, projects, launches, matching and rewards, finally in the same place.
        </h2>
        <div className="stats" data-reveal>
          <div className="stat"><b><CountUp to={7} /></b><span>post types</span></div>
          <div className="stat"><b><CountUp to={3} /></b><span>awards to give</span></div>
          <div className="stat"><b><CountUp to={52} /></b><span>launch weeks a year</span></div>
          <div className="stat"><b><CountUp to={99} suffix="%" /></b><span>max match score</span></div>
        </div>
      </section>

      <section className="wrap" aria-labelledby="features-title">
        <p className="mono kicker" data-reveal>02 · What’s inside</p>
        <h2 id="features-title" className="section-title" data-reveal>Everything a builder needs, <em>nothing</em> they don’t.</h2>
        <div className="bento" data-reveal="group">
          {FEATURES.map((f, i) => (
            <article key={f.title} className={`tile tile-${f.color} ${f.span === 'wide' ? 'tile-wide' : ''}`} style={{ ['--d' as string]: `${i * 70}ms` }}>
              <span className="tile-emoji" aria-hidden="true">{f.emoji}</span>
              <h3>{f.title}</h3>
              <p>{f.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="wrap showcase" aria-labelledby="show-title">
        <div className="show-copy" data-reveal>
          <p className="mono kicker">03 · Share progress, not just launches</p>
          <h2 id="show-title" className="section-title">Your build, <em>told</em> as a timeline.</h2>
          <p>Post a milestone and it shows up in the feed and on your project page. Friends cheer, give awards and leave the kind of feedback only other builders can.</p>
          <Link to="/projects" className="btn btn-ink">Browse projects →</Link>
        </div>
        <div className="stack" data-reveal aria-hidden="true">
          <div className="mock mock-back">
            <p className="mono">THIS WEEK · LAUNCHPAD</p>
            <ol>
              <li><span>📒 Ledgerly</span><b>58</b></li>
              <li><span>🤖 TinyTutor</span><b>49</b></li>
              <li><span>🎙️ PodSnip</span><b>41</b></li>
            </ol>
          </div>
          <div className="mock mock-front">
            <span className="badge" style={{ background: '#DFFF3A' }}>🏁 Milestone</span>
            <p>Shipped the new onboarding today. Activation already looks better.</p>
            <div className="mock-meta"><span>💬 3</span><span>🔥 2</span><span className="xp">+15 XP</span></div>
          </div>
        </div>
      </section>

      <section className="wrap rewards" aria-labelledby="rewards-title">
        <p className="mono kicker" data-reveal>04 · Progress that adds up</p>
        <h2 id="rewards-title" className="section-title" data-reveal>Help out, earn Gold, <em>spend</em> it on people.</h2>
        <div className="seg" role="tablist" aria-label="Rewards" data-reveal>
          <span className={`seg-ind ${tab === 'spend' ? 'right' : ''}`} aria-hidden="true" />
          <button role="tab" aria-selected={tab === 'earn'} onClick={() => withTransition(() => setTab('earn'))}>Earn</button>
          <button role="tab" aria-selected={tab === 'spend'} onClick={() => withTransition(() => setTab('spend'))}>Spend</button>
        </div>
        <div role="tabpanel" aria-label={tab === 'earn' ? 'Ways to earn' : 'Ways to spend'} style={{ display: 'contents' }}>
          <ul className="reward-list">
            {(tab === 'earn' ? EARN : SPEND).map(([e, t, v]) => (
              <li key={t}><span className="rl-emoji" aria-hidden="true">{e}</span><span>{t}</span><b className="mono">{v}</b></li>
            ))}
          </ul>
        </div>
      </section>

      <section className="final" aria-labelledby="final-title">
        <Marquee items={['Free to join', 'Bring an idea', 'Or just your curiosity', 'Your people are here']} tone="ink" reverse />
        <div className="wrap final-inner" data-reveal>
          <h2 id="final-title">Your people are <em>already</em> building.</h2>
          <Link to="/app" className="btn btn-lime btn-big magnetic">Join the neighbourhood →</Link>
        </div>
      </section>
      <footer className="footer wrap">
        <p>Makerhood is an <strong>educational clone</strong> inspired by <a href="https://commune.build/" target="_blank" rel="noreferrer">Commune</a> (found on <a href="https://betalist.com/startups/commune-2" target="_blank" rel="noreferrer">BetaList</a>). Original code, copy and art; not affiliated.</p>
        <p className="mono">Built by Payaswini N · demo data only</p>
      </footer>
    </div>
  );
}
