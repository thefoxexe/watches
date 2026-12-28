import raw from './data/photos.txt?raw';
import { A, useApp, useData, useHead } from './lib/app';
import { WHO, db, get, photoUrl, type Post, type Who } from './lib/db';
import { cover, credit, under, pics, pictured, type Pic } from './lib/photos';
import { lang, tr } from './lib/i18n';
import { olds } from './lib/journal';
import archives from './data/archives.txt?raw';
export const OLD = olds(archives);

export const PICS = pics(raw);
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
  const { list } = useApp(), blocked = list('blocks'), rows = useData(() => (best ??= get<Best[]>(db.from('posts').select(`id,photo,brand,model,author:profiles!author(${WHO})`).not('brand', 'in', '(horlogerie,autres)').order('likes', { ascending: false }).order('created_at', { ascending: false }).limit(400)).catch(() => { best = undefined; return []; })), []).data ?? [];
  return (brand: string): Face | undefined => {
    const p = coverOf(brand); if (p) return { tall: p.tall, wide: p.wide, label: p.label, credit: under(p) };
    const x = rows.find((r) => r.brand === brand && !blocked.includes(r.author.id)), u = x && photoUrl(x.photo); return x && { tall: u!, wide: u!, label: `${x.model || tr('Montre')}, ${tr('photo de @{0}', x.author.handle)}`, by: x.author.handle, href: `/photo/${x.id}`, credit: `@${x.author.handle}` };
  };
}
/** Les marques en photos, à faire défiler : celles du site, puis celles que les membres ont montrées. */
export function Houses() {
  const { brands } = useApp(), face = useFaces(), first = [...new Set(PICS.map((p) => p.brand).filter(Boolean))], all = [...first, ...brands.filter((b) => b.salon && b.posts > 0 && !first.includes(b.slug)).sort((a, b) => b.posts - a.posts).map((b) => b.slug)];
  return <ul className="houses" aria-label={tr('Marques en photos')}>{all.flatMap((s) => { const b = brands.find((x) => x.slug === s), f = face(s); return b && f ? [<li key={s}><A href={`/salons/${s}`}><img src={f.tall} alt="" width={560} height={700} loading="lazy" /><b>{b.name}</b>{f.by && <i className="sig">@{f.by}</i>}</A></li>] : []; })}</ul>;
}
export function Credits() {
  useHead(tr('Photos et crédits | 10-10'), tr('Les photographes et les licences des photos de montres utilisées par 10-10.'));
  return <div className="wrap page"><h1>{tr('Photos et crédits')}</h1><p className="lede">{tr('Les photos du décor et du Journal viennent d’Unsplash et de Wikimedia Commons, sous licence libre, et des archives publiques de la Bibliothèque du Congrès et de la NASA. Elles ont été recadrées. Celles du fil appartiennent aux membres.')}</p>
    <ul className="press credits">{PICS.map((p) => <li key={p.name}><a href={p.from} target="_blank" rel="noreferrer"><img src={p.wide} alt={p.label} width={1200} height={800} loading="lazy" /><b>{p.label}</b><span>{credit(p)}</span></a></li>)}{OLD.map((p) => <li key={p.name}><a href={p.from} target="_blank" rel="noreferrer"><img src={p.src} alt="" width={560} height={700} loading="lazy" /><span>{p.credit}</span></a></li>)}</ul></div>;
}
