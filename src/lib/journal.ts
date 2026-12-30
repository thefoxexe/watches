import { under, type Pic } from './photos';
/** Le Journal : des fichiers texte (src/journal), quelques lignes d'en-tête, puis des paragraphes, des « ## », des « - », **gras**, [liens](/) et des photos : « ![nom|légende] », prises dans src/data/photos.txt ou src/data/archives.txt.
 * « cache: oui » : l’article a son adresse et figure dans le plan du site, mais rien n’y mène depuis l’application. */
export interface Article { slug: string; title: string; summary: string; image: string; date: string; html: string; minutes: number; hidden: boolean; fresh: string; shots: string[] }
export interface Old { name: string; w: number; h: number; src: string; credit: string; from: string }
/** Les photos d’archives : musées et agences publiques, avec l’adresse de l’original. */
export const olds = (text: string): Old[] => text.split('\n').filter((l) => l && l[0] !== '#').map((l) => { const [name, w, h, credit, from] = l.split('~'); return { name, w: +w, h: +h, credit, from, src: `/photos/archives/${name}.jpg` }; });
export type Stock = Map<string, { src: string; w: number; h: number; credit: string }>;
export const stock = (p: Pic[], o: Old[]): Stock => new Map<string, { src: string; w: number; h: number; credit: string }>([...p.map((x) => [x.name, { src: x.wide, w: 1200, h: 800, credit: under(x) }] as const), ...o.map((x) => [x.name, x] as const)]);
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const tight = (s: string) => s.replace(/ ([:;?!»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
const inline = (s: string) => esc(tight(s)).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\[([^\]]+)\]\((\/[^)\s]*)\)/g, '<a href="$2">$1</a>');
export function article(slug: string, text: string, art: Stock = new Map()): Article {
  const cut = text.indexOf('\n\n'), head = Object.fromEntries(text.slice(0, cut).split('\n').map((l) => [l.slice(0, l.indexOf(':')), l.slice(l.indexOf(':') + 1).trim()])), body = text.slice(cut).trim();
  const shots: string[] = [], figure = (b: string) => { const [name, say] = b.slice(2, -1).split('|'), x = art.get(name); if (!x) return ''; shots.push(x.src); return `<figure${x.h > x.w ? ' class="high"' : ''}><img src="${x.src}" alt="${esc(tight(say))}" width="${x.w}" height="${x.h}" loading="lazy"><figcaption>${inline(say)}${x.credit ? ` <a href="/credits">${esc(x.credit)}</a>` : ''}</figcaption></figure>`; };
  const html = body.split(/\n\n+/).map((b) => (b.startsWith('![') ? figure(b) : b.startsWith('## ') ? `<h2>${inline(b.slice(3))}</h2>` : b.startsWith('- ') ? `<ul>${b.split('\n').map((l) => `<li>${inline(l.slice(2))}</li>`).join('')}</ul>` : `<p>${inline(b.replace(/\n/g, ' '))}</p>`)).join('\n');
  return { slug, title: tight(head.titre), summary: tight(head.resume), image: `/photos/montres/${head.image}.jpg`, date: head.date, html, shots, fresh: head.maj ?? head.date, hidden: head.cache === 'oui', minutes: Math.max(1, Math.round(body.split(/\s+/).length / 220)) };
}
/** L’article en deux morceaux, coupé avant son deuxième intertitre : l’invitation à rejoindre 10-10 se place entre les deux. */
export const halves = (html: string): [string, string] => { const i = html.indexOf('<h2>', html.indexOf('<h2>') + 4); return i < 0 || !html.includes('<h2>') ? [html, ''] : [html.slice(0, i), html.slice(i)]; };
/** Les plus belles couvertures ouvrent le Journal. */
const FRONT = 'histoire-de-rolex comment-fonctionne-une-montre-mecanique histoire-du-chronometrage-sportif montres-et-aviation etancheite-des-montres breitling-superocean-heritage histoire-de-patek-philippe complications-horlogeres histoire-d-omega cosc-metas-chronometre seiko-presage-cocktail-time comment-utiliser-un-chronographe'.split(' ');
const rank = (s: string) => { const i = FRONT.indexOf(s); return i < 0 ? FRONT.length : i; };
export const sorted = (files: Record<string, string>, art?: Stock) => Object.entries(files).map(([p, t]) => article(p.replace(/^.*\/|\.md$/g, ''), t, art)).sort((a, b) => rank(a.slug) - rank(b.slug) || b.date.localeCompare(a.date) || a.title.localeCompare(b.title, 'fr'));
