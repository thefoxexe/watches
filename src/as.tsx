import { useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { Crop, type Shot } from './camera';
import { A, useApp, useData } from './lib/app';
import { POST, THREAD, db, get, photoUrl, type Post, type Thread, type Watch, type Who } from './lib/db';
import { nudge, stale } from './lib/keep';
import { HANDLE, ago } from './lib/util';
import { useWatchForm } from './pages/Watch';
import { Avatar, BrandSelect, By, Icon, Remove, Wait } from './ui';

/* Aimer et commenter au nom d'un compte animé par 10-10. Réservé à l'équipe, la base refuse tout autre compte. Interne, en français. */
type Like = { post: string; member: string };
const LOW = '00000000-0000-4000-8000-100000000000', HIGH = '00000000-0000-4000-8000-1000000000ff';
const ours = () => get<Who[]>(db.from('profiles').select('id,handle,name,avatar').gte('id', LOW).lte('id', HIGH).order('name'));
const repostsOf = (ids: string[]) => get<Like[]>(db.rpc('reposts_as', { posts: ids }));
const likesOf = (ids: string[]) => get<Like[]>(db.rpc('likes_as', { posts: ids }));

/** Le cœur et le commentaire d'un compte, sous une photo. */
function Do({ who, post, liked, again, done }: { who: Who; post: string; liked: boolean; again: boolean; done: () => unknown }) {
  const { attempt, toast } = useApp(), [body, setBody] = useState(''), [busy, setBusy] = useState(false);
  const run = async (f: () => Promise<unknown>) => { if (busy) return false; setBusy(true); const ok = await attempt(async () => { await f(); }); if (ok) await done(); setBusy(false); return ok; };
  const like = () => run(async () => { await get(db.rpc('like_as', { who: who.id, what: post, yes: !liked })); nudge(post, 'likes', liked ? -1 : 1); });
  const repost = () => run(async () => { await get(db.rpc('repost_as', { who: who.id, what: post, yes: !again })); nudge(post, 'reposts', again ? -1 : 1); stale(); });
  const send = async (e: FormEvent) => { e.preventDefault(); const say = body.trim(); if (say && await run(async () => { await get(db.rpc('comment_as', { who: who.id, what: post, say })); nudge(post, 'comments', 1); })) { setBody(''); toast(`Commentaire de @${who.handle} publié.`); } };
  return <form className="do" onSubmit={send}><button type="button" className="act" data-k="likes" aria-pressed={liked} disabled={busy} aria-label={`J’aime de @${who.handle}`} onClick={like}><span className="ico"><Icon n="heart" fill={liked} /></span></button><button type="button" className="act" data-k="reposts" aria-pressed={again} disabled={busy} aria-label={`Repost de @${who.handle}`} onClick={repost}><span className="ico"><Icon n="repost" /></span></button>
    <input value={body} maxLength={1000} autoComplete="off" onChange={(e) => setBody(e.target.value)} placeholder="Commenter" aria-label={`Commenter avec @${who.handle}`} /><button className="btn" disabled={busy || !body.trim()}>Envoyer</button></form>;
}
export const local = (d: Date) => new Date(+d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
/** Une réponse ou un commentaire qui partira tout seul, à la minute choisie. */
export const later = (x: { who: string; thread?: string | null; post?: string | null; parent?: string | null; say: string; at: string }) => { const day = new Date(x.at); if (!(+day > Date.now())) throw new Error('Choisissez une date à venir.'); return get<string>(db.rpc('say_later', { who: x.who, thread: x.thread ?? null, post: x.post ?? null, parent: x.parent ?? null, say: x.say.trim(), at: day.toISOString() })); };
/** « Plus tard », et quand. Vide : tout de suite. */
export function When({ at, set }: { at: string; set: (v: string) => void }) {
  return <div className="voice-at"><label><input type="checkbox" checked={!!at} onChange={(e) => set(e.target.checked ? local(new Date(Date.now() + 36e5)) : '')} />Prévoir pour plus tard</label>{at && <input type="datetime-local" aria-label="Date et heure de la réponse" required min={local(new Date())} value={at} onChange={(e) => e.target.value && set(e.target.value)} />}</div>;
}
/** Au-dessus d'une réponse : au nom de qui, et quand. */
export function Voice({ value, pick, at, setAt }: { value: string; pick: (id: string) => void; at: string; setAt: (v: string) => void }) {
  const q = useData(ours, []); if (!q.data?.length) return null;
  return <><label className="voice">Répondre au nom de<select value={value} onChange={(e) => pick(e.target.value)}><option value="">Moi</option>{q.data.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>{value && <When at={at} set={setAt} />}</>;
}
/** Sur la page d'une photo : choisir le compte, puis réagir. */
export function AsOne({ post, load }: { post: string; load: () => unknown }) {
  const q = useData(() => Promise.all([ours(), likesOf([post]), repostsOf([post])]), [post]), [id, setId] = useState('');
  if (!q.data?.[0].length) return null;
  const [all, likes, again] = q.data, who = all.find((x) => x.id === id), has = (x: string) => likes.some((l) => l.member === x);
  return <section className="as-who"><h2>Réagir avec un de mes comptes</h2><div role="group" aria-label="Compte">{all.map((x) => <button key={x.id} type="button" aria-pressed={x.id === id} onClick={() => setId(x.id === id ? '' : x.id)}><Avatar who={x} size={28} />{x.name}{has(x.id) && <Icon n="heart" fill />}</button>)}</div>
    {who && <Do key={who.id} who={who} post={post} liked={has(who.id)} again={again.some((l) => l.member === who.id)} done={() => Promise.all([q.load(), load()])} />}</section>;
}
/** Sur un sujet : choisir le compte, puis voter pour ou contre le sujet et chaque réponse. */
export function VoteAs({ items, load }: { items: { id: string; by: string; text: string }[]; load: () => unknown }) {
  const { attempt } = useApp(), ids = items.map((x) => x.id), q = useData(() => Promise.all([ours(), get<{ target: string; member: string; value: number }[]>(db.rpc('votes_as', { ids }))]), [ids.join()]), [id, setId] = useState(''), [busy, setBusy] = useState(false);
  if (!q.data?.[0].length) return null;
  const [all, votes] = q.data, who = all.find((x) => x.id === id), of = (t: string, m: string) => votes.find((v) => v.target === t && v.member === m)?.value ?? 0;
  const cast = async (t: string, v: number) => { if (busy) return; setBusy(true); if (await attempt(() => get(db.rpc('vote_as', { who: id, what: t, v: of(t, id) === v ? 0 : v })))) await Promise.all([q.load(), load()]); setBusy(false); };
  return <section className="as-who as-vote"><h2>Voter avec un de mes comptes</h2><div role="group" aria-label="Compte qui vote">{all.map((x) => { const v = of(items[0].id, x.id); return <button key={x.id} type="button" aria-pressed={x.id === id} onClick={() => setId(x.id === id ? '' : x.id)}><Avatar who={x} size={28} />{x.name}{v !== 0 && <Icon n={v > 0 ? 'up' : 'down'} />}</button>; })}</div>
    {who && <ul>{items.map((x) => { const v = of(x.id, id); return <li key={x.id}><span className="vote" data-v={v} role="group" aria-label={`Vote de ${who.name}`}><button type="button" disabled={busy} aria-label="Pour" aria-pressed={v === 1} onClick={() => cast(x.id, 1)}><Icon n="up" /></button><button type="button" disabled={busy} aria-label="Contre" aria-pressed={v === -1} onClick={() => cast(x.id, -1)}><Icon n="down" /></button></span><p><b>{x.by}</b>{x.text}</p></li>; })}</ul>}</section>;
}
type Link = { member: string; target: string; asked: boolean };
const links = () => get<Link[]>(db.rpc('follows_as'));
/** Sur un profil : abonner un ou plusieurs de ses comptes à ce membre. */
export function JoinAs({ target, handle, load }: { target: string; handle: string; load: () => unknown }) {
  const { attempt } = useApp(), q = useData(() => Promise.all([ours(), links()]), [target]), [busy, setBusy] = useState('');
  const all = q.data?.[0].filter((x) => x.id !== target); if (!all?.length) return null; const n = q.data![1].filter((l) => l.target === target && !l.asked).length;
  const go = async (x: Who, on: boolean) => { if (busy) return; setBusy(x.id); if (await attempt(async () => { await get(db.rpc('follow_as', { who: x.id, target, yes: !on })); }, on ? `${x.name} n’est plus abonné à @${handle}.` : undefined)) await Promise.all([q.load(), load()]); setBusy(''); };
  return <details className="as-who as-join"><summary>Abonner mes comptes{n ? `, ${n} abonné${n > 1 ? 's' : ''}` : ''}</summary><div role="group" aria-label="Comptes abonnés">{all.map((x) => { const l = q.data![1].find((y) => y.member === x.id && y.target === target); return <button key={x.id} type="button" aria-pressed={!!l} disabled={busy === x.id} onClick={() => go(x, !!l)}><Avatar who={x} size={28} />{x.name}{l && <small>{l.asked ? 'demandé' : 'abonné'}</small>}</button>; })}</div></details>;
}
/** Sur « Mes comptes » : à qui ce compte est abonné, et à qui l'abonner. */
export function Subs({ who }: { who: Who }) {
  const { attempt } = useApp(), [find, setFind] = useState(''), [busy, setBusy] = useState('');
  const q = useData(() => Promise.all([get<Who[]>(db.from('profiles').select('id,handle,name,avatar').neq('id', who.id).order('created_at', { ascending: false }).limit(500)), links()]), [who.id]);
  if (!q.data) return <Wait error={q.error} />;
  const [all, subs] = q.data, w = find.trim().toLowerCase().replace(/^@/, ''), of = (id: string) => subs.find((l) => l.member === who.id && l.target === id), rows = all.filter((x) => !w || x.handle.includes(w) || x.name.toLowerCase().includes(w));
  const go = async (x: Who, on: boolean) => { if (busy) return; setBusy(x.id); if (await attempt(async () => { await get(db.rpc('follow_as', { who: who.id, target: x.id, yes: !on })); })) await q.load(); setBusy(''); };
  return <><h2>Abonnements de {who.name}</h2><input className="seek-a" type="search" value={find} onChange={(e) => setFind(e.target.value)} placeholder="Chercher un membre" aria-label="Chercher un membre" />
    {rows.length ? <ul className="people subs">{rows.map((x) => { const l = of(x.id); return <li key={x.id}><By who={x}>{x.name}</By><button type="button" className={l ? 'btn line' : 'btn'} aria-pressed={!!l} disabled={busy === x.id} aria-label={l ? `Désabonner ${who.name} de @${x.handle}` : `Abonner ${who.name} à @${x.handle}`} onClick={() => go(x, !!l)}>{l ? (l.asked ? 'Demandé' : 'Abonné') : 'S’abonner'}</button></li>; })}</ul> : <p className="mut">Aucun membre à ce nom.</p>}</>;
}
/** Sur « Mes comptes » : les dernières photos des autres, prêtes à aimer et commenter. */
export function React({ who }: { who: Who }) {
  const q = useData(async () => { const posts = await get<Post[]>(db.from('posts').select(POST).neq('author', who.id).order('created_at', { ascending: false }).limit(20)); const ids = posts.map((p) => p.id), [likes, again, talks] = await Promise.all([likesOf(ids), repostsOf(ids), get<Thread[]>(db.from('threads').select(THREAD).order('last_at', { ascending: false }).limit(8))]); return [posts, likes, again, talks] as const; }, [who.id]), { brandName } = useApp();
  if (!q.data) return <Wait error={q.error} />;
  const [posts, likes, again, talks] = q.data, has = (l: Like[], id: string) => l.some((x) => x.post === id && x.member === who.id);
  return <><h2>Dernières discussions</h2><p className="mut">Ouvrez un sujet, puis choisissez le compte au-dessus de la réponse.</p><ul className="talks">{talks.map((t) => <li key={t.id}><A href={`/sujet/${t.id}`}><b>{t.title}</b><small>{brandName(t.brand)}, @{t.author.handle}, {t.replies ? `${t.replies} réponse${t.replies > 1 ? 's' : ''}` : 'sans réponse'}</small></A></li>)}</ul>
    <h2>Dernières photos</h2><ul className="react">{posts.map((p) => <li key={p.id}><A href={`/photo/${p.id}`}><img src={photoUrl(p.photo)} alt="Ouvrir la photo" width={84} height={84} loading="lazy" /></A><div><By who={p.author}>{brandName(p.brand)} {p.model}, {ago(p.created_at)}</By>{p.caption && <p>{p.caption}</p>}
    <Do who={who} post={p.id} liked={has(likes, p.id)} again={has(again, p.id)} done={q.load} /></div></li>)}</ul></>;
}

type Word = { kind: 'comment' | 'reply'; id: string; me: string; actor: string; body: string; post: string | null; thread: string | null; about: string | null; photo: string | null; created_at: string; done: boolean };
/** En haut de « Mes comptes » : ce que les membres ont écrit à mes comptes, et de quoi répondre. */
export function Inbox() {
  const q = useData(async () => { const rows = await get<Word[]>(db.rpc('inbox_as')), ids = [...new Set(rows.flatMap((r) => [r.me, r.actor]))], who = ids.length ? await get<Who[]>(db.from('profiles').select('id,handle,name,avatar').in('id', ids)) : []; return { rows, who: new Map(who.map((x) => [x.id, x])), likes: await get<{ comment: string; member: string }[]>(db.rpc('comment_likes_as', { comments: rows.map((r) => r.id) })) }; }, []), [all, setAll] = useState(false);
  if (!q.data) return <Wait error={q.error} />;
  const { rows, who, likes } = q.data, wait = rows.filter((r) => !r.done), list = all ? rows : wait;
  return <section className="todo"><div className="between"><h2>À répondre{wait.length ? ` (${wait.length})` : ''}</h2>{rows.length > wait.length && <button type="button" className="text" onClick={() => setAll(!all)}>{all ? 'Sans réponse seulement' : 'Tout voir'}</button>}</div>
    {list.length ? <ul>{list.map((r) => { const a = who.get(r.actor), m = who.get(r.me); return a && m ? <Answer key={r.id + r.me} r={r} from={a} as={m} liked={likes.some((l) => l.comment === r.id && l.member === r.me)} load={q.load} /> : null; })}</ul> : <p className="mut">Personne n’attend de réponse. Les nouveaux commentaires reçus par vos comptes arrivent ici.</p>}</section>;
}
function Answer({ r, from, as, liked, load }: { r: Word; from: Who; as: Who; liked: boolean; load: () => unknown }) {
  const { attempt, toast } = useApp(), [body, setBody] = useState(''), [busy, setBusy] = useState(false), [on, setOn] = useState(liked), [at, setAt] = useState(''), talk = r.kind === 'reply';
  const send = async (e: FormEvent) => {
    e.preventDefault(); const say = body.trim(); if (!say || busy) return; setBusy(true);
    if (await attempt(async () => { if (at) { await later({ who: as.id, thread: r.thread, post: r.post, parent: r.id, say, at }); return; } await get(talk ? db.rpc('reply_as', { who: as.id, what: r.thread, say, parent: r.id }) : db.rpc('comment_as', { who: as.id, what: r.post, say, parent: r.id })); if (r.post) nudge(r.post, 'comments', 1); })) { setBody(''); toast(at ? 'Réponse prévue.' : `Réponse de @${as.handle} publiée.`); await load(); }
    setBusy(false);
  };
  // Un cœur seul suffit à ranger la ligne ; si une réponse est commencée, elle attend « Envoyer ».
  return <li><div className="between" data-talk={talk}><By who={from}>{ago(r.created_at)}</By><A className="where" href={talk ? `/sujet/${r.thread}` : `/photo/${r.post}`}>{r.photo && <img src={photoUrl(r.photo)} alt="" width={44} height={44} loading="lazy" />}<span>{talk ? r.about : 'Voir la photo'}</span></A></div><p className="said">{r.body}</p>
    {r.done && <p className="mut">{liked ? `Aimé par ${as.name}.` : `${as.name} a répondu ou va répondre.`}</p>}<form className="do" onSubmit={send}><Avatar who={as} size={34} /><button type="button" className="act" data-k="likes" disabled={busy} aria-pressed={on} aria-label={`Aimer ce commentaire avec ${as.name}`} onClick={async () => { setBusy(true); if (await attempt(() => get(db.rpc('like_comment_as', { who: as.id, what: r.id, yes: !on })), on ? undefined : `Aimé avec ${as.name}.`)) { setOn(!on); if (!body.trim()) await load(); } setBusy(false); }}><Icon n="heart" fill={on} /></button><input value={body} maxLength={950} autoComplete="off" onChange={(e) => setBody(e.target.value)} placeholder={`Répondre avec ${as.name}`} aria-label={`Répondre à @${from.handle} avec ${as.name}`} /><button className="btn" disabled={busy || !body.trim()}>{at ? 'Prévoir' : 'Envoyer'}</button>{!!body.trim() && <When at={at} set={setAt} />}</form></li>;
}
/** Ouvrir un sujet dans les discussions au nom d'un compte. */
export function TopicAs({ who }: { who: Who }) {
  const { attempt } = useApp(), [busy, setBusy] = useState(false), [made, setMade] = useState('');
  const send = async (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); if (busy) return; const f = e.currentTarget, d = new FormData(f), v = (k: string) => String(d.get(k) ?? '').trim(); setBusy(true); if (await attempt(async () => { setMade(await get<string>(db.rpc('thread_as', { who: who.id, brand: v('brand'), title: v('title'), say: v('body') }))); }, `Sujet ouvert par ${who.name}.`)) f.reset(); setBusy(false); };
  return <form className="fields" onSubmit={send}><h2>Ouvrir un sujet avec {who.name}</h2><label>Où en parler ?<BrandSelect /></label><label>Titre<input name="title" required minLength={5} maxLength={120} /></label><label>Message (facultatif)<textarea name="body" rows={5} maxLength={5000} /></label><div className="row"><button className="btn" disabled={busy}>Publier le sujet</button>{made && <A className="btn line" href={`/sujet/${made}`}>Voir le sujet</A>}</div></form>;
}
const free = async (h: string) => { if (!HANDLE.test(h)) throw new Error('Pseudo : 3 à 20 caractères, lettres sans accent, chiffres et tirets.'); if (!(await get<boolean>(db.rpc('handle_free', { h })))) throw new Error(`@${h} est déjà pris.`); };
const clean = (h: string) => h.toLowerCase().replace(/[^a-z0-9-]/g, '');
/** Changer le profil d'un compte. */
export function ProfileAs({ who, load }: { who: Who; load: () => unknown }) {
  const q = useData(() => get<{ city: string; bio: string }>(db.from('profiles').select('city,bio').eq('id', who.id).single()), [who.id]), { attempt } = useApp(), [handle, setHandle] = useState(who.handle), [busy, setBusy] = useState(false), [raw, setRaw] = useState<File | null>(null);
  if (!q.data) return <Wait error={q.error} />;
  const run = async (f: () => Promise<unknown>, ok: string) => { if (busy) return; setBusy(true); if (await attempt(f, ok)) await load(); setBusy(false); };
  const save = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const d = new FormData(e.currentTarget), v = (k: string) => String(d.get(k) ?? '').trim(); run(async () => { if (handle !== who.handle) await free(handle); await get(db.rpc('edit_as', { who: who.id, handle, name: v('name') || handle, city: v('city'), bio: v('bio') })); }, 'Profil enregistré.'); };
  const drop = async () => { if (who.avatar && !who.avatar.startsWith('site/')) await db.storage.from('photos').remove([who.avatar]); };
  const face = (s: Shot) => run(async () => { const path = `${who.id}/avatar-${Date.now()}.jpg`; if ((await db.storage.from('photos').upload(path, s.blob, { contentType: 'image/jpeg' })).error) throw new Error('La photo n’a pas pu être envoyée.'); await get(db.rpc('avatar_as', { who: who.id, path })); await drop(); }, 'Photo de profil changée.');
  return <form className="fields" onSubmit={save}><h2>Profil de {who.name}</h2><div className="row"><Avatar who={who} size={72} /><label className="btn line">Changer la photo<input className="hid" type="file" accept="image/*" disabled={busy} onChange={(e) => { setRaw(e.target.files?.[0] ?? null); e.target.value = ''; }} /></label>{who.avatar && <button type="button" className="text" onClick={() => run(async () => { await get(db.rpc('avatar_as', { who: who.id, path: null })); await drop(); }, 'Photo retirée.')}>Retirer la photo</button>}</div>{raw && <Crop src={raw} only={1} round done={face} close={() => setRaw(null)} />}
    <label>Nom<input name="name" required maxLength={40} defaultValue={who.name} /></label><label>Pseudo<input value={handle} maxLength={20} autoCapitalize="none" autoCorrect="off" spellCheck={false} onChange={(e) => setHandle(clean(e.target.value))} /></label><label>Ville<input name="city" maxLength={60} defaultValue={q.data.city} /></label><label>Bio<textarea name="bio" rows={3} maxLength={240} defaultValue={q.data.bio} /></label><div className="row"><button className="btn" disabled={busy}>Enregistrer</button><A className="btn line" href={`/m/${who.handle}`}>Voir le profil</A></div></form>;
}
/** La collection d'un de mes comptes : ajouter, modifier, retirer une montre à son nom. */
export function CollectionAs({ who }: { who: Who }) {
  const q = useData(() => Promise.all([get<Watch[]>(db.from('watches').select('*').eq('owner', who.id).order('created_at', { ascending: false })), get<Post[]>(db.from('posts').select(POST).eq('author', who.id).is('watch', null).order('created_at', { ascending: false }).limit(60))]), [who.id]), form = useWatchForm(q.load, undefined, undefined, who);
  if (!q.data) return <Wait error={q.error} />;
  const [own, posts] = q.data;
  return <section className="own-as"><div className="between"><h2>Collection de {who.name}</h2><button type="button" className="btn" onClick={form.open}>Ajouter une montre</button></div>
    {own.length ? <ul className="plans">{own.map((w) => <OwnAs key={w.id} w={w} who={who} load={q.load} />)}</ul> : <p className="mut">Aucune montre pour l’instant.</p>}
    {!!posts.length && <><h3>Ajouter depuis ses publications</h3><p className="mut">Touchez une photo déjà publiée : la montre passe dans la collection.</p><ul className="from-p">{posts.map((p) => <FromPost key={p.id} p={p} who={who} load={q.load} />)}</ul></>}{form.dialog}</section>;
}
function FromPost({ p, who, load }: { p: Post; who: Who; load: () => Promise<unknown> }) {
  const { brandName } = useApp(), known = p.model && !['horlogerie', 'vintage', 'autres'].includes(p.brand), name = [p.brand !== 'horlogerie' && brandName(p.brand), p.model].filter(Boolean).join(' ') || 'Montre à préciser';
  const form = useWatchForm(load, undefined, known ? { brand: p.brand, model: p.model, ref: '' } : undefined, who, p);
  return <li><button type="button" onClick={form.open}><img src={photoUrl(p.photo)} alt="" width={160} height={160} loading="lazy" /><span>{name}</span></button>{createPortal(form.dialog, document.body)}</li>;
}
function OwnAs({ w, who, load }: { w: Watch; who: Who; load: () => Promise<unknown> }) {
  const { brandName } = useApp(), form = useWatchForm(load, w, undefined, who);
  return <li>{w.photos[0] ? <img src={photoUrl(w.photos[0].p)} alt="" width={84} height={84} loading="lazy" /> : <span className="void" aria-hidden="true" />}<div><p><A href={`/montre/${w.id}`}><b>{brandName(w.brand)}</b> {w.model}</A></p><p className="mut">{[w.ref, w.year].filter(Boolean).join(', ')}</p><p className="row"><button type="button" className="text" onClick={form.open}>Modifier</button><Remove what="Retirer" yes="Oui, retirer" done="Retirée de la collection." run={async () => { await get(db.rpc('unwatch_as', { who: who.id, what: w.id })); if (w.photos.length) await db.storage.from('photos').remove(w.photos.map((x) => x.p)); await load(); }} /></p></div>{createPortal(form.dialog, document.body)}</li>;
}
/** Ajouter un compte à gérer. */
export function NewAs({ made, close }: { made: (id: string) => unknown; close: () => void }) {
  const { attempt } = useApp(), [handle, setHandle] = useState(''), [name, setName] = useState(''), [busy, setBusy] = useState(false);
  const send = async (e: FormEvent) => { e.preventDefault(); if (busy) return; setBusy(true); await attempt(async () => { await free(handle); await made(await get<string>(db.rpc('new_as', { handle, name: name.trim() }))); }, `@${handle} est prêt.`); setBusy(false); };
  return <form className="fields" onSubmit={send}><h2>Nouveau compte</h2><label>Nom<input value={name} required maxLength={40} autoComplete="off" onChange={(e) => setName(e.target.value)} /></label><label>Pseudo<input value={handle} required maxLength={20} autoCapitalize="none" autoCorrect="off" spellCheck={false} autoComplete="off" onChange={(e) => setHandle(clean(e.target.value))} /></label><div className="row"><button className="btn" disabled={busy}>Créer le compte</button><button type="button" className="text" onClick={close}>Annuler</button></div></form>;
}
