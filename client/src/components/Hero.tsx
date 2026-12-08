import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '../motion';

const EMOJI = ['🦊', '🐙', '🦉', '🐝', '🐧', '🦁', '🐢', '🐼', '🦄', '🐸', '🐨', '🐳', '🦋', '🐞'];
const COLORS = ['#A99BF0', '#DFFF3A', '#F26B5B', '#F9D65C', '#BDEFD5', '#6FA8F5', '#F7A8D8', '#C9F25B'];

interface Node { x: number; y: number; vx: number; vy: number; r: number; e: string; c: string; hx: number; hy: number }

/**
 * Interactive "builder constellation": every bubble is a maker. Move the cursor to gather them
 * (links light up between nearby builders), drag one to fling it, scroll to send them up like a launch.
 */
export default function Hero({ onHud }: { onHud?: (h: { x: number; y: number; links: number; lift: number }) => void }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const hudRef = useRef(onHud);
  hudRef.current = onHud;

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const reduced = prefersReducedMotion();
    let w = 0, h = 0, dpr = 1, raf = 0;
    let nodes: Node[] = [];
    const pointer = { x: -9999, y: -9999, inside: false };
    let drag: { n: Node; px: number; py: number; t: number; vx: number; vy: number } | null = null;
    let lift = 0;

    const build = () => {
      const count = w < 640 ? 22 : 40;
      let seed = 7;
      const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      nodes = Array.from({ length: count }, (_, i) => {
        const x = rnd() * w, y = rnd() * h;
        return { x, y, hx: x, hy: y, vx: (rnd() - 0.5) * 0.4, vy: (rnd() - 0.5) * 0.4, r: (w < 640 ? 15 : 19) + rnd() * 9, e: EMOJI[i % EMOJI.length], c: COLORS[i % COLORS.length] };
      });
    };
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = rect.width; h = rect.height;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      build();
      if (reduced) draw();
    };

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      let links = 0;
      const maxD = w < 640 ? 110 : 150;
      ctx.lineWidth = 2;
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < maxD) {
            links++;
            ctx.strokeStyle = `rgba(23,20,43,${(1 - d / maxD) * 0.45})`;
            ctx.setLineDash(d > maxD * 0.6 ? [4, 6] : []);
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
        if (pointer.inside) {
          const d = Math.hypot(a.x - pointer.x, a.y - pointer.y);
          if (d < 200) { ctx.setLineDash([2, 5]); ctx.strokeStyle = `rgba(242,107,91,${(1 - d / 200) * 0.9})`; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(pointer.x, pointer.y); ctx.stroke(); }
        }
      }
      ctx.setLineDash([]);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (const n of nodes) {
        ctx.fillStyle = n.c;
        ctx.strokeStyle = '#17142B'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.font = `${Math.round(n.r * 1.05)}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
        ctx.fillStyle = '#17142B';
        ctx.fillText(n.e, n.x, n.y + 1);
      }
      if (pointer.inside) {
        ctx.strokeStyle = '#17142B'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(pointer.x, pointer.y, 26, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(pointer.x - 36, pointer.y); ctx.lineTo(pointer.x - 30, pointer.y); ctx.moveTo(pointer.x + 30, pointer.y); ctx.lineTo(pointer.x + 36, pointer.y); ctx.stroke();
      }
      hudRef.current?.({ x: Math.round(pointer.inside ? pointer.x : w / 2), y: Math.round(pointer.inside ? pointer.y : h / 2), links, lift: Math.round(lift * 100) });
    };

    const step = () => {
      const rect = canvas.getBoundingClientRect();
      lift = Math.min(1, Math.max(0, -rect.top / Math.max(1, rect.height)));
      for (const n of nodes) {
        if (drag?.n === n) continue;
        if (pointer.inside) {
          const dx = pointer.x - n.x, dy = pointer.y - n.y, d = Math.hypot(dx, dy);
          if (d < 220 && d > 40) { n.vx += (dx / d) * 0.06; n.vy += (dy / d) * 0.06; }
          else if (d <= 40) { n.vx -= (dx / (d || 1)) * 0.3; n.vy -= (dy / (d || 1)) * 0.3; }
        }
        // gentle spring home so the constellation never drifts away
        n.vx += (n.hx - n.x) * 0.0009; n.vy += (n.hy - lift * h * 0.5 - n.y) * 0.0009;
        n.vy -= lift * 0.05;
        n.vx *= 0.96; n.vy *= 0.96;
        n.x += n.vx + Math.sin((performance.now() / 1400) + n.hx) * 0.15;
        n.y += n.vy + Math.cos((performance.now() / 1600) + n.hy) * 0.15;
        if (n.x < n.r) { n.x = n.r; n.vx = Math.abs(n.vx); } else if (n.x > w - n.r) { n.x = w - n.r; n.vx = -Math.abs(n.vx); }
        if (n.y < n.r) { n.y = n.r; n.vy = Math.abs(n.vy); } else if (n.y > h - n.r) { n.y = h - n.r; n.vy = -Math.abs(n.vy); }
      }
      draw();
      raf = requestAnimationFrame(step);
    };

    const pos = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const onMove = (e: PointerEvent) => {
      const p = pos(e);
      pointer.x = p.x; pointer.y = p.y; pointer.inside = true;
      if (drag) {
        const now = performance.now(), dt = Math.max(1, now - drag.t);
        drag.vx = ((p.x - drag.px) / dt) * 16; drag.vy = ((p.y - drag.py) / dt) * 16;
        drag.n.x = p.x; drag.n.y = p.y; drag.px = p.x; drag.py = p.y; drag.t = now;
        if (reduced) draw();
      }
    };
    const onDown = (e: PointerEvent) => {
      const p = pos(e);
      const n = nodes.find((k) => Math.hypot(k.x - p.x, k.y - p.y) < k.r + 6);
      if (n) { drag = { n, px: p.x, py: p.y, t: performance.now(), vx: 0, vy: 0 }; canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing'; }
    };
    const onUp = () => {
      if (drag) { drag.n.vx = drag.vx; drag.n.vy = drag.vy; drag.n.hx = drag.n.x; drag.n.hy = drag.n.y; drag = null; canvas.style.cursor = ''; }
    };
    const onLeave = () => { pointer.inside = false; if (reduced) draw(); };

    resize();
    window.addEventListener('resize', resize);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);
    canvas.addEventListener('pointerleave', onLeave);
    if (!reduced) raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
      canvas.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  return <canvas ref={ref} className="hero-canvas" role="img" aria-label="Interactive constellation of builder avatars. Move the cursor to gather them, drag one to fling it, scroll to launch." />;
}
