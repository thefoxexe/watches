import { tr } from './i18n';
/** Catalogue : le fichier n'est chargé qu'au premier besoin. */
export interface Model { brand: string; ref: string; name: string; mm: string; cal: string; years: string; nick: string; key: string; hay: string }
export const keyOf = (ref: string) => ref.toLowerCase().replace(/[^a-z0-9]/g, '');
export const flat = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const model = (brand: string, ref: string, name: string, nick = '', mm = '', cal = '', years = ''): Model => ({ brand, ref, name, mm, cal, years, nick, key: keyOf(ref), hay: ` ${flat(`${brand} ${name} ${nick}`)}` });
/** Références (montres.txt), puis lignes de chaque marque (lignes.txt). Chez Casio, le nom de la ligne est la référence. */
export function parse(refs: string, lines = '', more = ''): Model[] {
  const all = refs.split('\n').filter((l) => l && l[0] !== '#').map((l) => { const [brand, ref, name, mm, cal, years, nick] = l.split('~'); return model(brand, ref, name, nick, mm, cal, years); }), seen = new Set(all.map((m) => m.brand + m.key));
  for (const l of lines.split('\n')) {
    const [head, list = ''] = l.split('>'), [brand, label = ''] = head.split('=');
    for (const x of list.split(';').filter(Boolean)) { const [, name, nick = ''] = /^(.*?)(?: \((.*)\))?$/.exec(x)!, code = brand === 'casio' ? (/\b[A-Z]{1,4}-?[A-Z]*\d+[A-Z]*\b/.exec(name)?.[0] ?? '') : ''; if (!code || !seen.has(brand + keyOf(code))) all.push(model(brand, code, name, `${label} ${nick}`)); }
  }
  // autres.txt : marque~modèle~références, séparées par « ; », avec au besoin la taille et le calibre : « réf=43=H874 ».
  for (const l of more.split('\n')) { if (!l || l[0] === '#') continue; const [brand, name, list] = l.split('~'), one = model(brand, '', name); for (const x of list.split(';')) { const [ref, mm = '', cal = ''] = x.split('='); all.push({ ...one, ref, mm, cal, key: keyOf(ref) }); } }
  return all;
}
/** Une ligne sans référence a pour adresse « nom-… ». */
export const idOf = (m: Model) => m.key || `nom-${flat(m.name).replace(/ /g, '-')}`;
export const line = (all: Model[], brand: string, name: string) => all.find((m) => m.brand === brand && !m.key && flat(m.name) === flat(name));

/** Les modèles d'une marque, chacun avec ses références : la ligne la plus précise l'emporte. */
export interface Line { name: string; nick: string; refs: Model[]; all: Model[] }
export function range(all: Model[], brand: string): Line[] {
  const mine = all.filter((m) => m.brand === brand), out = new Map<string, Line>(), base = mine.filter((m) => !m.key).map((m) => m.name).sort((a, b) => b.length - a.length);
  const put = (name: string, m: Model) => { const l = out.get(flat(name)) ?? { name, nick: '', refs: [], all: [] }; l.all.push(m); l.nick += m.nick ? ` ${m.nick}` : ''; if (m.key) l.refs.push(m); out.set(flat(name), l); };
  for (const m of mine) if (!m.key) put(m.name, m);
  for (const m of mine) if (m.key) { const bare = m.name.replace(m.ref, '').trim() || m.name; put(base.find((n) => ` ${flat(bare)} `.includes(` ${flat(n)} `)) ?? bare, m); }
  return [...out.values()];
}

/** Tous les mots doivent coller : à la référence, à la marque, au modèle ou au surnom. La référence passe devant. */
export function search(all: Model[], q: string, n = 8): Model[] {
  const hits = look(all, q, n); if (hits.length || flat(q).length < 5) return hits;
  const near = mend(all, q); return near === flat(q) ? hits : look(all, near, n);
}
/** Fautes de frappe : chaque mot inconnu est remplacé par le mot du catalogue le plus proche. */
function mend(all: Model[], q: string) {
  const known = new Set<string>(); for (const m of all) for (const w of m.hay.split(' ')) if (w.length > 3) known.add(w);
  return flat(q).split(' ').map((w) => { if (w.length < 5 || /\d/.test(w)) return w; let best = w, d = w.length > 7 ? 3 : 2; for (const k of known) { if (k.startsWith(w)) return w; const x = gap(w, k, d); if (x < d) { d = x; best = k; } } return best; }).join(' ');
}
/** Nombre de lettres à changer, ajouter ou retirer pour passer d'un mot à l'autre. */
function gap(a: string, b: string, max: number) {
  if (Math.abs(a.length - b.length) >= max) return max; let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); row = next; }
  return row[b.length];
}
function look(all: Model[], q: string, n: number): Model[] {
  const words = flat(q).split(' ').filter(Boolean), whole = keyOf(q); if (whole.length < 2) return [];
  const hits: [number, Model][] = [];
  for (const m of all) {
    let s = m.key === whole ? 100 : m.key.startsWith(whole) ? 60 : whole.length > 3 && m.key.includes(whole) ? 45 : m.key.length > 5 && whole.length - m.key.length < 4 && whole.startsWith(m.key) ? 30 : 0; // « SRPE51K1 » mène à « SRPE51 »
    if (!s) for (const w of words) { const p = m.key.startsWith(w) && w.length > 2 ? 20 : m.hay.includes(` ${w}`) ? 10 : w.length > 3 && m.key.includes(w) ? 8 : w.length > 2 && m.hay.includes(w) ? 4 : 0; if (!p) { s = 0; break; } s += p; }
    if (!s && whole.length > 5 && m.hay.replace(/ /g, '').includes(whole)) s = 6; // « date just », « gmtmaster »
    if (s && !m.key && flat(m.name) === flat(q)) s += 30; // la ligne exacte avant ses références
    if (s) hits.push([s + (m.years.endsWith('-') ? 1 : 0) - (!m.key ? 2 : m.mm ? 0 : 1), m]);
  }
  return hits.sort((a, b) => b[0] - a[0]).slice(0, n).map((x) => x[1]);
}
/** La fiche d'une référence, même avec son suffixe de cadran (126334-0001). */
export function find(all: Model[], brand: string, ref: string): Model | undefined {
  const k = keyOf(ref), mine = all.filter((m) => m.brand === brand && m.key.length > 2 && k.startsWith(m.key));
  return mine.sort((a, b) => b.key.length - a.key.length).find((m) => m.key === k || (m.key.length > 3 && !(/\d$/.test(m.key) && /^\d/.test(k.slice(m.key.length)) && !/^000/.test(k.slice(m.key.length)))));
}
export const made = (y: string) => { const [a, b] = y.split('-'); return !y ? '' : b === undefined ? a : b ? tr('{0} à {1}', a, b) : tr('depuis {0}', a); };
