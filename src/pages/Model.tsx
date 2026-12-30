import { A, useApp, useData, useHead } from '../lib/app';
import { POST, db, get, type Post } from '../lib/db';
import { bare, plural } from '../lib/util';
import { catalog } from '../lib/catalog';
import { find, idOf, made, range } from '../lib/watches';
import { family, hint, members, mm, same, useHunt } from '../models';
import { Shot, pictureOf } from '../shots';
import { At, By, Feed, Follow, Icon, Missing, Share, Wait } from '../ui';
import { Plus } from './Guide';
import { Invite } from '../join';
import { Dial, useWatchForm } from './Watch';
import { tr } from '../lib/i18n';

/** La page d'une référence : sa fiche, et les membres qui la portent. */
export function ModelPage({ brand, id }: { brand: string; id: string }) {
  const { me, brands, brandName, gate } = useApp(), q = useData(async () => { const all = await catalog(), named = id.startsWith('nom-'), m = named ? (all.find((x) => x.brand === brand && idOf(x) === id) ?? range(all, brand).map((x) => ({ ...x.all[0], name: x.name, ref: '', key: '', mm: '', cal: '', years: '', nick: '' })).find((x) => idOf(x) === id)) : find(all, brand, id); return { m, list: !named ? await same({ brand, model: '', ref: m?.ref ?? id }) : m ? await family(brand, m.name) : [] }; }, [brand, id, !!me]);
  const m = q.data?.m, list = q.data?.list ?? [], who = members(list), sort = { brand, model: m?.name ?? list[0]?.model ?? '', ref: m ? m.ref : (list[0]?.ref ?? '') }, form = useWatchForm(q.load, undefined, sort);
  const full = `${brandName(brand)} ${bare(brandName(brand), sort.model)}${sort.ref && !sort.model.includes(sort.ref) ? ` ${sort.ref}` : ''}`; useHead(sort.model ? tr('{0} : fiche, photos et propriétaires | 10-10', full) : undefined, tr('{0} : voyez les membres qui la possèdent et leurs photos.', full), !m && !!q.data);
  if (!q.data || !brands.length) return <Wait error={q.error} />; if (!brands.some((b) => b.slug === brand) || (!m && !list.length)) return <Missing what={tr('Cette référence')} />;
  const facts = m ? [[tr('Diamètre'), m.mm && `${mm(m.mm)} mm`], [tr('Calibre'), m.cal], [tr('Production'), made(m.years)]].filter(([, v]) => v) : [], mine = who.some((x) => x.id === me?.id), pic = pictureOf(brand, sort.model, sort.ref);
  return <div className="wrap page model"><header data-pic={!!pic}><div><p><A href={`/salons/${brand}`}>{brandName(brand)}</A></p><h1>{sort.model}</h1>{sort.ref && <p className="ref">{sort.ref}</p>}
      {!!facts.length && <dl className="facts">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
      <p className="row">{mine ? <span className="mut">{tr('Elle est dans votre collection.')}</span> : <button type="button" className="btn" onClick={() => gate(tr('Créez un compte pour ajouter cette montre à votre collection')) && form.open()}><Icon n="plus" />{tr('J’ai cette montre')}</button>}<Share path={`/modele/${brand}/${id}`}>{tr('Partager')}</Share></p></div>{pic && <Shot p={pic} note={tr('Photo d’illustration : ')} />}</header>
    <Plus n={0} /><Invite title={tr('Vous avez cette montre ?')} text={tr('Ajoutez-la à votre collection, montrez-la au poignet et retrouvez ceux qui la portent. C’est gratuit.')} />
    <h2>{who.length ? plural(who.length, 'membre la possède', 'membres la possèdent') : tr('Qui la possède ?')}</h2>
    {who.length ? <ul className="owners">{who.map((x) => <li key={x.id}><By who={x} size={46} /><Follow slim kind="follows" id={x.id} /></li>)}</ul> : <p className="mut">{tr('Personne ne l’a encore ajoutée. À vous d’ouvrir la liste.')}</p>}
    {!!list.length && <><h2>{tr('Leurs montres')}</h2><ul className="box">{list.map((w) => <li key={w.id}><A href={`/montre/${w.id}`}><Dial w={w} /><b><At who={w.who} /></b><span>{w.model}</span><small>{w.year}</small></A></li>)}</ul>
      <h2>{tr('Publications')}</h2><Feed even k={brand + id} empty={<p>{tr('Pas encore de publication avec cette montre.')}</p>} query={(before, n) => { let x = db.from('posts').select(POST).in('watch', list.slice(0, 100).map((w) => w.id)).order('created_at', { ascending: false }).limit(n); if (before) x = x.lt('created_at', before); return get<Post[]>(x); }} /></>}
    <Plus n={1} />{form.dialog}</div>;
}
/** Dans l'exploration : les références trouvées. */
export function Models({ q }: { q: string }) {
  const { brandName } = useApp(), hits = useHunt(q, 12); if (!hits.length) return null;
  return <section><h2>{tr('Montres')}</h2><ul className="cat">{hits.map((m) => <li key={m.brand + idOf(m)}><A href={`/modele/${m.brand}/${idOf(m)}`}><span className="w"><small>{brandName(m.brand)}</small><b>{m.name}</b></span><span className="ref">{m.ref}</span>{m.mm || m.cal || m.years ? <><span className="c">{m.mm && `${mm(m.mm)} mm`}</span><span className="c">{m.cal}</span><span className="c y">{made(m.years)}</span></> : <span className="c all-r">{hint(m)}</span>}</A></li>)}</ul></section>;
}
