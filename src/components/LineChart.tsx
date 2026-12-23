import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { rate } from '../lib/currency';
import { approx as approxChf, money as moneyChf, tLabel } from '../lib/value';

type P = { t: number; v: number; paid?: number; source?: string; n?: number };
const nice = (max: number, min: number) => {
  const raw = (max - min || max || 1) / 4, p = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * p).find((s) => s >= raw)!;
  const lo = Math.max(0, Math.floor(min / step) * step);
  const out: number[] = [];
  for (let v = lo; ; v += step) { out.push(v); if (v >= max - step * 1e-6) break; }
  return out;
};
const short = (n: number) => (n >= 1e6 ? `${+(n / 1e6).toFixed(2)} mio` : n >= 1000 ? `${+(n / 1000).toFixed(2)}k` : `${Math.round(n)}`).replace('.', ',');

/** Courbe de valeur, avec repère au survol, au doigt et au clavier. */
export function LineChart({ points: chf, label, dots = false, zero = false, height = 320 }: { points: P[]; label: string; dots?: boolean; zero?: boolean; height?: number }) {
  // Tout est stocké en francs : on convertit ici, pour que l'axe tombe sur des nombres ronds.
  const r = rate();
  const points = useMemo(() => chf.map((p) => ({ ...p, v: p.v * r, paid: p.paid === undefined ? undefined : p.paid * r })), [chf, r]);
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(640);
  const [on, setOn] = useState<number | null>(null);
  const gid = useId().replace(/[^a-zA-Z0-9]/g, '');
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(Math.max(240, e.contentRect.width)));
    ro.observe(ref.current!);
    return () => ro.disconnect();
  }, []);
  useEffect(() => setOn(null), [points]);

  const L = 48, B = 28, T = 14, Rr = 10;
  const g = useMemo(() => {
    const vals = points.flatMap((p) => (p.paid === undefined ? [p.v] : [p.v, p.paid]));
    const ticks = nice(Math.max(...vals), zero ? 0 : Math.min(...vals));
    const t0 = points[0].t, t1 = points[points.length - 1].t;
    const lo = ticks[0], hi = ticks[ticks.length - 1];
    const x = (t: number) => L + ((t - t0) / (t1 - t0 || 1)) * (w - L - Rr);
    const y = (v: number) => T + (1 - (v - lo) / (hi - lo || 1)) * (height - T - B);
    const span = t1 - t0, room = Math.max(2, Math.floor((w - L) / 64));
    const gap = [1, 2, 5, 10, 20].find((s) => span / s <= room) ?? 25;
    const years: number[] = [];
    for (let t = Math.ceil(t0 / gap) * gap; t <= t1; t += gap) if (x(t) > L + 12 && x(t) < w - 20) years.push(t);
    return { ticks, x, y, years };
  }, [points, w, height, zero]);

  if (points.length < 2) return <p className="hint">Il faut au moins deux relevés pour tracer une courbe.</p>;
  const path = (key: 'v' | 'paid') => points.map((p, i) => `${i ? 'L' : 'M'}${g.x(p.t).toFixed(1)} ${g.y(p[key]!).toFixed(1)}`).join('');
  const hasPaid = points[0].paid !== undefined;
  const line = path('v'), base = height - B;
  const pick = (clientX: number) => {
    const px = clientX - ref.current!.getBoundingClientRect().left;
    let best = 0;
    points.forEach((p, i) => { if (Math.abs(g.x(p.t) - px) < Math.abs(g.x(points[best].t) - px)) best = i; });
    setOn(best);
  };
  // Avant le premier relevé, la courbe n'est qu'une estimation : trait interrompu.
  const cutAt = points.findIndex((p) => p.source), mixed = cutAt > 0;
  const seg = (ps: P[]) => ps.map((p, i) => `${i ? 'L' : 'M'}${g.x(p.t).toFixed(1)} ${g.y(p.v).toFixed(1)}`).join('');
  const money = (n: number) => moneyChf(n / r), approx = (n: number) => approxChf(n / r);
  const cur = on === null ? null : points[on];
  return (
    <div className="chart" ref={ref}>
      {hasPaid && <p className="legend"><span><i />Valeur estimée</span><span><i className="dash" />Prix payé</span></p>}
      {mixed && <p className="legend"><span><i className="dash est" />Estimation</span><span><i />Prix relevé</span></p>}
      <svg
        width={w} height={height} role="img" tabIndex={0}
        aria-label={`${label}. De ${money(points[0].v)} (${tLabel(points[0].t)}) à ${money(points[points.length - 1].v)} (${tLabel(points[points.length - 1].t)}). Flèches gauche et droite pour parcourir.`}
        onPointerMove={(e) => pick(e.clientX)} onPointerDown={(e) => pick(e.clientX)} onPointerLeave={(e) => e.pointerType === 'mouse' && setOn(null)} onBlur={() => setOn(null)}
        onKeyDown={(e) => {
          const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
          if (d) { e.preventDefault(); setOn((o) => Math.max(0, Math.min(points.length - 1, (o ?? points.length - 1) + d))); }
        }}
      >
        <defs><linearGradient id={gid} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--line)" stopOpacity=".2" /><stop offset="1" stopColor="var(--line)" stopOpacity="0" /></linearGradient></defs>
        {g.ticks.map((v) => <g key={v}><path d={`M${L} ${g.y(v)}H${w - Rr}`} stroke="currentColor" strokeOpacity=".14" /><text x={L - 8} y={g.y(v) + 4} textAnchor="end">{short(v)}</text></g>)}
        {g.years.map((t) => <text key={t} x={g.x(t)} y={height - 6} textAnchor="middle">{t}</text>)}
        <path d={`${line}L${g.x(points[points.length - 1].t)} ${base}L${g.x(points[0].t)} ${base}Z`} fill={`url(#${gid})`} />
        {hasPaid && <path d={path('paid')} fill="none" stroke="currentColor" strokeOpacity=".65" strokeWidth="1.500" strokeDasharray="5 4" />}
        {mixed ? <><path d={seg(points.slice(0, cutAt + 1))} fill="none" stroke="var(--line)" strokeWidth="1.750" strokeDasharray="6 5" /><path d={seg(points.slice(cutAt))} fill="none" stroke="var(--line)" strokeWidth="2.500" /></>
          : <path d={line} fill="none" stroke="var(--line)" strokeWidth="2.250" strokeLinejoin="round" />}
        {dots && points.map((p) => <circle key={p.t} cx={g.x(p.t)} cy={g.y(p.v)} r="4" fill={mixed && !p.source ? 'var(--under)' : 'var(--line)'} stroke={mixed && !p.source ? 'var(--line)' : 'var(--under)'} strokeWidth="2" />)}
        {cur && <g><path d={`M${g.x(cur.t)} ${T}V${base}`} stroke="currentColor" strokeOpacity=".5" /><circle cx={g.x(cur.t)} cy={g.y(cur.v)} r="5.500" fill="var(--line)" stroke="var(--under)" strokeWidth="2" /></g>}
      </svg>
      {cur && (
        <div className="tip" style={{ left: Math.max(0, Math.min(w - 172, g.x(cur.t) - 86)) }} aria-live="polite">
          <span>{tLabel(cur.t)}</span><b>{hasPaid ? approx(cur.v) : money(cur.v)}</b>{!hasPaid && <span>{cur.source ? `Relevé${cur.n ? `, ${cur.n} annonces ou plus` : ''}` : 'Estimation'}</span>}{hasPaid && <span>Payé {money(cur.paid!)}</span>}
        </div>
      )}
    </div>
  );
}
