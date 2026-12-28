import { use, type MouseEvent } from 'react';
import { A, go, useApp, useHead } from '../lib/app';
import { ART } from '../journal/photos';
import { halves, sorted, type Article } from '../lib/journal';
import { PICS, Shot } from '../shots';
import { Icon, Missing, Share } from '../ui';
import { lang, tr, locale, type Lang } from '../lib/i18n';

const FR = sorted(import.meta.glob<string>('../journal/*.md', { query: '?raw', import: 'default', eager: true }), ART);
/** Le Journal de la langue affichée ; à défaut, en français. */
const LOAD = { en: () => import('../journal/en'), de: () => import('../journal/de'), it: () => import('../journal/it') };
const sets: Partial<Record<Lang, Article[]>> = { fr: FR };
const press = (l: Lang) => sets[l] ?? use((wait[l] ??= LOAD[l as keyof typeof LOAD]().then((m) => (sets[l] = m.default.length ? m.default : FR)))), wait: Partial<Record<Lang, Promise<Article[]>>> = {};
export const day = (d: string) => new Date(d + 'T12:00:00Z').toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' });
const List = ({ list }: { list: Article[] }) => <ul className="press">{list.map((a) => <li key={a.slug}><A href={`/journal/${a.slug}`}><img src={a.image} alt={a.title} width={1200} height={800} loading="lazy" /><b>{a.title}</b><span>{a.summary}</span></A></li>)}</ul>;
export default function Journal({ slug }: { slug: string }) {
  const { me } = useApp(), ALL = press(lang()), SHOWN = ALL.filter((a) => !a.hidden), a = ALL.find((x) => x.slug === slug);
  useHead(a ? `${a.title} | 10-10` : tr('Le Journal : guides et histoires de montres | 10-10'), a?.summary ?? tr('Guides d’achat, références, entretien et histoires : le journal de 10-10, le réseau des passionnés de montres.'));
  if (!slug) return <div className="wrap page"><h1>{tr('Le Journal')}</h1><p className="lede">{tr('Des guides courts pour choisir, reconnaître et garder ses montres.')}</p><List list={SHOWN} /></div>;
  if (!a) return <Missing what={tr('Cet article')} />;
  const kin = ALL.filter((x) => x.hidden === a.hidden); // un article caché n'en fait découvrir que d'autres comme lui
  const click = (e: MouseEvent) => { const l = (e.target as HTMLElement).closest('a'); if (l && !e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0) { e.preventDefault(); go(l.getAttribute('href')!); } };
  const [top, rest] = halves(a.html), join = <A className="btn" href="/compte/inscription">{tr('Rejoindre gratuitement')}</A>;
  return <article className="wrap page read"><A className="back" href="/journal"><Icon n="left" />{tr('Le Journal')}</A><h1>{a.title}</h1><p className="lede">{a.summary}</p><p className="mut">{tr('{0}, {1} min de lecture', day(a.date), a.minutes)}</p>
    <Shot p={PICS.find((p) => p.wide === a.image)!} /><div className="prose" onClick={click} dangerouslySetInnerHTML={{ __html: top }} />
    {!me && <aside className="call"><b>{tr('Et vous, vous portez quoi ?')}</b><p>{tr('Montrez votre montre et trouvez ceux qui ont la même. C’est gratuit et ça prend une minute.')}</p>{join}</aside>}
    {rest && <div className="prose" onClick={click} dangerouslySetInnerHTML={{ __html: rest }} />}
    <p className="row">{me ? <A className="btn" href="/publier">{tr('Publier')}</A> : join}<Share path={`/journal/${a.slug}`}>{tr('Partager')}</Share></p>
    <h2>{tr('À lire ensuite')}</h2><List list={[...kin.slice(kin.indexOf(a) + 1), ...kin].filter((x) => x !== a).slice(0, 3)} /></article>;
}
