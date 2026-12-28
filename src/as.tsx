import { useState, type FormEvent } from 'react';
import { A, useApp, useData } from './lib/app';
import { POST, THREAD, db, get, photoUrl, type Post, type Thread, type Who } from './lib/db';
import { nudge } from './lib/keep';
import { ago } from './lib/util';
import { Avatar, By, Icon, Wait } from './ui';

/* Aimer et commenter au nom d'un compte animé par 10-10. Réservé à l'équipe, la base refuse tout autre compte. Interne, en français. */
type Like = { post: string; member: string };
const LOW = '00000000-0000-4000-8000-100000000000', HIGH = '00000000-0000-4000-8000-1000000000ff';
const ours = () => get<Who[]>(db.from('profiles').select('id,handle,name,avatar').gte('id', LOW).lte('id', HIGH).order('name'));
const likesOf = (ids: string[]) => get<Like[]>(db.rpc('likes_as', { posts: ids }));

/** Le cœur et le commentaire d'un compte, sous une photo. */
function Do({ who, post, liked, done }: { who: Who; post: string; liked: boolean; done: () => unknown }) {
  const { attempt, toast } = useApp(), [body, setBody] = useState(''), [busy, setBusy] = useState(false);
  const run = async (f: () => Promise<unknown>) => { if (busy) return false; setBusy(true); const ok = await attempt(async () => { await f(); }); if (ok) await done(); setBusy(false); return ok; };
  const like = () => run(async () => { await get(db.rpc('like_as', { who: who.id, what: post, yes: !liked })); nudge(post, 'likes', liked ? -1 : 1); });
  const send = async (e: FormEvent) => { e.preventDefault(); const say = body.trim(); if (say && await run(async () => { await get(db.rpc('comment_as', { who: who.id, what: post, say })); nudge(post, 'comments', 1); })) { setBody(''); toast(`Commentaire de @${who.handle} publié.`); } };
  return <form className="do" onSubmit={send}><button type="button" className="act" data-k="likes" aria-pressed={liked} disabled={busy} aria-label={`J’aime de @${who.handle}`} onClick={like}><span className="ico"><Icon n="heart" fill={liked} /></span></button>
    <input value={body} maxLength={1000} autoComplete="off" onChange={(e) => setBody(e.target.value)} placeholder={`Commenter avec @${who.handle}`} aria-label={`Commenter avec @${who.handle}`} /><button className="btn" disabled={busy || !body.trim()}>Envoyer</button></form>;
}
/** Au-dessus d'une réponse : au nom de qui. */
export function Voice({ value, pick }: { value: string; pick: (id: string) => void }) {
  const q = useData(ours, []); if (!q.data?.length) return null;
  return <label className="voice">Répondre au nom de<select value={value} onChange={(e) => pick(e.target.value)}><option value="">Moi</option>{q.data.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>;
}
/** Sur la page d'une photo : choisir le compte, puis réagir. */
export function AsOne({ post, load }: { post: string; load: () => unknown }) {
  const q = useData(() => Promise.all([ours(), likesOf([post])]), [post]), [id, setId] = useState('');
  if (!q.data?.[0].length) return null;
  const [all, likes] = q.data, who = all.find((x) => x.id === id), has = (x: string) => likes.some((l) => l.member === x);
  return <section className="as-who"><h2>Réagir avec un de mes comptes</h2><div role="group" aria-label="Compte">{all.map((x) => <button key={x.id} type="button" aria-pressed={x.id === id} onClick={() => setId(x.id === id ? '' : x.id)}><Avatar who={x} size={28} />{x.name}{has(x.id) && <Icon n="heart" fill />}</button>)}</div>
    {who && <Do key={who.id} who={who} post={post} liked={has(who.id)} done={() => Promise.all([q.load(), load()])} />}</section>;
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
  return <><h2>Abonnements de {who.name}</h2><input className="seek" type="search" value={find} onChange={(e) => setFind(e.target.value)} placeholder="Chercher un membre" aria-label="Chercher un membre" />
    {rows.length ? <ul className="people subs">{rows.map((x) => { const l = of(x.id); return <li key={x.id}><By who={x}>{x.name}</By><button type="button" className={l ? 'btn line' : 'btn'} aria-pressed={!!l} disabled={busy === x.id} aria-label={l ? `Désabonner ${who.name} de @${x.handle}` : `Abonner ${who.name} à @${x.handle}`} onClick={() => go(x, !!l)}>{l ? (l.asked ? 'Demandé' : 'Abonné') : 'S’abonner'}</button></li>; })}</ul> : <p className="mut">Aucun membre à ce nom.</p>}</>;
}
/** Sur « Mes comptes » : les dernières photos des autres, prêtes à aimer et commenter. */
export function React({ who }: { who: Who }) {
  const q = useData(async () => { const posts = await get<Post[]>(db.from('posts').select(POST).neq('author', who.id).order('created_at', { ascending: false }).limit(20)); const [likes, talks] = await Promise.all([likesOf(posts.map((p) => p.id)), get<Thread[]>(db.from('threads').select(THREAD).order('last_at', { ascending: false }).limit(8))]); return [posts, likes, talks] as const; }, [who.id]), { brandName } = useApp();
  if (!q.data) return <Wait error={q.error} />;
  const [posts, likes, talks] = q.data;
  return <><h2>Dernières discussions</h2><p className="mut">Ouvrez un sujet, puis choisissez le compte au-dessus de la réponse.</p><ul className="talks">{talks.map((t) => <li key={t.id}><A href={`/sujet/${t.id}`}><b>{t.title}</b><small>{brandName(t.brand)}, @{t.author.handle}, {t.replies ? `${t.replies} réponse${t.replies > 1 ? 's' : ''}` : 'sans réponse'}</small></A></li>)}</ul>
    <h2>Dernières photos</h2><ul className="react">{posts.map((p) => <li key={p.id}><A href={`/photo/${p.id}`}><img src={photoUrl(p.photo)} alt="Ouvrir la photo" width={84} height={84} loading="lazy" /></A><div><By who={p.author}>{brandName(p.brand)} {p.model}, {ago(p.created_at)}</By>{p.caption && <p>{p.caption}</p>}
    <Do who={who} post={p.id} liked={likes.some((l) => l.post === p.id && l.member === who.id)} done={q.load} /></div></li>)}</ul></>;
}
