import raw from './data/photos.txt?raw';
import { A, useApp, useData, useHead } from './lib/app';
import { OFFICIAL, WHO, db, get, photoUrl, type Post, type Who } from './lib/db';
import { FAMOUS, fame } from './lib/shelf';
import { cover, showcase, credit, under, pics, pictured, type Pic } from './lib/photos';
import { Logo, hasLogo } from './logo';
import { lang, tr } from './lib/i18n';
import { plural } from './lib/util';
import { Glide } from './glide';
import { olds } from './lib/journal';
import archives from './data/archives.txt?raw';
export const OLD = olds(archives);

export const PICS = pics(raw);
export const showcaseOf = (brand: string) => showcase(PICS, brand);
export const coverOf = (brand: string) => cover(PICS, brand);
export const pictureOf = (brand: string, name: string, ref: string) => pictured(PICS, brand, name, ref);
/** Une photo du site, sa légende et son auteur. */
export const Shot = ({ p, note = '', className = 'shown' }: { p: Pic; note?: string; className?: string }) => {
  const fr = lang() === 'fr', c = under(p);
  return <figure className={className}><img src={p.wide} alt={fr ? p.label : ''} width={1200} height={800} />{(fr || note || c) && <figcaption>{note}{fr && `${p.label}.`}{c && <> <A href="/credits">{c}</A></>}</figcaption>}</figure>;
};
export interface Face { tall: string; wide: string; label: string; by?: string; href?: string; credit: string }
type Best = Pick<Post, 'id' | 'photo' | 'brand' | 'model'> & { author: Who };
let best: Promise<Best[]> | undefined;
/** La photo d'une marque : celle du site, sinon la plus aimée parmi celles des membres, avec son auteur. */
export function useFaces() {
  const { list } = useApp(), blocked = list('blocks'), rows = useData(() => (best ??= get<Best[]>(db.from('posts').select(`id,photo,brand,model,author:profiles!author(${WHO})`).neq('author', OFFICIAL).not('brand', 'in', '(horlogerie,autres)').order('likes', { ascending: false }).order('created_at', { ascending: false }).limit(400)).catch(() => { best = undefined; return []; })), []).data ?? [];
  return (brand: string): Face | undefined => {
    const p = coverOf(brand); if (p) return { tall: p.tall, wide: p.wide, label: p.label, credit: under(p) };
    const x = rows.find((r) => r.brand === brand && !blocked.includes(r.author.id)), u = x && photoUrl(x.photo); return x && { tall: u!, wide: u!, label: `${x.model || tr('Montre')}, ${tr('photo de @{0}', x.author.handle)}`, by: x.author.handle, href: `/photo/${x.id}`, credit: `@${x.author.handle}` };
  };
}
/** Les marques, à faire défiler : celles qui ont leur logo, puis celles que les membres ont montrées. */
export function Houses({ mark }: { mark?: string }) {
  const { brands } = useApp(), talk = mark !== undefined, first = [...new Set([...FAMOUS.filter(hasLogo), ...PICS.map((p) => p.brand).filter(Boolean)])].sort((a, b) => fame(a) - fame(b) || +hasLogo(b) - +hasLogo(a)), all = [...first, ...brands.filter((b) => b.salon && b.posts > 0 && !first.includes(b.slug)).sort((a, b) => b.posts - a.posts).map((b) => b.slug)];
  if (talk) { const n = (s: string) => (s === mark ? 1e6 : brands.find((b) => b.slug === s)?.threads ?? 0); for (const b of brands) if (b.salon && (b.threads || b.slug === mark) && !all.includes(b.slug)) all.push(b.slug); all.sort((a, b) => n(b) - n(a)); }
  return <Glide label={talk ? tr('Filtrer par marque') : tr('Marques')} talk={talk}>{all.flatMap((s) => { const b = brands.find((x) => x.slug === s); return b ? [<li key={s}><A href={talk ? (s === mark ? '/salons' : `/salons?marque=${s}`) : `/salons/${s}`} aria-current={s === mark || undefined}><i className="spot"><Logo brand={s} /></i><b>{b.name}</b>{!talk && b.followers > 0 && <small>{plural(b.followers, 'abonné')}</small>}</A></li>] : []; })}</Glide>;
}
export function Credits() {
  useHead(tr('Photos et crédits | 10-10'), tr('Les photographes et les licences des photos de montres utilisées par 10-10.'));
  return <div className="wrap page"><h1>{tr('Photos et crédits')}</h1><p className="lede">{tr('Les photos du décor et du Journal viennent d’Unsplash, de Pexels et de Wikimedia Commons, sous licence libre, et des archives publiques de la Bibliothèque du Congrès et de la NASA. Elles ont été recadrées. Celles du fil appartiennent aux membres.')}</p><p className="lede">{tr('Fiches techniques Casio, Citizen, Lip, Orient, Seiko et Timex : MyWatchPrices, licence CC BY 4.0, remises en forme par 10-10.')} <a href="https://mywatchprices.com/presse/" target="_blank" rel="noreferrer">mywatchprices.com</a></p>
    <ul className="press credits">{PICS.map((p) => <li key={p.name}><a href={p.from} target="_blank" rel="noreferrer"><img src={p.wide} alt={p.label} width={1200} height={800} loading="lazy" /><b>{p.label}</b><span>{credit(p)}</span></a></li>)}{OLD.map((p) => <li key={p.name}><a href={p.from} target="_blank" rel="noreferrer"><img src={p.src} alt="" width={560} height={700} loading="lazy" /><span>{p.credit}</span></a></li>)}</ul></div>;
}
