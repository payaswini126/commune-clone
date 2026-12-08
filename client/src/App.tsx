import { useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import Lenis from 'lenis';
import Nav from './components/Nav';
import Landing from './pages/Landing';
import Feed from './pages/Feed';
import Projects from './pages/Projects';
import ProjectPage from './pages/ProjectPage';
import LaunchpadPage from './pages/LaunchpadPage';
import Match from './pages/Match';
import { prefersReducedMotion } from './motion';
import { StoreProvider } from './store';

export default function App() {
  const { pathname } = useLocation();

  // Lenis smooth scrolling (skipped for reduced motion).
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const lenis = new Lenis({ duration: 1.1, easing: (t) => 1 - Math.pow(1 - t, 4) });
    let raf = 0;
    const loop = (t: number) => { lenis.raf(t); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); lenis.destroy(); };
  }, []);

  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);

  return (
    <StoreProvider>
      <a className="skip" href="#main">Skip to content</a>
      <Nav />
      <main id="main" className={pathname === '/' ? '' : 'app-main'}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/app" element={<Feed />} />
          <Route path="/projects" element={<Projects />} />
          <Route path="/projects/:slug" element={<ProjectPage />} />
          <Route path="/launchpad" element={<LaunchpadPage />} />
          <Route path="/match" element={<Match />} />
          <Route path="*" element={<Landing />} />
        </Routes>
      </main>
    </StoreProvider>
  );
}
