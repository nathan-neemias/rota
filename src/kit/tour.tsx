import { useEffect, useLayoutEffect, useState, type RefObject } from 'react';
import './kit.css';

/** A scripted moment of a demo: where the fake cursor goes and what the caption says. */
export type TourBase = { cursor: string; caption: string; click?: boolean };

/** Moves a fake cursor to the element marked data-tour={target} inside root, in the app's own (unscaled) pixels. */
export function useTourCursor(root: RefObject<HTMLElement | null>, demo: number | null, target?: string) {
  const [cur, setCur] = useState({ x: 640, y: 390, k: 0 });
  useLayoutEffect(() => {
    if (demo === null || !target || !root.current) return;
    const el = root.current.querySelector<HTMLElement>(`[data-tour="${target}"]`);
    if (!el) return;
    const rr = root.current.getBoundingClientRect(), sc = rr.width / root.current.offsetWidth || 1;
    const r = el.getBoundingClientRect();
    setCur((c) => ({ x: (r.left - rr.left + r.width * 0.5) / sc, y: (r.top - rr.top + Math.min(r.height * 0.5, 36)) / sc, k: c.k + 1 }));
  }, [demo, target]); // eslint-disable-line react-hooks/exhaustive-deps
  return cur;
}

/** Fake cursor, click ripple and caption pill drawn over a demo. */
export function TourLayer({ cur, caption, click, id, tint = '#0f172a' }: { cur: { x: number; y: number; k: number }; caption: string; click?: boolean; id: number; tint?: string }) {
  return (
    <>
      <div className="tk-cursor" style={{ transform: `translate(${cur.x}px, ${cur.y}px)` }}>
        <svg width="22" height="22" viewBox="0 0 24 24"><path d="M4 3l15 7-6.5 2L10 19z" fill={tint} stroke="#fff" strokeWidth="1.6" /></svg>
        {click && <i key={cur.k} className="tk-click" style={{ borderColor: tint }} />}
      </div>
      <div className="tk-caption" key={id}>{caption}</div>
    </>
  );
}

/** Steps through a tour on a timer while the element is on screen. Returns the current step. */
export function useAutoplay(ref: RefObject<HTMLElement | null>, steps: number, ms = 2600, paused = false) {
  const [step, setStep] = useState(0);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.35 });
    io.observe(el); return () => io.disconnect();
  }, [ref]);
  useEffect(() => {
    if (!seen || paused) return;
    const id = setInterval(() => setStep((s) => (s + 1) % steps), ms);
    return () => clearInterval(id);
  }, [seen, paused, steps, ms]);
  return [step, setStep] as const;
}

/** Brief message at the bottom of an app. */
export function Toast({ msg }: { msg: string | null }) {
  return msg ? <div className="tk-toast" key={msg}>{msg}</div> : null;
}

export function useToast(): [string | null, (m: string) => void] {
  const [t, setT] = useState<string | null>(null);
  useEffect(() => { if (!t) return; const id = setTimeout(() => setT(null), 2800); return () => clearTimeout(id); }, [t]);
  return [t, setT];
}

export const Icon = ({ d, s = 18, w = 1.9 }: { d: string; s?: number; w?: number }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);

export const brl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
export const brlK = (v: number) => `${v < 0 ? '−' : ''}R$ ${Math.round(Math.abs(v) / 1000).toLocaleString('pt-BR')} mil`;
