import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { A, useApp, type Ballot } from './lib/app';
import { db, get, photoUrl, type Post, type Who } from './lib/db';
import { ago, columns, plural, ratio } from './lib/util';

const PATHS = {
  heart: 'M12 20.500S3.500 15.500 3.500 9.300A4.600 4.600 0 0 1 12 6.700a4.600 4.600 0 0 1 8.500 2.600c0 6.200-8.500 11.200-8.500 11.200Z',
  chat: 'M20.500 11.800c0 4.200-3.800 7.500-8.500 7.500-1.300 0-2.500-.2-3.600-.7L3.500 20l1.500-4a7 7 0 0 1-1.500-4.200c0-4.200 3.800-7.500 8.500-7.500s8.500 3.300 8.500 7.500Z',
  save: 'M6 3.500h12v17l-6-4.500-6 4.500z', plus: 'M12 4v16M4 12h16', x: 'M5 5l14 14M19 5L5 19', home: 'M4 10.500 12 4l8 6.500V20h-5.500v-6h-5v6H4z',
  trophy: 'M7.500 4h9v6a4.500 4.500 0 0 1-9 0zM7.500 6H4c0 3 1.500 5 4 5m8.500-5H20c0 3-1.500 5-4 5M12 14.500V19m-4 1h8', bell: 'M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 1.500h-15zM10 20.500h4',
  find: 'M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13Zm5-1.500L20.500 20.500', box: 'M4 8.500 12 4l8 4.500v7L12 20l-8-4.500zM4 8.500l8 4.500 8-4.500M12 13v7', user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7.500 8.500c.5-4 3.500-6 7.500-6s7 2 7.500 6',
  up: 'M12 4.500 20 13h-4.500v6.500h-7V13H4z', down: 'M12 19.500 4 11h4.500V4.500h7V11H20z', left: 'M15 4.500 7.500 12l7.500 7.500', right: 'M9 4.500l7.500 7.500L9 19.500', repost: 'M7 7.500h10.500a2 2 0 0 1 2 2V13M17 16.500H6.500a2 2 0 0 1-2-2V11M9.500 4.500l-3 3 3 3M14.500 13.500l3 3-3 3', link: 'M10 14a4 4 0 0 0 5.700 0l3.500-3.500a4 4 0 0 0-5.700-5.700L12 6.300M14 10a4 4 0 0 0-5.700 0l-3.500 3.500a4 4 0 0 0 5.700 5.700L12 17.700',
};
export function Icon({ n, fill }: { n: keyof typeof PATHS; fill?: boolean }) {
  return <svg className="i" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill={fill ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.250" strokeLinecap="round" strokeLinejoin="round"><path d={PATHS[n]} /></svg>;
}
export function Avatar({ who, size = 40 }: { who: Pick<Who, 'handle' | 'avatar'>; size?: number }) {
  const [bad, setBad] = useState(false);
  return <span className="av" style={{ width: size, height: size, fontSize: size * 0.42 }} aria-hidden="true">{who.avatar && !bad ? <img src={photoUrl(who.avatar)} alt="" onError={() => setBad(true)} /> : who.handle.slice(0, 1).toUpperCase()}</span>;
}
export const By = ({ who, children, size }: { who: Who; children?: ReactNode; size?: number }) => <A className="by" href={`/m/${who.handle}`}><Avatar who={who} size={size} /><span><b>@{who.handle}</b>{children && <small>{children}</small>}</span></A>;
export const alt = (p: Post, brand: string) => `${brand} ${p.model}, photo de @${p.author.handle}`;

/** Aimer ou reposter : le compteur affiché suit la bascule sans attendre le serveur. */
function Tally({ kind, post, label, why, icon }: { kind: 'likes' | 'reposts'; post: Post; label: string; why: string; icon: 'heart' | 'repost' }) {
  const { has, toggle, gate } = useApp(), on = has(kind, post.id), [start] = useState({ on, n: post[kind] }), n = Math.max(0, start.n + (on === start.on ? 0 : on ? 1 : -1));
  return <button type="button" className="act" data-k={kind} aria-pressed={on} aria-label={`${label}, ${n}`} onClick={() => gate(why) && toggle(kind, post.id)}><Icon n={icon} fill={on && kind === 'likes'} />{n || null}</button>;
}
export function Acts({ p, onComment }: { p: Post; onComment?: () => void }) {
  const { ready, me } = useApp();
  return <div className="acts" key={`${ready}${me?.id}${p.likes}${p.reposts}`}>
    <Tally kind="likes" post={p} label="J’aime" why="Créez un compte pour aimer cette photo" icon="heart" />
    {onComment ? <button type="button" className="act" onClick={onComment} aria-label={`Commenter, ${p.comments}`}><Icon n="chat" />{p.comments || null}</button> : <A className="act" href={`/photo/${p.id}`} aria-label={`Commentaires, ${p.comments}`}><Icon n="chat" />{p.comments || null}</A>}
    <Tally kind="reposts" post={p} label="Reposter" why="Créez un compte pour reposter cette photo" icon="repost" />
    <Share path={`/photo/${p.id}`} />
    <Save id={p.id} />
  </div>;
}
/** Double appui : aimer. */
export function useDouble(id: string) {
  const { me, has, toggle } = useApp(), [pop, setPop] = useState(0);
  return { pop: pop > 0 && <span key={pop} className="pop" aria-hidden="true"><Icon n="heart" fill /></span>, onDoubleClick: () => { if (!me) return; setPop((n) => n + 1); if (!has('likes', id)) toggle('likes', id); } };
}
/** Une publication dans le fil : qui, la photo entière, les boutons, la légende, et de quoi commenter sans changer de page. */
export function Full({ p, first }: { p: Post; first?: boolean }) {
  const { me, brandName, attempt } = useApp(), { pop, onDoubleClick } = useDouble(p.id), brand = brandName(p.brand), [said, setSaid] = useState<string[]>([]), [body, setBody] = useState(''), [busy, setBusy] = useState(false), n = p.comments + said.length;
  const send = async (e: FormEvent) => { e.preventDefault(); const t = body.trim(); if (!t || busy) return; setBusy(true); if (await attempt(() => get(db.from('comments').insert({ post: p.id, body: t })))) { setSaid([...said, t]); setBody(''); } setBusy(false); };
  return (
    <article className="full">
      {p.by && <A className="via" href={`/m/${p.by.handle}`}><Icon n="repost" />Reposté par @{p.by.handle}</A>}
      <header><A className="by" href={`/m/${p.author.handle}`}><Avatar who={p.author} size={42} /><span><b>@{p.author.handle}</b><small>{ago(p.created_at)}</small></span></A><Follow slim kind="follows" id={p.author.id} /></header>
      <figure onDoubleClick={onDoubleClick}><img src={photoUrl(p.photo)} alt={alt(p, brand)} width={p.w} height={p.h} style={{ aspectRatio: `1 / ${Math.min(1.25, ratio(p))}` }} loading={first ? 'eager' : 'lazy'} decoding="async" />{pop}</figure>
      <Acts p={{ ...p, comments: n }} />
      <div className="cap"><h2><A href={`/salons/${p.brand}`}>{brand}</A> <A href={`/photo/${p.id}`}>{p.model}</A></h2>{p.caption && <p className="body"><A href={`/m/${p.author.handle}`}><b>@{p.author.handle}</b></A> {p.caption}</p>}
        {n > 0 && <A className="all" href={`/photo/${p.id}`}>{n > 1 ? `Voir les ${n} commentaires` : 'Voir le commentaire'}</A>}
        {said.map((t, i) => <p key={i} className="body"><b>@{me?.handle}</b> {t}</p>)}
        {me && <form className="say" onSubmit={send}><Avatar who={me} size={28} /><input value={body} maxLength={1000} onChange={(e) => setBody(e.target.value)} placeholder="Ajouter un commentaire" aria-label="Ajouter un commentaire" />{body.trim() && <button disabled={busy}>Publier</button>}</form>}</div>
    </article>
  );
}
/** Partager un lien : la feuille de partage du téléphone, sinon la copie. */
export function Share({ path, children }: { path: string; children?: ReactNode }) {
  const { toast } = useApp(), url = location.origin + path;
  return <button type="button" className="act" aria-label="Partager" onClick={async () => { try { if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ url }); else { await navigator.clipboard.writeText(url); toast('Lien copié.'); } } catch (e) { if ((e as Error).name !== 'AbortError') toast(url); } }}><Icon n="link" />{children}</button>;
}
/** Voter pour ou contre, avec le score entre les deux. */
export function Vote(p: { kind: Ballot; id: string; n: number }) { const { ready, me } = useApp(); return <Arrows key={`${ready}${me?.id}${p.n}`} {...p} />; }
function Arrows({ kind, id, n }: { kind: Ballot; id: string; n: number }) {
  const { vote, cast, gate } = useApp(), v = vote(kind, id), [start] = useState(v), score = n - start + v, go = (x: 1 | -1) => gate('Créez un compte pour voter') && cast(kind, id, x);
  return <div className="vote" data-v={v} role="group" aria-label="Voter"><button type="button" aria-label="Pour" aria-pressed={v === 1} onClick={() => go(1)}><Icon n="up" /></button><b aria-label={plural(score, 'point')}>{score}</b><button type="button" aria-label="Contre" aria-pressed={v === -1} onClick={() => go(-1)}><Icon n="down" /></button></div>;
}
export function Save({ id }: { id: string }) {
  const { has, toggle, gate } = useApp(), on = has('saves', id);
  return <button type="button" className="act" aria-pressed={on} aria-label="Enregistrer" onClick={() => gate('Créez un compte pour garder cette photo') && toggle('saves', id)}><Icon n="save" fill={on} /></button>;
}
export function Follow({ kind, id, onChange, slim }: { slim?: boolean; kind: 'follows' | 'brand_follows'; id: string; onChange?: (n: number) => void }) {
  const { me, has, toggle, gate } = useApp(), on = has(kind, id);
  if (me?.id === id) return null;
  return <button type="button" className={slim ? 'sub' : on ? 'btn line' : 'btn'} aria-pressed={on} onClick={async () => { if (gate(kind === 'follows' ? 'Créez un compte pour vous abonner à ce membre' : 'Créez un compte pour vous abonner à ce salon')) { const n = await toggle(kind, id); onChange?.(n); } }}>{on ? 'Abonné' : 'S’abonner'}</button>;
}
export function Report({ kind, id }: { kind: string; id: string }) {
  const { gate, attempt } = useApp(), ref = useRef<HTMLDialogElement>(null);
  return <>
    <button type="button" className="text" onClick={() => gate('Créez un compte pour signaler un contenu') && ref.current?.showModal()}>Signaler</button>
    <dialog ref={ref} aria-label="Signaler">
      <form onSubmit={async (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const f = e.currentTarget, reason = String(new FormData(f).get('reason'));
        if (await attempt(() => get(db.from('reports').insert({ kind, target: id, path: location.pathname, reason })), 'Merci. L’équipe va regarder.')) { f.reset(); ref.current?.close(); } }}>
        <h2>Signaler</h2>
        <label>Que se passe-t-il ?<textarea name="reason" required minLength={3} maxLength={500} rows={4} placeholder="Photo volée, contrefaçon, propos déplacés…" /></label>
        <button className="btn">Envoyer</button><button type="button" className="text" onClick={() => ref.current?.close()}>Annuler</button>
      </form>
    </dialog>
  </>;
}
/** Suppression en deux temps, sans fenêtre du navigateur. */
export function Remove({ what = 'Supprimer', run }: { what?: string; run: () => Promise<unknown> }) {
  const [sure, setSure] = useState(false), { attempt } = useApp();
  return sure ? <span className="sure"><button type="button" className="text warn" onClick={() => attempt(run, 'Supprimé.')}>Oui, supprimer</button><button type="button" className="text" onClick={() => setSure(false)}>Annuler</button></span>
    : <button type="button" className="text" onClick={() => setSure(true)}>{what}</button>;
}
/** Une publication en vignette, dans une mosaïque. */
export function Card({ p }: { p: Post }) {
  const { brandName } = useApp(), brand = brandName(p.brand);
  return <article className="card"><A href={`/photo/${p.id}`}><img src={photoUrl(p.photo)} alt={alt(p, brand)} style={{ aspectRatio: `1 / ${ratio(p)}` }} loading="lazy" decoding="async" /><span className="over"><span><b>{brand} {p.model}</b>@{p.author.handle}</span><span><Icon n="heart" fill />{p.likes}<Icon n="chat" fill />{p.comments}</span></span></A></article>;
}
const PAGE = 24;
/** Mosaïque qui se prolonge quand on descend. « query » rend une page de photos plus anciennes que la date donnée. */
export function Feed({ query, k, empty, big, even }: { even?: boolean; query: (before: string | null, n: number) => Promise<Post[]>; k: string; empty: ReactNode; big?: boolean }) {
  const [posts, setPosts] = useState<Post[]>([]), [state, setState] = useState<'load' | 'more' | 'end' | 'error'>('load'), [n, setN] = useState(1);
  const box = useRef<HTMLDivElement>(null), end = useRef<HTMLDivElement>(null), run = useRef(0), { list } = useApp();
  const more = async (from: Post[], id: number) => {
    setState('load');
    try { const r = await query(from.at(-1)?.at ?? from.at(-1)?.created_at ?? null, PAGE); if (id !== run.current) return; const seen = new Set(from.map((p) => p.id)); setPosts([...from, ...r.filter((p) => !seen.has(p.id))]); setState(r.length < PAGE ? 'end' : 'more'); }
    catch { if (id === run.current) setState('error'); }
  };
  useEffect(() => { const id = ++run.current; setPosts([]); more([], id); return () => { run.current++; }; }, [k]); // eslint-disable-line
  useEffect(() => { const o = new ResizeObserver(([e]) => { const w = e.contentRect.width; setN(big ? 1 : even ? 3 : w < 700 ? 2 : w < 1250 ? 3 : 4); }); o.observe(box.current!); return () => o.disconnect(); }, []);
  useEffect(() => { if (state !== 'more') return; const o = new IntersectionObserver(([e]) => e.isIntersecting && more(posts, run.current), { rootMargin: '800px' }); o.observe(end.current!); return () => o.disconnect(); }, [state, posts]); // eslint-disable-line
  const blocked = list('blocks').join(), cols = useMemo(() => { const l = posts.filter((p) => !blocked.includes(p.author.id)); return even ? [l] : columns(l, n); }, [posts, n, blocked, even]);
  return <>
    <div ref={box} className={big ? 'stream' : even ? 'feed even' : 'feed'} style={{ gridTemplateColumns: big ? undefined : `repeat(${n}, minmax(0, 1fr))` }}>{big ? cols.flat().map((p, i) => <Full key={p.id} p={p} first={i < 2} />) : even ? cols[0].map((p) => <Card key={p.id} p={p} />) : cols.map((c, i) => <div key={i}>{c.map((p) => <Card key={p.id} p={p} />)}</div>)}</div>
    <div ref={end} />
    {state === 'load' && <Sweep />}
    {state === 'error' && <p className="wait">Les photos n’ont pas pu être chargées. <button type="button" className="text" onClick={() => more(posts, run.current)}>Réessayer</button></p>}
    {state === 'end' && !posts.length && <div className="empty">{empty}</div>}
  </>;
}
/** Attente : une trotteuse. */
export const Sweep = () => <p className="sweep" role="status" aria-label="Chargement"><i /></p>;
export const Wait = ({ error }: { error?: string }) => (error ? <p className="wait page" role="alert">{error}</p> : <Sweep />);
export const Missing = ({ what = 'Cette page' }: { what?: string }) => <div className="empty page"><h1>{what} n’existe pas</h1><p>Le lien est peut-être ancien, ou le contenu a été retiré.</p><A className="btn" href="/">Revenir au fil</A></div>;
export const Count = ({ n, one, many }: { n: number; one: string; many?: string }) => (n ? <span className="count">{plural(n, one, many)}</span> : null);
export function BrandSelect({ value }: { value?: string }) {
  const { brands } = useApp(), last = ['horlogerie', 'vintage', 'autres'];
  return <select id="f-brand" name="brand" required defaultValue={value ?? ''} key={brands.length}><option value="" disabled>Choisir…</option>{brands.filter((b) => !last.includes(b.slug)).map((b) => <option key={b.slug} value={b.slug}>{b.name}</option>)}<optgroup label="Hors marque">{brands.filter((b) => last.includes(b.slug)).map((b) => <option key={b.slug} value={b.slug}>{b.name}</option>)}</optgroup></select>;
}
