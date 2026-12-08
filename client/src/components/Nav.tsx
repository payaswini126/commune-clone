import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import Logo from './Logo';
import { useStore } from '../store';

const LINKS = [
  { to: '/app', label: 'Feed' },
  { to: '/projects', label: 'Projects' },
  { to: '/launchpad', label: 'Launchpad' },
  { to: '/match', label: 'Match' },
];

export default function Nav() {
  const [small, setSmall] = useState(false);
  const { me } = useStore();
  const { pathname } = useLocation();
  useEffect(() => {
    const on = () => setSmall(window.scrollY > 40);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  return (
    <>
    <header className={`nav ${small ? 'nav-small' : ''}`}>
      <Link to="/" className="brand" aria-label="Makerhood home">
        <Logo />
        <span>Makerhood</span>
      </Link>
      <nav aria-label="Main">
        <ul>
          {LINKS.map((l) => (
            <li key={l.to}><NavLink to={l.to} className={({ isActive }) => (isActive || (l.to === '/projects' && pathname.startsWith('/projects/')) ? 'active' : '')}>{l.label}</NavLink></li>
          ))}
        </ul>
      </nav>
      {pathname === '/' ? (
        <Link to="/app" className="btn btn-ink nav-cta">Enter the hood →</Link>
      ) : (
        <div className="wallet-pill" aria-label="Your wallet">
          <span title="XP">⚡ {me?.xp ?? '—'}</span>
          <span title="Gold">🪙 {me?.gold ?? '—'}</span>
          <span title="Diamonds">💎 {me?.diamonds ?? '—'}</span>
        </div>
      )}
    </header>
    {pathname !== '/' && (
      <nav className="mobile-tabs" aria-label="App sections">
        {LINKS.map((l, i) => (
          <NavLink key={l.to} to={l.to}><span aria-hidden="true">{['📰', '📦', '🚀', '🤝'][i]}</span>{l.label}</NavLink>
        ))}
      </nav>
    )}
    </>
  );
}
