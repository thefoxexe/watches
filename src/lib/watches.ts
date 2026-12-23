/** Catalogue : le fichier n'est chargé qu'au premier besoin. */
export interface Model { brand: string; ref: string; name: string; mm: string; cal: string; years: string; nick: string; key: string; hay: string }
export const keyOf = (ref: string) => ref.toLowerCase().replace(/[^a-z0-9]/g, '');
export const flat = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const model = (brand: string, ref: string, name: string, nick = '', mm = '', cal = '', years = ''): Model => ({ brand, ref, name, mm, cal, years, nick, key: keyOf(ref), hay: ` ${flat(`${brand} ${name} ${nick}`)}` });
/** Références (montres.txt), puis lignes de chaque marque (lignes.txt). Chez Casio, le nom de la ligne est la référence. */
export function parse(refs: string, lines = ''): Model[] {
  const all = refs.split('\n').filter((l) => l && l[0] !== '#').map((l) => { const [brand, ref, name, mm, cal, years, nick] = l.split('~'); return model(brand, ref, name, nick, mm, cal, years); }), seen = new Set(all.map((m) => m.brand + m.key));
  for (const l of lines.split('\n')) {
    const [head, list = ''] = l.split('>'), [brand, label = ''] = head.split('=');
    for (const x of list.split(';').filter(Boolean)) { const [, name, nick = ''] = /^(.*?)(?: \((.*)\))?$/.exec(x)!, code = brand === 'casio' ? (/\b[A-Z]{1,4}-?[A-Z]*\d+[A-Z]*\b/.exec(name)?.[0] ?? '') : ''; if (!code || !seen.has(brand + keyOf(code))) all.push(model(brand, code, name, `${label} ${nick}`)); }
  }
  return all;
}
let once: Promise<Model[]> | undefined;
export const catalog = () => (once ??= Promise.all([import('../data/montres.txt?raw'), import('../data/lignes.txt?raw')]).then(([a, b]) => parse(a.default, b.default), (e) => { once = undefined; throw e; }));
/** Une ligne sans référence a pour adresse « nom-… ». */
export const idOf = (m: Model) => m.key || `nom-${flat(m.name).replace(/ /g, '-')}`;
export const line = (all: Model[], brand: string, name: string) => all.find((m) => m.brand === brand && !m.key && flat(m.name) === flat(name));

/** Tous les mots doivent coller : à la référence, à la marque, au modèle ou au surnom. La référence passe devant. */
export function search(all: Model[], q: string, n = 8): Model[] {
  const words = flat(q).split(' ').filter(Boolean), whole = keyOf(q); if (whole.length < 2) return [];
  const hits: [number, Model][] = [];
  for (const m of all) {
    let s = m.key === whole ? 100 : m.key.startsWith(whole) ? 60 : whole.length > 3 && m.key.includes(whole) ? 45 : 0;
    if (!s) for (const w of words) { const p = m.key.startsWith(w) && w.length > 2 ? 20 : m.hay.includes(` ${w}`) ? 10 : w.length > 3 && m.key.includes(w) ? 8 : 0; if (!p) { s = 0; break; } s += p; }
    if (s && !m.key && flat(m.name) === flat(q)) s += 30; // la ligne exacte avant ses références
    if (s) hits.push([s + (m.years.endsWith('-') ? 1 : 0) - (m.key ? 0 : 2), m]);
  }
  return hits.sort((a, b) => b[0] - a[0]).slice(0, n).map((x) => x[1]);
}
/** La fiche d'une référence, même avec son suffixe de cadran (126334-0001). */
export function find(all: Model[], brand: string, ref: string): Model | undefined {
  const k = keyOf(ref), mine = all.filter((m) => m.brand === brand && m.key.length > 2 && k.startsWith(m.key));
  return mine.sort((a, b) => b.key.length - a.key.length).find((m) => m.key === k || (m.key.length > 3 && !(/\d$/.test(m.key) && /^\d/.test(k.slice(m.key.length)) && !/^000/.test(k.slice(m.key.length)))));
}
export const made = (y: string) => { const [a, b] = y.split('-'); return !y ? '' : b === undefined ? a : b ? `${a} à ${b}` : `depuis ${a}`; };
