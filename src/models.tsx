import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { A, useApp, useData } from './lib/app';
import { WHO, db, get, type Watch, type Who } from './lib/db';
import { plural } from './lib/util';
import { catalog } from './lib/catalog';
import { find, flat, idOf, keyOf, line, made, search, type Model } from './lib/watches';
import { Avatar, BrandSelect, By, Icon } from './ui';

/** Ce que l'on retient d'une montre : marque, modèle, référence. */
export interface Sort { brand: string; model: string; ref: string }
export const HORS = ['horlogerie', 'vintage', 'autres'];
export const specs = (m: Model) => [m.mm && `${m.mm.replace('.', ',')} mm`, m.cal && (/^(quartz|SolarBeat)/i.test(m.cal) ? m.cal : `calibre ${m.cal}`), made(m.years)].filter(Boolean).join(', ');
export const modelPath = (brand: string, ref: string) => `/modele/${brand}/${keyOf(ref)}`;

/** Sous une proposition : sa fiche, ou d'où elle vient. */
export const hint = (m: Model) => specs(m) || (m.hay ? (m.key ? '' : 'Toutes les références') : 'Ajoutée par un membre');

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

/** Le champ intelligent : une référence, un surnom, une marque ; on choisit, tout se remplit. */
export function Which({ start, optional }: { start?: Sort; optional?: boolean }) {
  const { brands, brandName } = useApp(), [v, setV] = useState<Sort>(start ?? { brand: '', model: '', ref: '' }), [q, setQ] = useState(''), [at, setAt] = useState(0), [shut, setShut] = useState(false), hits = useHunt(q);
  const model = useRef<HTMLInputElement>(null), known = useData(async () => (v.brand && v.ref ? find(await catalog(), v.brand, v.ref) : undefined), [v.brand, v.ref]).data;
  const text = q.trim(), open = text.length > 1 && !shut, last = hits.length; // la dernière ligne garde le texte tel quel
  const take = (i: number) => {
    const m = hits[i];
    if (m) setV({ brand: m.brand, model: m.name, ref: m.ref });
    else {
      const b = [...brands].sort((x, y) => y.name.length - x.name.length).find((x) => !HORS.includes(x.slug) && ` ${flat(text)} `.includes(` ${flat(x.name)} `)), rest = b ? flat(text).replace(flat(b.name), '').trim() : text, isRef = /\d/.test(rest) && !/\s/.test(rest);
      setV({ brand: b?.slug ?? v.brand, model: (isRef ? v.model : b ? text.replace(new RegExp(b.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), '').trim() || rest : text).slice(0, 60), ref: isRef ? rest.toUpperCase().slice(0, 40) : '' }); setTimeout(() => model.current?.focus());
    }
    setQ(''); setAt(0);
  };
  const key = (e: KeyboardEvent) => {
    if (!open) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setAt((x) => (x + (e.key === 'ArrowDown' ? 1 : last)) % (last + 1)); }
    else if (e.key === 'Enter') { e.preventDefault(); take(at); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setShut(true); }
  };
  return <div className="which">
    <label htmlFor="w-find">Quelle montre ?</label>
    <div className="seek"><Icon n="find" /><input id="w-find" type="text" value={q} autoComplete="off" autoCapitalize="off" spellCheck={false} enterKeyHint="search" placeholder="Tsuyosa, 5711, F-91W, Hulk…" role="combobox" aria-expanded={open} aria-controls="w-hits" aria-autocomplete="list" aria-activedescendant={open ? `w-hit-${at}` : undefined} aria-describedby="w-help" onChange={(e) => { setQ(e.target.value); setAt(0); setShut(false); }} onKeyDown={key} /></div>
    {open && <ul id="w-hits" className="hits" role="listbox" aria-label="Montres proposées">{hits.map((m, i) => <li key={m.brand + idOf(m)} id={`w-hit-${i}`} role="option" aria-selected={i === at} onMouseEnter={() => setAt(i)} onMouseDown={(e) => e.preventDefault()} onClick={() => take(i)}><span><b>{brandName(m.brand)}</b> {m.name}</span><span className="ref">{m.ref}</span>{hint(m) && <small>{hint(m)}</small>}</li>)}
      <li id={`w-hit-${last}`} role="option" aria-selected={at === last} onMouseEnter={() => setAt(last)} onMouseDown={(e) => e.preventDefault()} onClick={() => take(last)}><span>Garder « {text} »</span><small>Et compléter à la main</small></li></ul>}
    <p id="w-help" className="hint">Tapez une référence, un modèle ou un surnom. La référence, jamais le numéro de série : il doit rester secret.</p>
    <div className="two"><label>Marque<BrandSelect value={v.brand} set={(brand) => setV({ ...v, brand })} /></label><label>Référence<input id="w-ref" name="ref" maxLength={40} value={v.ref} onChange={(e) => setV({ ...v, ref: e.target.value })} autoComplete="off" spellCheck={false} /></label></div>
    <label>Modèle<input id="f-model" ref={model} name="model" required={!optional} maxLength={60} value={v.model} onChange={(e) => setV({ ...v, model: e.target.value })} autoComplete="off" /></label>
    {known && <p className="known"><Icon n="watch" /><span>Référence reconnue<small>{specs(known) || known.name}</small></span></p>}
  </div>;
}

/** « 3 membres ont la même », avec leurs visages. */
export function Census({ w, not }: { w: Sort; not: string }) {
  const q = useData(async () => { const all = await catalog(), l = keyOf(w.ref) ? undefined : line(all, w.brand, w.model); return { list: await same(w), to: keyOf(w.ref) ? modelPath(w.brand, w.ref) : l && `/modele/${w.brand}/${idOf(l)}` }; }, [w.brand, w.ref, w.model]), to = q.data?.to, who = members(q.data?.list ?? []).filter((x) => x.id !== not); if (!who.length) return null;
  const body = <><span className="stack">{who.slice(0, 4).map((x) => <Avatar key={x.id} who={x} size={34} />)}</span><span><b>{plural(who.length, 'autre membre a', 'autres membres ont')} la même</b><small>{who.slice(0, 2).map((x) => `@${x.handle}`).join(', ')}{who.length > 2 && ` et ${who.length - 2} de plus`}</small></span></>;
  return to ? <A className="census" href={to}>{body}</A> : <div className="same"><p className="census">{body}</p><ul>{who.slice(0, 12).map((x) => <li key={x.id}><By who={x} size={34} /></li>)}</ul></div>;
}
