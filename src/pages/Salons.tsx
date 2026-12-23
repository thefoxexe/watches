import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { A, go, useApp, useData, useHead } from '../lib/app';
import { POST, THREAD, WHO, db, get, photoUrl, type Brand, type Post, type Reply, type Thread } from '../lib/db';
import { ago, fr, heat, plural, shrink, slugify, tree, type Node } from '../lib/util';
import { nav } from '../lib/nav';
import { Ink, calm } from '../motion';
import { Houses, coverOf } from '../shots';
import { BrandSelect, By, Count, Feed, Follow, Icon, Missing, Remove, Report, Share, Vote, Wait } from '../ui';

/** Un sujet dans la liste : votes à gauche, contenu à droite. */
export function Topic({ t, brand = true }: { t: Thread; brand?: boolean }) {
  const { brandName } = useApp();
  return <article className="topic"><Vote kind="thread_votes" id={t.id} n={t.votes} />
    <div><p className="meta">{brand && <A className="in" href={`/salons/${t.brand}`}>{brandName(t.brand)}</A>}<A href={`/m/${t.author.handle}`}>@{t.author.handle}</A><span>{ago(t.created_at)}</span></p>
      <h2><A href={`/sujet/${t.id}`}>{fr(t.title)}</A></h2>
      {t.photo ? <A className="pic" href={`/sujet/${t.id}`} tabIndex={-1}><img src={photoUrl(t.photo)} alt="" width={t.w!} height={t.h!} loading="lazy" /></A> : t.body && <p className="body cut">{t.body}</p>}
      <p className="acts"><A className="act" href={`/sujet/${t.id}`}><Icon n="chat" />{t.replies ? plural(t.replies, 'réponse') : 'Répondre'}</A><Share path={`/sujet/${t.id}`}>Partager</Share></p></div></article>;
}
/** Liste de sujets, d'une marque ou de toutes, avec tri et ouverture d'un sujet. */
function Topics({ slug, title }: { slug?: string; title?: ReactNode }) {
  const { gate, attempt, list } = useApp(), [sort, setSort] = useState<'hot' | 'new'>('hot'), dlg = useRef<HTMLDialogElement>(null), [busy, setBusy] = useState(false), [pic, setPic] = useState<{ blob: Blob; w: number; h: number; url: string } | null>(null), { me } = useApp();
  const t = useData(() => { let q = db.from('threads').select(THREAD).order('last_at', { ascending: false }).limit(150); if (slug) q = q.eq('brand', slug); return get<Thread[]>(q); }, [slug]);
  useEffect(() => () => { if (pic) URL.revokeObjectURL(pic.url); }, [pic]);
  const open = () => gate('Créez un compte pour ouvrir un sujet') && dlg.current?.showModal(), blocked = list('blocks');
  const pick = (f?: File) => f && attempt(async () => { const s = await shrink(f); setPic({ ...s, url: URL.createObjectURL(s.blob) }); });
  const send = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); if (busy) return; const f = new FormData(e.currentTarget), s = (k: string) => String(f.get(k) ?? '').trim(); setBusy(true);
    await attempt(async () => {
      const photo = pic && `${me!.id}/${crypto.randomUUID()}.jpg`;
      if (photo && (await db.storage.from('photos').upload(photo, pic.blob, { contentType: 'image/jpeg', cacheControl: '31536000' })).error) throw new Error('La photo n’a pas pu être envoyée. Réessayez.');
      try { const r = await get<{ id: string }>(db.from('threads').insert({ brand: s('brand'), title: s('title'), body: s('body'), ...(photo ? { photo, w: pic.w, h: pic.h } : {}) }).select('id').single()); dlg.current?.close(); go(`/sujet/${r.id}`); }
      catch (x) { if (photo) await db.storage.from('photos').remove([photo]); throw x; }
    }); setBusy(false);
  };
  const rows = (t.data ?? []).filter((x) => !blocked.includes(x.author.id)).sort((a, b) => (sort === 'hot' ? heat(b) - heat(a) : Date.parse(b.created_at) - Date.parse(a.created_at)));
  return <section className="topics">{title}
    <div className="head"><div className="tabs" role="group" aria-label="Trier">{([['hot', 'Populaires'], ['new', 'Récents']] as const).map(([k, l]) => <button key={k} type="button" aria-pressed={sort === k} onClick={() => setSort(k)}>{l}</button>)}<Ink /></div><button type="button" className="btn" onClick={open}><Icon n="plus" />Ouvrir un sujet</button></div>
    {!t.data ? <Wait error={t.error} /> : rows.length ? rows.map((x) => <Topic key={x.id} t={x} brand={!slug} />) : <div className="empty"><h2>Personne n’a encore pris la parole</h2><p>Une question, un avis, une trouvaille : le premier sujet est pour vous.</p></div>}
    <dialog ref={dlg} className="compose" aria-labelledby="new-t"><form onSubmit={send}><h2 id="new-t">Nouveau sujet</h2>
      <label>Où en parler ?<BrandSelect salons value={slug} /><small>Votre marque n’est pas dans la liste ? Prenez « Autres marques ».</small></label>
      <label>Titre<input id="t-title" name="title" required minLength={5} maxLength={120} /></label><label>Message (facultatif)<textarea id="t-body" name="body" maxLength={5000} rows={5} /></label>
      {pic && <img src={pic.url} alt="Aperçu de votre photo" />}
      <div className="row"><button className="btn" disabled={busy}>{busy ? 'Un instant…' : 'Publier le sujet'}</button><label className="btn line">{pic ? 'Changer la photo' : 'Ajouter une photo'}<input className="hid" type="file" accept="image/*" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ''; }} /></label><button type="button" className="text" onClick={() => dlg.current?.close()}>Annuler</button></div></form></dialog>
  </section>;
}
export function Salons() {
  const { brands: every, gate, attempt } = useApp(), brands = every.filter((b) => b.salon), [q, setQ] = useState(''), [all, setAll] = useState(false), dlg = useRef<HTMLDialogElement>(null), [name, setName] = useState('');
  const live = (b: Brand) => b.posts + b.threads * 2 + b.followers, s = q.trim().toLowerCase(), found = brands.filter((b) => b.name.toLowerCase().includes(s)).sort((a, b) => live(b) - live(a) || (all || s ? a.name.localeCompare(b.name, 'fr') : 0)), exists = brands.find((b) => slugify(b.name) === slugify(name));
  const TOP = ['rolex', 'omega', 'seiko', 'patek-philippe', 'audemars-piguet', 'cartier', 'tudor', 'casio', 'horlogerie', 'vintage', 'autres'], first = [...found.filter(live), ...TOP.flatMap((x) => found.filter((b) => b.slug === x && !live(b)))].slice(0, 12);
  const propose = () => { if (gate('Créez un compte pour proposer un salon')) { setName(found.length ? '' : q.trim()); dlg.current?.showModal(); } };
  const send = async (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); if (exists) return; const f = e.currentTarget, why = String(new FormData(f).get('why')).trim(); if (await attempt(() => get(db.from('salon_requests').insert({ name: name.trim(), why })), 'Proposition envoyée. Vous serez prévenu si le salon ouvre.')) { f.reset(); dlg.current?.close(); } };
  useHead('Discussions sur les montres, marque par marque | 10-10', 'Questions, avis et débats entre passionnés de montres, rangés par marque : Rolex, Citizen, Seiko, Omega, Casio, Tissot et des centaines d’autres.');
  return <div className="wrap page forum">
    <Topics title={<><h1>Discussions</h1><Houses /></>} />
    <aside data-open={all || !!s}><input id="b-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Trouver une marque" aria-label="Trouver une marque" />
      <ul className="dir">{(all || s ? found : first).map((b) => <li key={b.slug}><A href={`/salons/${b.slug}`}>{b.name}<small>{b.threads ? plural(b.threads, 'sujet') : ''}</small></A></li>)}</ul>
      {!s && <button type="button" className="text" onClick={() => setAll(!all)}>{all ? 'Réduire la liste' : `Voir les ${brands.length} salons`}</button>}
      {!found.length && <p className="mut">Pas encore de salon « {q.trim()} ».</p>}
      <div className="propose"><p className="mut">Une marque manque ? Proposez-la.</p><button type="button" className="btn line" onClick={propose}>Proposer un salon</button></div></aside>
    <dialog ref={dlg} aria-labelledby="prop-t"><form onSubmit={send}><h2 id="prop-t">Proposer un salon</h2>
      <label>Nom du salon<input name="name" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={40} pattern=".*[A-Za-zÀ-ÿ0-9].*" /></label>
      {exists && <p>Ce salon existe déjà : <A className="text" href={`/salons/${exists.slug}`}>{exists.name}</A></p>}
      <label>Pourquoi l’ouvrir ? (facultatif)<textarea name="why" rows={3} maxLength={300} /></label>
      <div className="row"><button className="btn" disabled={!!exists}>Envoyer</button><button type="button" className="text" onClick={() => dlg.current?.close()}>Annuler</button></div></form></dialog>
  </div>;
}
export function Salon({ slug }: { slug: string }) {
  const { brands } = useApp(), [d, setD] = useState(0), [tab, setTab] = useState<'sujets' | 'photos'>('sujets'), b = brands.find((x) => x.slug === slug), show = b?.salon ? tab : 'photos', pic = coverOf(slug);
  useHead(b && `${b.name} : modèles, photos et avis de passionnés | 10-10`, b && `${b.name} sur 10-10 : photos de membres, discussions et références.`);
  if (!brands.length) return <Wait />; if (!b) return <Missing what="Ce salon" />;
  return <>
    <header className="wrap house" data-pic={!!pic}>{pic && <img src={pic.wide} alt={pic.label} width={1200} height={800} />}<A className="back" href="/salons"><Icon n="left" />Discussions</A><div className="between"><h1>{b.name}</h1><Follow kind="brand_follows" id={slug} onChange={(n) => setD((x) => x + n)} /></div><p><Count n={b.threads} one="sujet" /><Count n={b.posts} one="photo" /><Count n={b.followers + d} one="abonné" /></p></header>
    {b.salon && <div className="filter" role="group" aria-label="Contenu du salon">{([['sujets', 'Discussions'], ['photos', 'Photos']] as const).map(([k, l]) => <button key={k} type="button" aria-pressed={tab === k} onClick={() => { nav.back = false; setTab(k); }}>{l}</button>)}<Ink /></div>}
    <div className="wrap end-page">{show === 'sujets' ? <Topics slug={slug} /> : <Feed even k={slug} empty={<><h2>Pas encore de photo {b.name}</h2><p>La vôtre peut être la première.</p><A className="btn" href="/publier">Publier</A></>} query={(before, n) => { let q = db.from('posts').select(POST).eq('brand', slug).order('created_at', { ascending: false }).limit(n); if (before) q = q.lt('created_at', before); return get<Post[]>(q); }} />}</div>
  </>;
}
function Write({ thread, parent, done, focus }: { thread: string; parent?: string; done: (id: string) => Promise<unknown>; focus?: boolean }) {
  const { me, gate, attempt } = useApp(), [body, setBody] = useState(''), [busy, setBusy] = useState(false);
  const send = async (e: FormEvent) => { e.preventDefault(); if (busy || !gate('Créez un compte pour répondre') || !body.trim()) return; setBusy(true); let id = ''; if (await attempt(async () => { id = (await get<{ id: string }>(db.from('replies').insert({ thread, body: body.trim(), ...(parent ? { parent } : {}) }).select('id').single())).id; })) { setBody(''); await done(id); } setBusy(false); };
  return <form className="write" onSubmit={send}><textarea id={parent ? undefined : 'r-body'} autoFocus={focus} aria-label="Votre réponse" rows={parent ? 2 : 3} maxLength={5000} value={body} placeholder="Votre réponse" onChange={(e) => setBody(e.target.value)} onFocus={(e) => { if (!me) { e.target.blur(); gate('Créez un compte pour répondre'); } }} /><button className="btn" disabled={busy}>Répondre</button></form>;
}
function Branch({ n, thread, load, born, deep = 0 }: { n: Node<Reply>; thread: string; load: (id?: string) => Promise<unknown>; born: string; deep?: number }) {
  const { me, gate, list } = useApp(), [open, setOpen] = useState(false), hidden = list('blocks').includes(n.author.id), row = useRef<HTMLLIElement>(null);
  useEffect(() => { if (n.id === born) row.current?.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' }); }, [born, n.id]); // la réponse qu'on vient d'écrire
  return <li ref={row} className="branch" data-born={n.id === born}><By who={n.author} size={30}>{ago(n.created_at)}</By>{hidden ? <p className="mut">Réponse d’un membre masqué.</p> : <p className="body">{n.body}</p>}
    <div className="tools"><Vote kind="reply_votes" id={n.id} n={n.votes} /><button type="button" className="text" onClick={() => gate('Créez un compte pour répondre') && setOpen(!open)}>Répondre</button>{me?.id === n.author.id || me?.team ? <Remove run={async () => { await get(db.from('replies').delete().eq('id', n.id)); await load(); }} /> : <Report kind="replies" id={n.id} />}</div>
    {open && <Write focus thread={thread} parent={n.id} done={async (id) => { setOpen(false); await load(id); }} />}
    {!!n.kids.length && <ul data-flat={deep > 3}>{n.kids.map((k) => <Branch key={k.id} n={k} thread={thread} load={load} born={born} deep={deep + 1} />)}</ul>}</li>;
}
export function ThreadPage({ id }: { id: string }) {
  const { me, brandName } = useApp(), born = useRef('');
  const q = useData(() => Promise.all([get<Thread | null>(db.from('threads').select(THREAD).eq('id', id).maybeSingle()), get<Reply[]>(db.from('replies').select(`id,parent,body,votes,created_at,author:profiles!author(${WHO})`).eq('thread', id).order('votes', { ascending: false }).order('created_at').limit(500))]), [id]);
  const topic = q.data?.[0]; useHead(topic ? `${topic.title} | ${brandName(topic.brand)} | 10-10` : undefined, topic?.body.slice(0, 155) || undefined);
  if (!q.data) return <Wait error={q.error} />;
  const load = (x = '') => { born.current = x; return q.load(); };
  const [t, notes] = q.data; if (!t) return <Missing what="Ce sujet" />;
  return <div className="wrap page thread">
    <A className="back" href={`/salons/${t.brand}`}><Icon n="left" />{brandName(t.brand)}</A>
    <article className="topic solo"><Vote kind="thread_votes" id={t.id} n={t.votes} /><div>
      <By who={t.author}>{ago(t.created_at)}</By><h1>{fr(t.title)}</h1>{t.photo && <img className="shot" src={photoUrl(t.photo)} alt={`Photo de @${t.author.handle}`} width={t.w!} height={t.h!} />}{t.body && <p className="body big">{t.body}</p>}
      <p className="tools"><Share path={`/sujet/${id}`}>Partager</Share>{me?.id === t.author.id || me?.team ? <Remove what="Supprimer le sujet" run={async () => { await get(db.from('threads').delete().eq('id', id)); if (t.photo) await db.storage.from('photos').remove([t.photo]); go(`/salons/${t.brand}`); }} /> : <Report kind="threads" id={id} />}</p></div></article>
    <Write thread={id} done={load} />
    <h2>{notes.length ? plural(notes.length, 'réponse') : 'Soyez la première réponse'}</h2>
    <ul className="notes">{tree(notes).map((n) => <Branch key={n.id} n={n} thread={id} load={load} born={born.current} />)}</ul>
  </div>;
}
