import { useRef, useState, type FormEvent } from 'react';
import { A, go, useApp, useData } from '../lib/app';
import { POST, WHO, db, get, photoUrl, type Brand, type Note, type Post, type Thread } from '../lib/db';
import { ago, plural, slugify } from '../lib/util';
import { By, Count, Feed, Follow, Icon, Missing, Remove, Report, Wait } from '../ui';
import { THREAD } from './Feed';

export function Salons() {
  const { brands, brandName, gate, attempt } = useApp(), [q, setQ] = useState(''), [over, setOver] = useState(''), dlg = useRef<HTMLDialogElement>(null), [name, setName] = useState('');
  const covers = useData(async () => { const r = await get<Post[]>(db.from('posts').select(POST).order('created_at', { ascending: false }).limit(120)); const m: Record<string, string> = {}; for (const p of r) m[p.brand] ??= p.photo; return m; }, []).data ?? {};
  const live = (b: Brand) => b.posts + b.threads, found = brands.filter((b) => b.name.toLowerCase().includes(q.trim().toLowerCase())).sort((a, b) => live(b) - live(a) || a.name.localeCompare(b.name, 'fr')), shown = covers[over] ? over : (found.find((b) => covers[b.slug])?.slug ?? Object.keys(covers)[0]);
  const exists = brands.find((b) => slugify(b.name) === slugify(name)), propose = () => { if (gate('Créez un compte pour proposer un salon')) { setName(found.length ? '' : q.trim()); dlg.current?.showModal(); } };
  const send = async (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); if (exists) return; const why = String(new FormData(e.currentTarget).get('why')).trim(), f = e.currentTarget; if (await attempt(() => get(db.from('salon_requests').insert({ name: name.trim(), why })), 'Proposition envoyée. Vous serez prévenu si le salon ouvre.')) { f.reset(); dlg.current?.close(); } };
  return <div className="wrap page houses">
    <div><div className="head"><h1>Salons</h1><input id="b-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Trouver une marque" aria-label="Trouver une marque" /></div>
      <ul className="dir">{found.map((b) => <li key={b.slug}><A href={`/salons/${b.slug}`} data-live={live(b) > 0} onPointerEnter={() => setOver(b.slug)} onFocus={() => setOver(b.slug)}>{b.name}<small>{[b.posts && plural(b.posts, 'photo'), b.threads && plural(b.threads, 'sujet')].filter(Boolean).join(', ')}</small></A></li>)}</ul>
      <div className="propose"><h2>{found.length || !q ? 'Il manque un salon ?' : `Pas encore de salon « ${q.trim()} »`}</h2><p className="mut">Une marque, un style, un sujet : proposez-le, l’équipe valide chaque demande.</p><button type="button" className="btn line" onClick={propose}>Proposer un salon</button></div></div>
    <dialog ref={dlg} aria-labelledby="prop-t"><form onSubmit={send}><h2 id="prop-t">Proposer un salon</h2>
      <label>Nom du salon<input name="name" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={40} pattern=".*[A-Za-zÀ-ÿ0-9].*" /></label>
      {exists && <p>Ce salon existe déjà : <A className="text" href={`/salons/${exists.slug}`}>{exists.name}</A></p>}
      <label>Pourquoi l’ouvrir ? (facultatif)<textarea name="why" rows={3} maxLength={300} /></label>
      <div className="row"><button className="btn" disabled={!!exists}>Envoyer</button><button type="button" className="text" onClick={() => dlg.current?.close()}>Annuler</button></div></form></dialog>
    <figure aria-hidden="true">{Object.entries(covers).map(([s, p]) => <img key={s} src={photoUrl(p)} alt="" data-on={s === shown} />)}{shown && <figcaption>{brandName(shown)}</figcaption>}</figure>
  </div>;
}
export function Salon({ slug }: { slug: string }) {
  const { brands, gate, attempt } = useApp(), dlg = useRef<HTMLDialogElement>(null), [d, setD] = useState(0), [busy, setBusy] = useState(false), b = brands.find((x) => x.slug === slug);
  const t = useData(() => get<Thread[]>(db.from('threads').select(THREAD).eq('brand', slug).order('last_at', { ascending: false }).limit(100)), [slug]);
  const cover = useData(() => get<Post | null>(db.from('posts').select(POST).eq('brand', slug).order('likes', { ascending: false }).order('created_at', { ascending: false }).limit(1).maybeSingle()), [slug]).data;
  if (!brands.length) return <Wait />; if (!b) return <Missing what="Ce salon" />;
  const send = async (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); if (busy) return; const f = new FormData(e.currentTarget); setBusy(true); await attempt(async () => { const r = await get<{ id: string }>(db.from('threads').insert({ brand: slug, title: String(f.get('title')).trim(), body: String(f.get('body')).trim() }).select('id').single()); dlg.current?.close(); go(`/sujet/${r.id}`); }); setBusy(false); };
  return <>
    <header className="banner">{cover && <img src={photoUrl(cover.photo)} alt="" />}<div className="wrap"><h1>{b.name}</h1><p><Count n={b.posts} one="photo" /><Count n={b.threads} one="sujet" /><Count n={b.followers + d} one="abonné" /></p><Follow kind="brand_follows" id={slug} onChange={(n) => setD((x) => x + n)} /></div></header>
    <div className="wrap salon">
      <section><div className="head"><h2>Discussions</h2><button type="button" className="btn" onClick={() => gate('Créez un compte pour ouvrir un sujet') && dlg.current?.showModal()}>Ouvrir un sujet</button></div>
        {t.error && <p>{t.error}</p>}
        <ul className="threads">{t.data?.map((x) => <li key={x.id}><A href={`/sujet/${x.id}`}><b>{x.title}</b><small>{x.author.name}, {ago(x.last_at)}</small>{x.replies > 0 && <span className="n"><Icon n="chat" />{x.replies}</span>}</A></li>)}</ul>
        {t.data?.length === 0 && <div className="empty"><h3>Personne n’a encore pris la parole</h3><p>Une question, un avis, une trouvaille : à vous l’honneur.</p></div>}
      </section>
      <section><h2>Photos</h2><Feed k={slug} empty={<><h3>Pas encore de photo {b.name}</h3><p>La vôtre peut être la première.</p><A className="btn" href="/publier">Publier</A></>} query={(before, n) => { let q = db.from('posts').select(POST).eq('brand', slug).order('created_at', { ascending: false }).limit(n); if (before) q = q.lt('created_at', before); return get<Post[]>(q); }} /></section>
    </div>
    <dialog ref={dlg} aria-label="Ouvrir un sujet"><form onSubmit={send}><h2>Nouveau sujet, salon {b.name}</h2><label>Titre<input id="t-title" name="title" required minLength={5} maxLength={120} /></label><label>Message<textarea id="t-body" name="body" required maxLength={5000} rows={7} /></label><button className="btn" disabled={busy}>Publier le sujet</button><button type="button" className="text" onClick={() => dlg.current?.close()}>Annuler</button></form></dialog>
  </>;
}
export function ThreadPage({ id }: { id: string }) {
  const { me, brandName, gate, attempt, has, toggle, list } = useApp(), [body, setBody] = useState(''), [busy, setBusy] = useState(false), [d, setD] = useState<Record<string, number>>({});
  const q = useData(() => Promise.all([get<Thread | null>(db.from('threads').select(THREAD).eq('id', id).maybeSingle()), get<(Note & { useful: number })[]>(db.from('replies').select(`id,body,useful,created_at,author:profiles!author(${WHO})`).eq('thread', id).order('created_at').limit(500))]), [id]);
  if (!q.data) return <Wait error={q.error} />;
  const [t, notes] = q.data, team = me?.role === 'equipe', blocked = list('blocks'); if (!t) return <Missing what="Ce sujet" />;
  const send = async (e: FormEvent) => { e.preventDefault(); if (busy || !gate('Créez un compte pour répondre') || !body.trim()) return; setBusy(true); if (await attempt(() => get(db.from('replies').insert({ thread: id, body: body.trim() })))) { setBody(''); await q.load(); setD({}); } setBusy(false); };
  return <article className="wrap page thread">
    <A className="back" href={`/salons/${t.brand}`}><Icon n="left" />Salon {brandName(t.brand)}</A>
    <h1>{t.title}</h1><By who={t.author}>{ago(t.created_at)}</By><p className="body big">{t.body}</p>
    <p className="tools">{me?.id === t.author.id || team ? <Remove what="Supprimer le sujet" run={async () => { await get(db.from('threads').delete().eq('id', id)); go(`/salons/${t.brand}`); }} /> : <Report kind="threads" id={id} />}</p>
    <h2>{notes.length ? plural(notes.length, 'réponse') : 'Soyez la première réponse'}</h2>
    <ul className="notes">{notes.filter((n) => !blocked.includes(n.author.id)).map((n) => <li key={n.id}><By who={n.author}>{ago(n.created_at)}</By><p className="body">{n.body}</p><p className="tools"><button type="button" className="text" aria-pressed={has('useful', n.id)} onClick={async () => { if (gate('Créez un compte pour remercier ce membre')) { const x = await toggle('useful', n.id); setD((o) => ({ ...o, [n.id]: (o[n.id] ?? 0) + x })); } }}>Utile{n.useful + (d[n.id] ?? 0) > 0 && ` (${n.useful + (d[n.id] ?? 0)})`}</button>{me?.id === n.author.id || team ? <Remove run={async () => { await get(db.from('replies').delete().eq('id', n.id)); await q.load(); }} /> : <Report kind="replies" id={n.id} />}</p></li>)}</ul>
    <form className="write" onSubmit={send}><textarea id="r-body" aria-label="Votre réponse" rows={4} maxLength={5000} value={body} placeholder="Votre réponse" onChange={(e) => setBody(e.target.value)} onFocus={(e) => { if (!me) { e.target.blur(); gate('Créez un compte pour répondre'); } }} /><button className="btn" disabled={busy}>Répondre</button></form>
  </article>;
}
