import { Logo, hasLogo } from '../logo';
import { OnSale } from '../sale';
import { Plus } from './Guide';
import { Fragment, useEffect, useRef, useState, type FormEvent, type ReactNode, Suspense, lazy } from 'react';
import { offer } from '../lib/keep';
import { A, go, useApp, useData, useHead, useMark } from '../lib/app';
import { OFFICIAL, POST, THREAD, WHO, db, get, photoUrl, type Brand, type Post, type Reply, type Thread } from '../lib/db';
import { FAMOUS, fame } from '../lib/shelf';
import { Invite } from '../join';
import { ago, fr, heat, plural, shrink, slugify, tree, type Node } from '../lib/util';
import { Ink, calm } from '../motion';
import { Houses, showcaseOf } from '../shots';
import { under } from '../lib/photos';
import { aimed, land } from '../lib/nav';
import { At, BrandSelect, By, Count, Feed, Follow, Ghost, Heard, Icon, Missing, Mosaic, Remove, Report, Share, Vote, Wait, useSay } from '../ui';
import { tr } from '../lib/i18n';
/** Des rangées pleines : jamais une photo seule au milieu des sujets. */
const even = <T,>(l: T[]) => l.slice(0, l.length - (l.length % 3));

/** Un sujet dans la liste : votes à gauche, contenu à droite. */
export function Topic({ t, brand = true }: { t: Thread; brand?: boolean }) {
  const { brandName } = useApp();
  return <article className="topic" data-pic={!!t.photo}><div><p className="meta">{brand && <A className="in" href={`/salons?marque=${t.brand}`}>{brandName(t.brand)}</A>}<A href={`/m/${t.author.handle}`}><At who={t.author} /></A><span>{ago(t.created_at)}</span></p>
      <h2><A href={`/sujet/${t.id}`}><Heard t={t} part="title" /></A></h2>
      {t.body && <p className="body cut"><Heard t={t} part="body" /></p>}
      <div className="acts"><Vote kind="thread_votes" id={t.id} n={t.votes} /><A className="act" href={`/sujet/${t.id}`}><Icon n="chat" />{t.replies ? plural(t.replies, 'réponse') : tr('Répondre')}</A></div></div>
    {t.photo && <A className="pic" href={`/sujet/${t.id}`} tabIndex={-1}><img src={photoUrl(t.photo)} alt="" width={t.w!} height={t.h!} loading="lazy" /></A>}</article>;
}
/** Liste de sujets, d'une marque ou de toutes, avec tri et ouverture d'un sujet. */
function Topics({ slug, title }: { slug?: string; title?: ReactNode }) {
  const { gate, attempt, list } = useApp(), [sort, setSort] = useState<'hot' | 'new'>('hot'), dlg = useRef<HTMLDialogElement>(null), [busy, setBusy] = useState(false), [pic, setPic] = useState<{ blob: Blob; w: number; h: number; url: string } | null>(null), { me } = useApp();
  const t = useData(() => { let q = db.from('threads').select(THREAD).order('last_at', { ascending: false }).limit(150); if (slug) q = q.eq('brand', slug); return get<Thread[]>(q); }, [slug]);
  // Les photos des membres se glissent entre les sujets : six après trois sujets, et ainsi de suite.
  const shots = (useData(() => { let q = db.from('posts').select(POST).neq('author', OFFICIAL).order('created_at', { ascending: false }).limit(36); if (slug) q = q.eq('brand', slug); return get<Post[]>(q); }, [slug]).data ?? []).filter((p) => !list('blocks').includes(p.author.id));
  useEffect(() => () => { if (pic) URL.revokeObjectURL(pic.url); }, [pic]);
  const open = () => gate(tr('Créez un compte pour ouvrir un sujet')) && dlg.current?.showModal(), blocked = list('blocks');
  const pick = (f?: File) => f && attempt(async () => { const s = await shrink(f); setPic({ ...s, url: URL.createObjectURL(s.blob) }); });
  const send = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); if (busy) return; const f = new FormData(e.currentTarget), s = (k: string) => String(f.get(k) ?? '').trim(); setBusy(true);
    await attempt(async () => {
      const photo = pic && `${me!.id}/${crypto.randomUUID()}.jpg`;
      if (photo && (await db.storage.from('photos').upload(photo, pic.blob, { contentType: 'image/jpeg', cacheControl: '31536000' })).error) throw new Error(tr('La photo n’a pas pu être envoyée. Réessayez.'));
      try { const r = await get<{ id: string }>(db.from('threads').insert({ brand: s('brand'), title: s('title'), body: s('body'), ...(photo ? { photo, w: pic.w, h: pic.h } : {}) }).select('id').single()); dlg.current?.close(); go(`/sujet/${r.id}`); }
      catch (x) { if (photo) await db.storage.from('photos').remove([photo]); throw x; }
    }); setBusy(false);
  };
  const rows = (t.data ?? []).filter((x) => !blocked.includes(x.author.id)).sort((a, b) => (sort === 'hot' ? heat(b) - heat(a) : Date.parse(b.created_at) - Date.parse(a.created_at)));
  return <section className="topics">{title}
    <div className="head"><div className="tabs" role="group" aria-label={tr('Trier')}>{([['hot', tr('Populaires')], ['new', tr('Récents')]] as const).map(([k, l]) => <button key={k} type="button" aria-pressed={sort === k} onClick={() => setSort(k)}>{l}</button>)}<Ink /></div><button type="button" className="btn" onClick={open}><Icon n="plus" />{tr('Ouvrir un sujet')}</button></div>
    {!t.data ? (t.error ? <Wait error={t.error} /> : <Ghost kind="rows" />) : rows.length ? rows.map((x, i) => <Fragment key={x.id}><Topic t={x} brand={!slug} />{i % 3 === 2 && i < rows.length - 1 && !slug && <Mosaic list={even(shots.slice((i - 2) * 2, (i + 1) * 2))} />}</Fragment>) : <div className="empty"><h2>{tr('Personne n’a encore pris la parole')}</h2><p>{tr('Une question, un avis, une trouvaille : le premier sujet est pour vous.')}</p></div>}
    {t.data && !slug && <Mosaic list={rows.length > 3 ? even(shots.slice(Math.floor((rows.length - 1) / 3) * 6)) : shots} />}
    <dialog ref={dlg} className="compose" aria-labelledby="new-t"><form onSubmit={send}><h2 id="new-t">{tr('Nouveau sujet')}</h2>
      <label>{tr('Où en parler ?')}<BrandSelect value={slug} /><small>{tr('Votre marque n’est pas dans la liste ? Prenez « Autres marques ».')}</small></label>
      <label>{tr('Titre')}<input id="t-title" name="title" required minLength={5} maxLength={120} /></label><label>{tr('Message (facultatif)')}<textarea id="t-body" name="body" maxLength={5000} rows={5} /></label>
      {pic && <img src={pic.url} alt={tr('Aperçu de votre photo')} />}
      <div className="row"><button className="btn" disabled={busy}>{busy ? tr('Un instant…') : tr('Publier le sujet')}</button><label className="btn line">{pic ? tr('Changer la photo') : tr('Ajouter une photo')}<input className="hid" type="file" accept="image/*" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ''; }} /></label><button type="button" className="text" onClick={() => dlg.current?.close()}>{tr('Annuler')}</button></div></form></dialog>
  </section>;
}
export function Salons() {
  const asked = useMark();
  const { brands: every, gate, attempt } = useApp(), brands = every.filter((b) => b.salon), [q, setQ] = useState(''), [all, setAll] = useState(false), dlg = useRef<HTMLDialogElement>(null), [name, setName] = useState('');
  const mark = brands.some((b) => b.slug === asked) ? asked : '', named = brands.find((b) => b.slug === mark)?.name;
  const live = (b: Brand) => b.posts + b.threads * 2 + b.followers, s = q.trim().toLowerCase(), found = brands.filter((b) => b.name.toLowerCase().includes(s)).sort((a, b) => (s ? fame(a.slug) - fame(b.slug) : 0) || live(b) - live(a) || fame(a.slug) - fame(b.slug) || (all || s ? a.name.localeCompare(b.name, 'fr') : 0)), exists = brands.find((b) => slugify(b.name) === slugify(name));
  const TOP = [...FAMOUS.slice(0, 9), 'horlogerie', 'vintage', 'autres'], first = [...found.filter(live), ...TOP.flatMap((x) => found.filter((b) => b.slug === x && !live(b)))].slice(0, 12);
  const propose = () => { if (gate(tr('Créez un compte pour proposer un salon'))) { setName(found.length ? '' : q.trim()); dlg.current?.showModal(); } };
  const send = async (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); if (exists) return; const f = e.currentTarget, why = String(new FormData(f).get('why')).trim(); if (await attempt(() => get(db.from('salon_requests').insert({ name: name.trim(), why })), tr('Proposition envoyée. Vous serez prévenu si le salon ouvre.'))) { f.reset(); dlg.current?.close(); } };
  useHead(tr('Discussions sur les montres, marque par marque | 10-10'), tr('Questions, avis et débats entre passionnés de montres, rangés par marque : Rolex, Citizen, Seiko, Omega, Casio, Tissot et des centaines d’autres.'));
  return <div className="wrap page forum">
    <Topics key={mark} slug={mark || undefined} title={<><h1>{named ? tr('Discussions {0}', named) : tr('Discussions')}</h1>{named ? <p className="lede"><A className="text" href="/salons">{tr('Voir toutes les discussions')}</A></p> : <p className="lede">{tr('Une question, un avis avant d’acheter, une trouvaille : posez-la, un passionné répond.')}</p>}<Houses mark={mark} /></>} />
    <aside data-open={all || !!s}><input id="b-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr('Trouver une marque')} aria-label={tr('Trouver une marque')} />
      <ul className="dir">{(all || s ? found : first).map((b) => <li key={b.slug}><A href={`/salons?marque=${b.slug}`} aria-current={b.slug === mark || undefined}>{b.name}<small>{[b.threads && plural(b.threads, 'sujet'), b.followers && plural(b.followers, 'abonné')].filter(Boolean).join(', ')}</small></A></li>)}</ul>
      {!s && <button type="button" className="text" onClick={() => setAll(!all)}>{all ? tr('Réduire la liste') : tr('Voir toutes les marques')}</button>}
      {!found.length && <p className="mut">{tr('Pas encore de salon « {0} ».', q.trim())}</p>}
      <div className="propose"><p className="mut">{tr('Une marque manque ? Proposez-la.')}</p><button type="button" className="btn line" onClick={propose}>{tr('Proposer un salon')}</button></div></aside>
    <dialog ref={dlg} aria-labelledby="prop-t"><form onSubmit={send}><h2 id="prop-t">{tr('Proposer un salon')}</h2>
      <label>{tr('Nom du salon')}<input name="name" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={40} pattern=".*[A-Za-zÀ-ÿ0-9].*" /></label>
      {exists && <p>{tr('Ce salon existe déjà :')}{' '}<A className="text" href={`/salons/${exists.slug}`}>{exists.name}</A></p>}
      <label>{tr('Pourquoi l’ouvrir ? (facultatif)')}<textarea name="why" rows={3} maxLength={300} /></label>
      <div className="row"><button className="btn" disabled={!!exists}>{tr('Envoyer')}</button><button type="button" className="text" onClick={() => dlg.current?.close()}>{tr('Annuler')}</button></div></form></dialog>
  </div>;
}
export function Salon({ slug }: { slug: string }) {
  const { me, brands } = useApp(), [d, setD] = useState(0), b = brands.find((x) => x.slug === slug), pic = showcaseOf(slug);
  useHead(b && tr('{0} : histoire, modèles et photos | 10-10', b.name), b && tr('{0} sur 10-10 : son histoire, ses modèles et les photos des membres.', b.name));
  if (!brands.length) return <Wait />; if (!b) return <Missing what={tr('Ce salon')} />;
  return <>
    <header className="wrap house" data-pic={!!pic} data-bare={!pic}>{pic && <><img src={pic.wide} alt={pic.label} width={1200} height={800} />{under(pic) && <A className="sig" href="/credits">{under(pic)}</A>}</>}<A className="back" href="/explorer"><Icon n="left" />{tr('Explorer')}</A><div className="between"><h1>{hasLogo(slug) ? <><span className="crest"><Logo brand={slug} /></span><span className={['luch', 'slava'].includes(slug) ? undefined : 'unseen'}>{b.name}</span></> : b.name}</h1><Follow kind="brand_follows" id={slug} onChange={(n) => setD((x) => x + n)} /></div><p><Count n={b.posts} one="photo" /><Count n={b.followers + d} one="abonné" /><A href={`/salons?marque=${slug}`}>{b.threads > 0 ? plural(b.threads, 'discussion') : tr('Ouvrir une discussion')}</A></p></header>
    <div className="wrap told"><Plus key={slug} n={0} /><Invite title={tr('Vous portez une {0} ?', b.name)} text={tr('Montrez-la, ajoutez-la à votre collection et échangez avec ceux qui ont la même. C’est gratuit.')} /></div>
    <OnSale brand={slug} title={tr('{0} à vendre', b.name)} />
    <div className="wrap end-page"><h2 className="shown">{tr('Les photos des membres')}</h2><Feed even signed k={slug} empty={<><h2>{tr('Pas encore de photo {0}', b.name)}</h2><p>{tr('La vôtre peut être la première.')}</p>{me && <A className="btn" href="/publier">{tr('Publier')}</A>}</>} query={(before, n) => { let q = db.from('posts').select(POST).neq('author', OFFICIAL).eq('brand', slug).order('created_at', { ascending: false }).limit(n); if (before) q = q.lt('created_at', before); return get<Post[]>(q); }} /><Plus key={slug} n={1} /></div>
  </>;
}
const VoteAs = lazy(() => import('../as').then((m) => ({ default: m.VoteAs })));
const Voice = lazy(() => import('../as').then((m) => ({ default: m.Voice })));
function Write({ thread, parent, done, focus }: { thread: string; parent?: string; done: (id: string) => Promise<unknown>; focus?: boolean }) {
  const { me, gate, attempt, toast } = useApp(), [body, setBody] = useState(''), [as, setAs] = useState(''), [at, setAt] = useState(''), [busy, setBusy] = useState(false);
  const send = async (e: FormEvent) => { e.preventDefault(); if (busy || !gate(tr('Créez un compte pour répondre')) || !body.trim()) return; setBusy(true); let id = ''; const plan = as && at; if (await attempt(async () => { if (plan) { await (await import('../as')).later({ who: as, thread, parent, say: body, at }); return; } id = as ? await get<string>(db.rpc('reply_as', { who: as, what: thread, say: body.trim(), parent: parent ?? null })) : (await get<{ id: string }>(db.from('replies').insert({ thread, body: body.trim(), ...(parent ? { parent } : {}) }).select('id').single())).id; })) { setBody(''); if (plan) { setAt(''); toast('Réponse prévue. Elle est dans « Mes comptes ».'); } else { if (!as) offer('mot'); await done(id); } } setBusy(false); };
  return <form className="write" onSubmit={send}>{me?.team && <Suspense fallback={null}><Voice value={as} pick={setAs} at={at} setAt={setAt} /></Suspense>}<textarea id={parent ? undefined : 'r-body'} autoFocus={focus} aria-label={tr('Votre réponse')} rows={parent ? 2 : 3} maxLength={5000} value={body} placeholder={tr('Votre réponse')} onChange={(e) => setBody(e.target.value)} onFocus={(e) => { if (!me) { e.target.blur(); gate(tr('Créez un compte pour répondre')); } }} /><button className="btn" disabled={busy}>{as && at ? 'Prévoir' : tr('Répondre')}</button></form>;
}
function Branch({ n, thread, load, born, deep = 0 }: { n: Node<Reply>; thread: string; load: (id?: string) => Promise<unknown>; born: string; deep?: number }) {
  const { me, gate, list } = useApp(), [open, setOpen] = useState(false), hidden = list('blocks').includes(n.author.id), row = useRef<HTMLLIElement>(null);
  useEffect(() => { if (n.id !== born) return; if (n.id === aimed()) land(n.id); else row.current?.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' }); }, [born, n.id]); // la réponse qu'on vient d'écrire
  const said = useSay('replies', n.id, { body: n.body }, n.author?.id);
  return <li ref={row} className="branch" data-note={n.id} data-born={n.id === born}><By who={n.author} size={30}>{ago(n.created_at)}</By>{hidden ? <p className="mut">{tr('Réponse d’un membre masqué.')}</p> : <p className="body">{fr(said.text.body)}</p>}
    <div className="tools"><Vote kind="reply_votes" id={n.id} n={n.votes} /><button type="button" className="text" onClick={() => gate(tr('Créez un compte pour répondre')) && setOpen(!open)}>{tr('Répondre')}</button>{!hidden && said.button}{me?.id === n.author.id || me?.team ? <Remove run={async () => { await get(db.from('replies').delete().eq('id', n.id)); await load(); }} /> : <Report kind="replies" id={n.id} />}</div>
    {open && <Write focus thread={thread} parent={n.id} done={async (id) => { setOpen(false); await load(id); }} />}
    {!!n.kids.length && <ul data-flat={deep > 3}>{n.kids.map((k) => <Branch key={k.id} n={k} thread={thread} load={load} born={born} deep={deep + 1} />)}</ul>}</li>;
}
export function ThreadPage({ id }: { id: string }) {
  const { brandName } = useApp(), born = useRef(aimed());
  const q = useData(() => Promise.all([get<Thread | null>(db.from('threads').select(THREAD).eq('id', id).maybeSingle()), get<Reply[]>(db.from('replies').select(`id,parent,body,votes,created_at,author:profiles!author(${WHO})`).eq('thread', id).order('votes', { ascending: false }).order('created_at').limit(500))]), [id]);
  const topic = q.data?.[0]; useHead(topic ? `${topic.title} | ${brandName(topic.brand)} | 10-10` : undefined, topic?.body.slice(0, 155) || undefined);
  if (!q.data) return <Wait error={q.error} />;
  const load = (x = '') => { born.current = x; return q.load(); };
  const [t, notes] = q.data; if (!t) return <Missing what={tr('Ce sujet')} />;
  return <Talk key={t.id} t={t} notes={notes} load={load} born={born.current} />;
}
function Talk({ t, notes, load, born }: { t: Thread; notes: Reply[]; load: (id?: string) => Promise<unknown>; born: string }) {
  const { me, brandName } = useApp(), id = t.id, said = useSay('threads', id, { title: t.title, body: t.body }, t.author?.id);
  return <div className="wrap page thread">
    <A className="back" href={`/salons/${t.brand}`}><Icon n="left" />{brandName(t.brand)}</A>
    <article className="topic solo"><div>
      <By who={t.author}>{ago(t.created_at)}</By><h1>{fr(said.text.title)}</h1>{t.photo && <img className="shot" src={photoUrl(t.photo)} alt={tr('Photo de @{0}', t.author.handle)} width={t.w!} height={t.h!} />}{t.body && <p className="body big">{fr(said.text.body)}</p>}
      <div className="tools"><Vote kind="thread_votes" id={t.id} n={t.votes} /><Share path={`/sujet/${id}`}>{tr('Partager')}</Share>{said.button}{me?.id === t.author.id || me?.team ? <Remove what={tr('Supprimer le sujet')} run={async () => { await get(db.from('threads').delete().eq('id', id)); if (t.photo) await db.storage.from('photos').remove([t.photo]); go(`/salons?marque=${t.brand}`); }} /> : <Report kind="threads" id={id} />}</div></div></article>
    {me?.team && <Suspense fallback={null}><VoteAs items={[{ id, by: 'Le sujet', text: t.title }, ...notes.map((n) => ({ id: n.id, by: `@${n.author.handle}`, text: n.body.slice(0, 90) }))]} load={() => load()} /></Suspense>}
    <Write thread={id} done={load} />
    <h2>{notes.length ? plural(notes.length, 'réponse') : tr('Soyez la première réponse')}</h2>
    <ul className="notes">{tree(notes).map((n) => <Branch key={n.id} n={n} thread={id} load={load} born={born} />)}</ul>
  </div>;
}
