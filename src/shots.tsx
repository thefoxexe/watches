import raw from './data/photos.txt?raw';
import { A, useApp, useHead } from './lib/app';
import { cover, credit, pics, pictured, type Pic } from './lib/photos';

export const PICS = pics(raw);
export const coverOf = (brand: string) => cover(PICS, brand);
export const pictureOf = (brand: string, name: string, ref: string) => pictured(PICS, brand, name, ref);
/** Une photo du site, sa légende et son auteur. */
export const Shot = ({ p, note = '', className = 'shown' }: { p: Pic; note?: string; className?: string }) => <figure className={className}><img src={p.wide} alt={p.label} width={1200} height={800} /><figcaption>{note}{p.label}. <A href="/credits">{credit(p)}</A></figcaption></figure>;
/** Les marques en photos, à faire défiler. */
export function Houses() {
  const { brands } = useApp(), seen = new Set<string>(), list = PICS.filter((p) => p.brand && !seen.has(p.brand) && seen.add(p.brand)).flatMap((p) => { const b = brands.find((x) => x.slug === p.brand); return b ? [{ p, b }] : []; });
  return <ul className="houses" aria-label="Marques en photos">{list.map(({ p, b }) => <li key={b.slug}><A href={`/salons/${b.slug}`}><img src={p.tall} alt="" width={560} height={700} loading="lazy" /><b>{b.name}</b></A></li>)}</ul>;
}
export function Credits() {
  useHead('Photos et crédits | 10-10', 'Les photographes et les licences des photos de montres utilisées par 10-10.');
  return <div className="wrap page"><h1>Photos et crédits</h1><p className="lede">Les photos du décor et du Journal viennent d’Unsplash et de Wikimedia Commons, sous licence libre. Elles ont été recadrées. Celles du fil appartiennent aux membres.</p>
    <ul className="press credits">{PICS.map((p) => <li key={p.name}><a href={p.from} target="_blank" rel="noreferrer"><img src={p.tall} alt="" width={560} height={700} loading="lazy" /><b>{p.label}</b><span>{credit(p)}</span></a></li>)}</ul></div>;
}
