import { POINT_TIMES, RAW } from './raw';

export type Point = { t: number; v: number; source?: string };
export type Watch = {
  id: string; brand: string; model: string; ref: string;
  from: number; to: number | null; mm: number; metal: string; cat: string;
  art: string; launch: number | null; points: Point[];
};

export const slug = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const k = (s: string) => Math.round(Number(s) * 1000);

export const WATCHES: Watch[] = Object.entries(RAW).flatMap(([brand, block]) =>
  block.trim().split('\n').map((line) => {
    const [model, ref, from, to, mm, metal, cat, art, launch, vals] = line.split('|');
    return {
      id: slug(`${brand} ${ref}`), brand, model, ref,
      from: +from, to: to ? +to : null, mm: +mm, metal, cat, art,
      launch: launch ? k(launch) : null,
      points: vals.split(',').flatMap((v, i) => (v.trim() ? [{ t: POINT_TIMES[i], v: k(v) }] : [])),
    };
  }),
);

export const BRANDS = Object.keys(RAW);
export const CATEGORIES = [...new Set(WATCHES.map((w) => w.cat))].sort((a, b) => a.localeCompare(b, 'fr'));

const byId = new Map(WATCHES.map((w) => [w.id, w]));
export const findWatch = (id: string | null | undefined) => (id ? byId.get(id) : undefined);

/** Relevés venus de la table `watch_prices` : ils remplacent les estimations d'une référence. */
export function applyRemotePrices(rows: { watch_id: string; date: string; value: number; source: string }[]) {
  const grouped = new Map<string, Point[]>();
  for (const r of rows) {
    const list = grouped.get(r.watch_id) ?? [];
    list.push({ t: dateToT(r.date), v: Number(r.value), source: r.source });
    grouped.set(r.watch_id, list);
  }
  for (const [id, pts] of grouped) {
    const w = byId.get(id);
    if (w) w.points = pts.sort((a, b) => a.t - b.t);
  }
}

/** 'AAAA-MM-JJ' vers année décimale, sans passer par un fuseau horaire. */
export function dateToT(d: string): number {
  const [y, m, day] = d.split('-').map(Number);
  const start = Date.UTC(y, 0, 1);
  return y + (Date.UTC(y, m - 1, day) - start) / (Date.UTC(y + 1, 0, 1) - start);
}
