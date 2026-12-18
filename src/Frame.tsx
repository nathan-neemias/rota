import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';

/** Renders a fixed-size app (w x h) scaled to fit its container. mode 'pan' keeps it readable on phones and lets you scroll sideways. */
export default function Frame({ w, h, children, mode = 'fit' }: { w: number; h: number; children: ReactNode; mode?: 'fit' | 'pan' }) {
  const box = useRef<HTMLDivElement>(null);
  const [s, setS] = useState(0.5);
  useLayoutEffect(() => {
    const el = box.current!;
    const ro = new ResizeObserver(() => {
      const r = el.getBoundingClientRect();
      const fit = Math.min(r.width / w, r.height / h);
      setS(mode === 'pan' && fit < 0.62 ? Math.min(1, r.height / h) : fit);
    });
    ro.observe(el); return () => ro.disconnect();
  }, [w, h, mode]);
  return (
    <div className={`frame-box${mode === 'pan' ? ' pan' : ''}`} ref={box}>
      <div className="frame-sizer" style={{ width: w * s, height: h * s }}>
        <div className="frame-in" style={{ width: w, height: h, transform: `scale(${s})` }}>{children}</div>
      </div>
    </div>
  );
}
