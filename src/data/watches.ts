import { MODELS_RAW } from './models';
import prices from './prices.json';
import { POINT_TIMES, RAW } from './raw';

/** `source` absent : estimation rédigée à la main. Présent : prix réellement relevé. */
export type Point = { t: number; v: number; source?: string; n?: number };
export type Watch = {
  id: string; brand: string; model: string; ref: string;
  from: number | null; to: number | null; mm: number | null; metal: string; cat: string;
  art: string; launch: number | null; points: Point[];
};

export const slug = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** 'AAAA-MM-JJ' vers année décimale, sans passer par un fuseau horaire. */
export function dateToT(d: string): number {
  const [y, m, day] = d.split('-').map(Number);
  const start = Date.UTC(y, 0, 1);
  return y + (Date.UTC(y, m - 1, day) - start) / (Date.UTC(y + 1, 0, 1) - start);
}

const REAL = prices.prices as unknown as Record<string, [string, number, number][]>;
const MODELS = prices.models as Record<string, string>;
const k = (s: string) => Math.round(Number(s) * 1000);

/** Estimations suivies des relevés. Si le premier relevé contredit la dernière estimation, on écarte les estimations. */
function merge(est: Point[], real: Point[]): Point[] {
  if (!real.length) return est;
  const before = est.filter((p) => p.t < real[0].t);
  const ratio = before.length ? real[0].v / before[before.length - 1].v : 0;
  return ratio > 0.8 && ratio < 1.25 ? [...before, ...real] : real;
}
const relevés = (brand: string, ref: string): Point[] =>
  brand === 'Rolex' ? (REAL[ref] ?? []).map(([d, v, n]) => ({ t: dateToT(d), v, n, source: prices.source })) : [];

const curated: Watch[] = Object.entries(RAW).flatMap(([brand, block]) =>
  block.trim().split('\n').map((line) => {
    const [model, ref, from, to, mm, metal, cat, art, launch, vals] = line.split('|');
    const est = vals.split(',').flatMap((v, i) => (v.trim() ? [{ t: POINT_TIMES[i], v: k(v) }] : []));
    return {
      id: slug(`${brand} ${ref}`), brand, model, ref,
      from: +from, to: to ? +to : null, mm: +mm, metal, cat, art,
      launch: launch ? k(launch) : null, points: merge(est, relevés(brand, ref)),
    };
  }),
);

// Rolex présentes dans les relevés mais pas dans le catalogue : famille et métal seulement, rien d'inventé.
const LOOK: Record<string, [string, string]> = {
  Submariner: ['Plongée', 'r,d:#15161a,#121317,d,D,b'], 'Sea-Dweller': ['Plongée', 'r,d:#15161a,#121317,d,D,b'], Deepsea: ['Plongée', 'r,d:#15161a,#121317,d,D,b'],
  'Cosmograph Daytona': ['Chronographe', 'r,y:#b9bcc0,#eeeeec,b,C,b'], 'GMT-Master II': ['GMT', 'r,d:#15161a,#121317,d,G,b'], 'GMT-Master': ['GMT', 'r,d:#15161a,#121317,d,G,b'],
  'Yacht-Master': ['Sport', 'r,y:#c4c7cb,#28457c,d,D,b'], 'Explorer II': ['GMT', 'r,y:#b9bcc0,#121317,d,G,b'], Explorer: ['Sport', 'r,p,#121317,a,0,b'],
  'Day-Date': ['Habillée', 'r,f,#d9d6cd,b,Y,b'], 'Sky-Dweller': ['Complication', 'r,f,#d9d6cd,b,G,b'], 'Oyster Perpetual': ['Sport', 'r,p,#26548f,b,0,b'],
  'Air-King': ['Aviation', 'r,p,#121317,a,0,b'], Milgauss: ['Sport', 'r,p,#121317,b,0,b'],
};
// Convention Rolex : le dernier chiffre d'une référence à 5 ou 6 chiffres code le métal.
const METALS: Record<string, string> = { 0: 'Acier', 1: 'Bicolore', 2: 'Acier', 3: 'Bicolore', 4: 'Acier', 5: 'Or rose', 6: 'Platine', 8: 'Or jaune', 9: 'Or gris' };
const known = new Set(curated.map((w) => w.id));
const extra: Watch[] = Object.keys(REAL).filter((ref) => !known.has(slug(`Rolex ${ref}`))).map((ref) => {
  const model = MODELS[ref], [cat, art] = LOOK[model] ?? ['Habillée', 'r,f,#d9d6cd,b,D,b'];
  const digits = ref.match(/^\d+/)![0];
  return { id: slug(`Rolex ${ref}`), brand: 'Rolex', model, ref, from: null, to: null, mm: null, metal: digits.length >= 5 ? METALS[digits.at(-1)!] ?? '' : '', cat, art, launch: null, points: relevés('Rolex', ref) };
});
const split = curated.findIndex((w) => w.brand !== 'Rolex');

