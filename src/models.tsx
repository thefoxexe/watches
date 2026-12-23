import { useEffect, useState } from 'react';
import { A, useData } from './lib/app';
import { WHO, db, get, type Watch, type Who } from './lib/db';
import { plural } from './lib/util';
import { catalog } from './lib/catalog';
import { find, flat, idOf, keyOf, line, made, search, type Model } from './lib/watches';
import { Avatar, By } from './ui';
import { tr, lang } from './lib/i18n';

/** Ce que l'on retient d'une montre : marque, modèle, référence. */
export interface Sort { brand: string; model: string; ref: string }
export const HORS = ['horlogerie', 'vintage', 'autres'];
/** La virgule décimale, sauf en anglais. */
export const mm = (s: string) => (lang() === 'en' ? s : s.replace('.', ','));
export const specs = (m: Model) => [m.mm && `${mm(m.mm)} mm`, m.cal && (/^(quartz|SolarBeat)/i.test(m.cal) ? m.cal : tr('calibre {0}', m.cal)), made(m.years)].filter(Boolean).join(', ');
export const modelPath = (brand: string, ref: string) => `/modele/${brand}/${keyOf(ref)}`;

/** Sous une proposition : sa fiche, ou d'où elle vient. */
export const hint = (m: Model) => specs(m) || (m.hay ? (m.key ? '' : tr('Toutes les références')) : tr('Ajoutée par un membre'));

export type Owned = Pick<Watch, 'id' | 'brand' | 'model' | 'year' | 'ref' | 'photos'> & { who: Who };
const OWNED = `id,brand,model,year,ref,photos,who:profiles!owner(${WHO})`;
/** La clé commune à toutes les écritures d'une même référence. */
const root = (all: Model[], w: { brand: string; ref: string }) => find(all, w.brand, w.ref)?.key ?? keyOf(w.ref);
/** Les montres de même référence, ou de même modèle quand la référence manque. Les collections privées n'y sont pas. */
export async function same(w: Sort): Promise<Owned[]> {
  if (HORS.includes(w.brand)) return [];
  const all = await catalog(), k = root(all, w), q = db.from('watches').select(OWNED).eq('brand', w.brand).order('created_at', { ascending: false }).limit(300);
  return k ? (await get<Owned[]>(q.like('key', `${k}%`))).filter((x) => root(all, x) === k) : get<Owned[]>(q.eq('model', w.model));
}
/** Toutes les montres d'une ligne, quelle que soit leur référence. */
export const family = async (brand: string, name: string) => get<Owned[]>(db.from('watches').select(OWNED).eq('brand', brand).ilike('model', `%${flat(name).split(' ').join('%')}%`).order('created_at', { ascending: false }).limit(300));
export const members = (l: Owned[]) => [...new Map(l.map((x) => [x.who.id, x.who])).values()];

/** Références du catalogue, puis celles que les membres ont saisies. */
async function hunt(q: string, n = 7): Promise<Model[]> {
  const all = await catalog(), hits = search(all, q, n), k = keyOf(q); if (hits.length >= n || k.length < 3) return hits;
  const rows = await get<Sort[]>(db.from('watches').select('brand,model,ref').neq('key', '').or(`key.like.${k}%,model.ilike."*${flat(q)}*"`).limit(40)).catch(() => []), seen = new Set(hits.map((m) => m.brand + m.key));
  for (const r of rows) { const key = root(all, r); if (hits.length < n && !seen.has(r.brand + key) && !find(all, r.brand, r.ref)) { seen.add(r.brand + key); hits.push({ brand: r.brand, ref: r.ref, name: r.model, key, mm: '', cal: '', years: '', nick: '', hay: '' }); } }
  return hits;
}
export function useHunt(q: string, n?: number) {
  const [hits, set] = useState<Model[]>([]);
  useEffect(() => { let on = true; const t = setTimeout(() => { if (keyOf(q).length < 2) return set([]); hunt(q, n).then((h) => { if (on) set(h); }, () => { if (on) set([]); }); }, 120); return () => { on = false; clearTimeout(t); }; }, [q, n]);
  return hits;
}

/** « 3 membres ont la même », avec leurs visages. */
export function Census({ w, not }: { w: Sort; not: string }) {
  const q = useData(async () => { const all = await catalog(), l = keyOf(w.ref) ? undefined : line(all, w.brand, w.model); return { list: await same(w), to: keyOf(w.ref) ? modelPath(w.brand, w.ref) : l && `/modele/${w.brand}/${idOf(l)}` }; }, [w.brand, w.ref, w.model]), to = q.data?.to, who = members(q.data?.list ?? []).filter((x) => x.id !== not); if (!who.length) return null;
  const body = <><span className="stack">{who.slice(0, 4).map((x) => <Avatar key={x.id} who={x} size={34} />)}</span><span><b>{tr('{0} la même', plural(who.length, 'autre membre a', 'autres membres ont'))}</b><small>{who.slice(0, 2).map((x) => `@${x.handle}`).join(', ')}{who.length > 2 && ` ${tr('et {0} de plus', who.length - 2)}`}</small></span></>;
  return to ? <A className="census" href={to}>{body}</A> : <div className="same"><p className="census">{body}</p><ul>{who.slice(0, 12).map((x) => <li key={x.id}><By who={x} size={34} /></li>)}</ul></div>;
}
