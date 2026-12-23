import { currency, rate } from './currency';
import { dateToT, findWatch, type Point } from '../data/watches';

export type Valuation = { date: string; value: number };
export type Owned = {
  id: string;
  watchId: string | null; // null : montre hors catalogue
  brand: string; model: string; ref: string;
  purchaseDate: string;
  purchasePrice: number; // en CHF, sert à tous les calculs
  paid: { amount: number; currency: string } | null; // montant tel que saisi
  photo: string | null; // photo du propriétaire, en data: URI

  valuations: Valuation[]; note: string;
};

export const pad = (n: number) => String(n).padStart(2, '0');
export const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

/** Interpolation linéaire entre deux points, valeur constante au-delà des extrémités. */
export function valueAt(points: Point[], t: number): number | null {
  if (!points.length) return null;
  if (t <= points[0].t) return points[0].v;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    if (t <= b.t) return b.t === a.t ? b.v : a.v + ((b.v - a.v) * (t - a.t)) / (b.t - a.t);
  }
  return points[points.length - 1].v;
}

/**
 * Courbe d'une montre possédée.
 * - Les estimations saisies par le propriétaire priment : le catalogue s'arrête à la première.
 * - Le prix d'achat ne sert de point que si rien d'autre n'existe à cette date.
 */
export function ownedPoints(o: Owned): Point[] {
  const own = [...o.valuations].map((v) => ({ t: dateToT(v.date), v: v.value })).sort((a, b) => a.t - b.t);
  const cat = (findWatch(o.watchId)?.points ?? []).filter((p) => !own.length || p.t < own[0].t);
  const pts = [...cat, ...own];
  const t0 = dateToT(o.purchaseDate);
  if (!pts.length || t0 < pts[0].t) pts.unshift({ t: t0, v: o.purchasePrice });
  return pts;
}

export const currentValue = (o: Owned, t = dateToT(todayISO())) => valueAt(ownedPoints(o), t) ?? o.purchasePrice;

/** Prix payé tel que saisi si la devise affichée est la même, sinon converti. */
export const paidLabel = (o: Owned) => (o.paid?.currency === currency() ? plain(o.paid.amount, currency()) : money(o.purchasePrice));

export type PortfolioPoint = { t: number; v: number; paid: number };

/** Valeur totale de la collection, échantillonnée chaque mois et à chaque achat. */
export function portfolioSeries(items: Owned[], end = dateToT(todayISO())): PortfolioPoint[] {
  if (!items.length) return [];
  const rows = items.map((o) => ({ t0: dateToT(o.purchaseDate), paid: o.purchasePrice, pts: ownedPoints(o) }));
  const start = Math.min(...rows.map((r) => r.t0));
  if (start >= end) return [];
  const step = Math.max(1 / 12, (end - start) / 400);
  const times = new Set<number>([start, end]);
  for (let t = start; t < end; t += step) times.add(t);
  for (const r of rows) {
    if (r.t0 <= end) times.add(r.t0);
    if (r.t0 - 1e-6 > start) times.add(r.t0 - 1e-6); // marche nette à l'achat
    for (const p of r.pts) if (p.t > start && p.t < end) times.add(p.t);
  }
  return [...times].sort((a, b) => a - b).map((t) => {
    let v = 0, paid = 0;
    for (const r of rows) if (r.t0 <= t) { v += valueAt(r.pts, t) ?? r.paid; paid += r.paid; }
    return { t, v, paid };
  });
}

const num = new Intl.NumberFormat('de-CH', { maximumFractionDigits: 0 });
/** Affiche un montant en francs dans la devise choisie. */
export const money = (chf: number) => plain(chf * rate(), currency());
export const plain = (n: number, code: string) => `${code}\u00a0${num.format(Math.round(n))}`;
/** Trois chiffres significatifs : une valeur interpolée n'est pas connue au franc près. */
export const approx = (chf: number) => `env. ${plain(+(chf * rate()).toPrecision(3), currency())}`;
export const signed = (chf: number) => `${chf < 0 ? '−' : '+'}\u00a0${num.format(Math.abs(Math.round(chf * rate())))}`;
export const pct = (n: number) => `${n < 0 ? '−' : '+'}\u00a0${Math.abs(n * 100).toFixed(Math.abs(n) < 0.1 ? 1 : 0).replace('.', ',')}\u00a0%`;
const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
export const tLabel = (t: number) => {
  const r = t + 1e-5, y = Math.floor(r);
  return `${MONTHS[Math.min(11, Math.floor((r - y) * 12))]} ${y}`;
};
export const dateLabel = (d: string) => { const [y, m, day] = d.split('-'); return `${day}.${m}.${y}`; };
