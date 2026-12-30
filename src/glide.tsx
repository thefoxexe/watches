import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon } from './ui';
import { calm } from './motion';
import { tr } from './lib/i18n';

/** Une rangée qui défile : au doigt, avec les flèches, ou en la tirant à la souris. */
export function Glide({ label, talk, children }: { label: string; talk?: boolean; children: ReactNode }) {
  const row = useRef<HTMLUListElement>(null), [end, setEnd] = useState([true, true]), grab = useRef<{ x: number; at: number; far: boolean } | null>(null);
  useEffect(() => {
    const el = row.current!, look = () => setEnd((o) => { const n = [el.scrollLeft < 4, el.scrollLeft > el.scrollWidth - el.clientWidth - 4]; return n[0] === o[0] && n[1] === o[1] ? o : n; });
    look(); el.addEventListener('scroll', look, { passive: true }); const r = new ResizeObserver(look); r.observe(el); return () => { el.removeEventListener('scroll', look); r.disconnect(); };
  }, [children]);
  const step = (d: number) => { const el = row.current!; el.scrollBy({ left: d * el.clientWidth * .8, behavior: calm() ? 'auto' : 'smooth' }); };
  const stop = () => { row.current!.style.removeProperty('scroll-snap-type'); delete row.current!.dataset.grab; setTimeout(() => { grab.current = null; }); };
  return <div className="glide" data-talk={talk}><ul ref={row} className="houses" data-talk={talk} aria-label={label} onDragStart={(e) => e.preventDefault()}
    onPointerDown={(e) => { if (e.pointerType === 'mouse' && e.button === 0) grab.current = { x: e.clientX, at: row.current!.scrollLeft, far: false }; }}
    onPointerMove={(e) => { const g = grab.current, el = row.current!; if (!g || !(e.buttons & 1)) return; const d = e.clientX - g.x; if (!g.far && Math.abs(d) > 6) { g.far = true; el.setPointerCapture(e.pointerId); el.dataset.grab = ''; el.style.scrollSnapType = 'none'; } if (g.far) el.scrollLeft = g.at - d; }}
    onPointerUp={stop} onPointerCancel={stop} onClickCapture={(e) => { if (grab.current?.far) { e.preventDefault(); e.stopPropagation(); } }}>{children}</ul>
    {!end[0] && <button type="button" className="to-l" onClick={() => step(-1)} aria-label={tr('Marques précédentes')}><Icon n="left" /></button>}{!end[1] && <button type="button" className="to-r" onClick={() => step(1)} aria-label={tr('Marques suivantes')}><Icon n="right" /></button>}</div>;
}
