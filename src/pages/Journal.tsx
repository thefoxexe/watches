import type { MouseEvent } from 'react';
import { A, go, useHead } from '../lib/app';
import { sorted } from '../lib/journal';
import { PICS, Shot } from '../shots';
import { Icon, Missing, Share } from '../ui';

const ALL = sorted(import.meta.glob<string>('../journal/*.md', { query: '?raw', import: 'default', eager: true })), SHOWN = ALL.filter((a) => !a.hidden);
export const day = (d: string) => new Date(d + 'T12:00:00Z').toLocaleDateString('fr-CH', { day: 'numeric', month: 'long', year: 'numeric' });
const List = ({ list }: { list: typeof ALL }) => <ul className="press">{list.map((a) => <li key={a.slug}><A href={`/journal/${a.slug}`}><img src={a.image} alt="" width={1200} height={800} loading="lazy" /><b>{a.title}</b><span>{a.summary}</span></A></li>)}</ul>;
export default function Journal({ slug }: { slug: string }) {
  const a = ALL.find((x) => x.slug === slug);
  useHead(a ? `${a.title} | 10-10` : 'Le Journal : guides et histoires de montres | 10-10', a?.summary ?? 'Guides d’achat, références, entretien et histoires : le journal de 10-10, le réseau des passionnés de montres.');
  if (!slug) return <div className="wrap page"><h1>Le Journal</h1><p className="lede">Des guides courts pour choisir, reconnaître et garder ses montres.</p><List list={SHOWN} /></div>;
  if (!a) return <Missing what="Cet article" />;
  const kin = ALL.filter((x) => x.hidden === a.hidden); // un article caché n'en fait découvrir que d'autres comme lui
  const click = (e: MouseEvent) => { const l = (e.target as HTMLElement).closest('a'); if (l && !e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0) { e.preventDefault(); go(l.getAttribute('href')!); } };
  return <article className="wrap page read"><A className="back" href="/journal"><Icon n="left" />Le Journal</A><h1>{a.title}</h1><p className="lede">{a.summary}</p><p className="mut">{day(a.date)}, {a.minutes} min de lecture</p>
    <Shot p={PICS.find((p) => p.wide === a.image)!} /><div className="prose" onClick={click} dangerouslySetInnerHTML={{ __html: a.html }} />
    <p className="row"><A className="btn" href="/compte/inscription">Rejoindre 10-10</A><Share path={`/journal/${a.slug}`}>Partager</Share></p>
    <h2>À lire ensuite</h2><List list={[...kin.slice(kin.indexOf(a) + 1), ...kin].filter((x) => x !== a).slice(0, 3)} /></article>;
}
