import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { api, type Me, type Reward } from './api';

interface Toast { id: number; text: string; tone: 'win' | 'err' | 'info' }
interface Ctx { me: Me | null; refreshMe: () => Promise<void>; toast: (text: string, tone?: Toast['tone']) => void; celebrate: (r: Reward, what: string) => void }
const StoreCtx = createContext<Ctx>({ me: null, refreshMe: async () => {}, toast: () => {}, celebrate: () => {} });
export const useStore = () => useContext(StoreCtx);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Me | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const seq = useRef(0);

  const refreshMe = useCallback(async () => {
    try { setMe(await api.me()); } catch { /* offline: keep last */ }
  }, []);

  const toast = useCallback((text: string, tone: Toast['tone'] = 'info') => {
    const id = ++seq.current;
    setToasts((t) => [...t.slice(-2), { id, text, tone }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3600);
  }, []);

  const celebrate = useCallback((r: Reward, what: string) => {
    const bits = [r.xp ? `${r.xp > 0 ? '+' : ''}${r.xp} XP` : '', r.gold ? `${r.gold > 0 ? '+' : ''}${r.gold} Gold` : '', r.diamonds ? `+${r.diamonds} 💎` : ''].filter(Boolean).join(' · ');
    toast(`${what}${bits ? ` (${bits})` : ''}${r.levelUp ? ` · Level ${r.level}! 🎉` : ''}`, 'win');
    void refreshMe();
  }, [toast, refreshMe]);

  useEffect(() => { void refreshMe(); }, [refreshMe]);

  return (
    <StoreCtx.Provider value={{ me, refreshMe, toast, celebrate }}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map((t) => <div key={t.id} className={`toast toast-${t.tone}`}>{t.text}</div>)}
      </div>
    </StoreCtx.Provider>
  );
}
