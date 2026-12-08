import type { Maker } from '../api';
export default function Avatar({ m, size = 44 }: { m: Pick<Maker, 'emoji' | 'color' | 'name'>; size?: number }) {
  return <span className="avatar" style={{ background: m.color, width: size, height: size, fontSize: size * 0.5 }} aria-hidden="true">{m.emoji}</span>;
}