// Modèles sans prix : nom, genre et parfois référence. Le dessin varie selon le genre, il n'imite pas la montre.
const GENRES: Record<string, [string, string, string, string, string]> = { // genre, lunette, index, complication, bracelets
  P: ['Plongée', 'd:#15161a', 'd', 'D', 'b'], C: ['Chronographe', 'y:#b9bcc0', 'b', 'C', 'l:#3a2a22'], G: ['GMT', 'd:#1b2c52', 'd', 'G', 'b'], S: ['Sport', 'p', 'b', 'D', 'b'],
  H: ['Habillée', 'p', 'b', '0', 'l:#3a2a22'], X: ['Complication', 'p', 'r', 'M', 'l:#23252b'], A: ['Aviation', 'p', 'a', '0', 'l:#5a3d28'], N: ['Numérique', 'p', 'b', '0', 'u:#1c1d21'],
};
const DIALS = ['#16171b', '#24375c', '#e9e7e1', '#1f4a3a', '#d9d6cd', '#26548f'];
const models: Watch[] = MODELS_RAW.trim().split(/^= /m).filter(Boolean).flatMap((block) => {
  const [brand, ...lines] = block.trim().split('\n');
  return lines.filter(Boolean).flatMap((line) => {
    const [cat, bezel, marks, comp, strap] = GENRES[line[0]];
    return line.slice(3).split(/,(?! )|, /).map((x) => {
      const [, model, ref = '', shape] = x.trim().match(/^([^#~]+)(?:#([^~]+))?(?:~(\w))?$/)!;
      const id = slug(`${brand} ${ref || model}`), n = [...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 997, 7);
      const s = shape ?? (line[0] === 'N' ? 'q' : 'r');
      return { id, brand, model: model.trim(), ref, from: null, to: null, mm: null, metal: '', cat, art: [s, s === 'r' || s === 'c' ? bezel : 'p', DIALS[n % DIALS.length], marks, comp, strap].join(','), launch: null, points: relevés(brand, ref) };
    });
  });
});
const seen = new Set([...curated, ...extra].map((w) => w.id));
const added = models.filter((w) => !seen.has(w.id) && seen.add(w.id));
const all = [...curated.slice(0, split), ...extra, ...curated.slice(split), ...added];
const order = [...new Set(all.map((w) => w.brand))];
export const WATCHES: Watch[] = order.flatMap((b) => all.filter((w) => w.brand === b));

/** Maisons mises en avant : celles dont des montres ont une valeur. */
export const BRANDS = Object.keys(RAW);
export const CATEGORIES = [...new Set(WATCHES.map((w) => w.cat))].sort((a, b) => a.localeCompare(b, 'fr'));
export const isReal = (w: Watch) => !!w.points[w.points.length - 1]?.source;
export const REAL_COUNT = WATCHES.filter(isReal).length;

const byId = new Map(WATCHES.map((w) => [w.id, w]));
export const findWatch = (id: string | null | undefined) => (id ? byId.get(id) : undefined);

/** Relevés venus de la table `watch_prices`, prioritaires sur ceux du fichier. */
export function applyRemotePrices(rows: { watch_id: string; date: string; value: number; source: string }[]) {
  const grouped = new Map<string, Point[]>();
  for (const r of rows) {
    const list = grouped.get(r.watch_id) ?? [];
    list.push({ t: dateToT(r.date), v: Number(r.value), source: r.source });
    grouped.set(r.watch_id, list);
  }
  for (const [id, pts] of grouped) {
    const w = byId.get(id);
    if (w) w.points = merge(w.points.filter((p) => !p.source), pts.sort((a, b) => a.t - b.t));
  }
}
