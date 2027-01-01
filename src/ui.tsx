import { Words } from './links';
import { lazy, Suspense, useEffect, useMemo, useRef, useState, type FormEvent, type CSSProperties, type MouseEvent, type ReactNode } from 'react';
import { A, useApp, useData, type Ballot, useHead } from './lib/app';
import { db, get, photoUrl, slides, official, type Post, type Thread, type Who, house } from './lib/db';
import { amended, feedOf, keepFeed, offer } from './lib/keep';
import { nav } from './lib/nav';
import { bare, ago, columns, fr, plural, ratio } from './lib/util';
import { Heart, Roll, buzz, soft, useHit, usePinch } from './motion';
import { Slides } from './pics';
import { foreign, guess } from './lib/tongue';
import { tr } from './lib/i18n';

export const FLAME = 'M12 21.500c-4 0-6.800-2.700-6.800-6.400 0-3.100 1.900-4.900 3.300-6.800.4 1.300 1 2.100 1.900 2.600C10.200 7.500 11.400 4.700 14 2.500c.1 3 1.300 4.500 2.700 6.300 1.200 1.600 2.100 3.400 2.100 6.200 0 3.900-2.800 6.500-6.800 6.500Z';
const PATHS = {
  flame: FLAME,
  eye: 'M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12ZM12 9.200a2.800 2.800 0 1 0 0 5.600a2.800 2.800 0 0 0 0-5.600Z',
  heart: 'M12 20.500S3.500 15.500 3.500 9.300A4.600 4.600 0 0 1 12 6.700a4.600 4.600 0 0 1 8.500 2.600c0 6.200-8.500 11.200-8.500 11.200Z',
  send: 'M20.500 3.500 10 14M20.500 3.500 14 20.500l-4-6.500-6.500-4z', alert: 'M12 3.500 2.500 20h19zM12 10v4.500M12 17.400h.01',
  dots: 'M5 12h.01M12 12h.01M19 12h.01',
  chat: 'M20.500 11.800c0 4.200-3.800 7.500-8.500 7.500-1.300 0-2.500-.2-3.600-.7L3.500 20l1.500-4a7 7 0 0 1-1.500-4.200c0-4.200 3.800-7.500 8.500-7.500s8.500 3.300 8.500 7.500Z',
  camera: 'M4 7.500h3.500L9.300 5h5.400l1.800 2.500H20v11.500H4zM12 16.200a3.400 3.400 0 1 0 0-6.800 3.400 3.400 0 0 0 0 6.800Z', flip: 'M4.500 10.500A8 8 0 0 1 19 8.500M19.500 4.500v4.200h-4.200M19.500 13.500A8 8 0 0 1 5 15.500M4.500 19.500v-4.200h4.200', bolt: 'M13 3.500 5.500 13.500H11l-1 7 7.500-10H12z', spin: 'M7.500 9.500h9v10h-9zM4.500 9A7.500 7.500 0 0 1 12 3.500M9.800 1.500 12 3.500 9.800 5.500', crop: 'M7 3v14h14M3 7h14v14',
  save: 'M6 3.500h12v17l-6-4.500-6 4.500z', plus: 'M12 4v16M4 12h16', x: 'M5 5l14 14M19 5L5 19', home: 'M4 10.500 12 4l8 6.500V20h-5.500v-6h-5v6H4z',
  gear: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 9.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5ZM9 19.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5Z', bell: 'M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 1.500h-15zM10 20.500h4',
  find: 'M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13Zm5-1.500L20.500 20.500', bag: 'M5 8h14l1 12.500H4zM8.500 10.500V7a3.500 3.500 0 0 1 7 0v3.500', grid: 'M4 4h16v16H4zM4 9.330h16M4 14.670h16M9.330 4v16M14.670 4v16', stack: 'M8.500 8.500H20V20H8.500zM15.500 8.500V4H4v11.500h4.500', lock: 'M5.500 10.500h13V20h-13zM8.500 10.500V8a3.500 3.500 0 0 1 7 0v2.500', watch: 'M12 17.500a5.500 5.500 0 1 0 0-11 5.500 5.500 0 0 0 0 11ZM12 9.500V12l1.700 1.200M9 6.800 9.700 3h4.600l.7 3.800M9 17.200l.7 3.800h4.600l.7-3.800', user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7.500 8.500c.5-4 3.500-6 7.500-6s7 2 7.500 6',
  check: 'M4.5 12.5l5 5L19.5 7', up: 'M12 4.500 20 13h-4.500v6.500h-7V13H4z', out: 'M7 17 17 7M8.500 7H17v8.500', down: 'M12 19.500 4 11h4.500V4.500h7V11H20z', left: 'M15 4.500 7.500 12l7.500 7.500', right: 'M9 4.500l7.500 7.500L9 19.500', repost: 'M7 7.500h10.500a2 2 0 0 1 2 2V13M17 16.500H6.500a2 2 0 0 1-2-2V11M9.500 4.500l-3 3 3 3M14.500 13.500l3 3-3 3', link: 'M10 14a4 4 0 0 0 5.700 0l3.500-3.500a4 4 0 0 0-5.700-5.700L12 6.300M14 10a4 4 0 0 0-5.700 0l-3.500 3.500a4 4 0 0 0 5.700 5.700L12 17.700',
};
export function Icon({ n, fill }: { n: keyof typeof PATHS; fill?: boolean }) {
  return <svg className="i" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill={fill ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.250" strokeLinecap="round" strokeLinejoin="round"><path d={PATHS[n]} /></svg>;
}
export function Avatar({ who, size = 40 }: { who: Pick<Who, 'handle' | 'avatar'>; size?: number }) {
  const [bad, setBad] = useState(false);
  return <span className="av" style={{ width: size, height: size, fontSize: size * 0.42 }} aria-hidden="true">{who.avatar && !bad ? <img src={photoUrl(who.avatar)} alt="" onError={() => setBad(true)} /> : who.handle.slice(0, 1).toUpperCase()}</span>;
}
/** Les jours de suite au 10-10. */
export const Flames = ({ n }: { n: number }) => n > 0 ? <span className="flames" role="img" aria-label={n > 1 ? tr('{0} jours de suite au 10-10', n) : tr('Première flamme au 10-10')} title={n > 1 ? tr('{0} jours de suite au 10-10', n) : tr('Première flamme au 10-10')}><Icon n="flame" fill />{n}</span> : null;
/** Le pseudo, suivi du badge si c'est le compte officiel. */
export const At = ({ who }: { who: Pick<Who, 'id' | 'handle'> }) => <>@{who.handle}{official(who.id) && <svg className="tick" viewBox="0 0 24 24" role="img" aria-label={tr('Compte officiel')}><title>{tr('Compte officiel')}</title><circle cx="12" cy="12" r="11" /><path d="M7 12.400l3.400 3.400L17.200 9" /></svg>}</>;
export const By = ({ who, children, size }: { who: Who; children?: ReactNode; size?: number }) => <A className="by" href={`/m/${who.handle}`}><Avatar who={who} size={size} /><span><b><At who={who} /></b>{children && <small>{children}</small>}</span></A>;
/** Une photo publiée sans marque se range dans « horlogerie » : on n'affiche alors aucun nom. */
export const named = (p: Pick<Post, 'brand' | 'model'>) => p.brand !== 'horlogerie' || !!p.model;
export const alt = (p: Post, brand: string) => (official(p.author.id) && !named(p) ? tr('Photo de @{0}', p.author.handle) : `${named(p) ? `${brand} ${bare(brand, p.model)}`.trim() : tr('Montre')}, ${tr('photo de @{0}', p.author.handle)}`);

/** Le compteur affiché suit la bascule sans attendre le serveur. */
function useTally(kind: 'likes', post: Post) { const on = useApp().has(kind, post.id), [start] = useState({ on, n: post[kind] }); return [on, Math.max(0, start.n + (on === start.on ? 0 : on ? 1 : -1))] as const; }
/** Aimer : l'icône agit, le chiffre montre qui. */
function Tally({ kind, post, label, why, icon }: { kind: 'likes'; post: Post; label: string; why: string; icon: 'heart' }) {
  const { toggle, gate } = useApp(), [on, n] = useTally(kind, post), hit = useHit(on), [open, setOpen] = useState(false);
  const go = () => gate(why) && toggle(kind, post.id);
  return <span className="tally"><button type="button" className="act" data-k={kind} data-hit={hit > 0 && on} aria-pressed={on} aria-label={label} onClick={go}><span className="ico" key={hit}><Icon n={icon} fill={on} /></span></button>
    {n > 0 && <button type="button" className="act tot" aria-label={tr('Voir qui aime, {0}', n)} onClick={() => gate(tr('Créez un compte pour voir qui a réagi')) && setOpen(true)}><Roll n={n} /></button>}{open && <Reactors kind={kind} post={post.id} close={() => setOpen(false)} />}</span>;
}
export function Acts({ p, onComment }: { p: Post; onComment?: () => void }) {
  const { ready, me } = useApp();
  return <div className="acts" key={`${ready}${me?.id}${p.likes}`}>
    <Tally kind="likes" post={p} label={tr('J’aime')} why={tr('Créez un compte pour aimer cette photo')} icon="heart" />
    {onComment ? <button type="button" className="act" onClick={onComment} aria-label={tr('Commenter, {0}', p.comments)}><Icon n="chat" />{p.comments > 0 && <Roll n={p.comments} />}</button> : <A className="act" href={`/photo/${p.id}`} aria-label={tr('Commentaires, {0}', p.comments)}><Icon n="chat" />{p.comments > 0 && <Roll n={p.comments} />}</A>}
    <Share path={`/photo/${p.id}`} />
    <Save id={p.id} />
  </div>;
}
/** Le petit cœur d'un commentaire, à droite, avec son nombre. */
export function NoteHeart({ id, likes }: { id: string; likes: number }) {
  const { ready, me } = useApp(); return <HeartOf key={`${ready}${me?.id}${likes}`} id={id} likes={likes} />;
}
function HeartOf({ id, likes }: { id: string; likes: number }) {
  const { has, toggle, gate } = useApp(), on = has('comment_likes', id), [was] = useState(on), hit = useHit(on), n = Math.max(0, likes + (on === was ? 0 : on ? 1 : -1));
  return <button type="button" className="act heart" data-k="likes" data-hit={hit > 0 && on} aria-pressed={on} aria-label={tr('Aimer ce commentaire, {0}', n)} onClick={() => gate(tr('Créez un compte pour aimer ce commentaire')) && toggle('comment_likes', id)}><span className="ico" key={hit}><Icon n="heart" fill={on} /></span>{n > 0 && <Roll n={n} />}</button>;
}
/** Qui a aimé, dans une fenêtre. */
function Reactors({ kind, post, close }: { kind: 'likes'; post: string; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null), { me } = useApp(), q = useData(() => get<Who[]>(db.rpc('reactions', { kind, what: post })), []);
  useEffect(() => { ref.current?.showModal(); }, []);
  return <dialog ref={ref} className="folk" onClose={close} aria-labelledby="reac-t"><div className="between"><h2 id="reac-t">{tr('Ils aiment cette photo')}</h2><button type="button" onClick={() => ref.current?.close()} aria-label={tr('Fermer')}><Icon n="x" /></button></div>
    {!q.data ? <Wait slim error={q.error} /> : q.data.length ? <ul>{q.data.map((x) => <li key={x.id}><By who={x} size={44} />{x.id !== me?.id && <Follow slim kind="follows" id={x.id} />}</li>)}</ul> : <p className="mut">{tr('Personne pour l’instant.')}</p>}</dialog>;
}
/** Double appui : aimer, là où le doigt s'est posé. Chaque appui de plus fait partir un cœur de plus, sans jamais retirer le premier. */
export function useDouble(id: string) {
  const { me, has, toggle, gate } = useApp(), [pops, setPops] = useState<{ k: number; x: number; y: number; r: number }[]>([]), last = useRef(0);
  const onClick = (e: MouseEvent<HTMLElement>) => {
    const now = Date.now(), twice = now - last.current < 340; last.current = now; if (!twice || (e.target as HTMLElement).closest('button')) return; if (!gate(tr('Créez un compte pour aimer cette photo')) || !me) { last.current = 0; return; }
    const b = e.currentTarget.getBoundingClientRect(); buzz(16); setPops((l) => [...l.slice(-5), { k: now, x: e.clientX - b.left, y: e.clientY - b.top, r: Math.round(Math.random() * 28 - 14) }]); if (!has('likes', id)) toggle('likes', id);
  };
  return { onClick, pop: pops.map((p) => <span key={p.k} className="pop" aria-hidden="true" style={{ left: p.x, top: p.y, '--r': `${p.r}deg` } as CSSProperties} onAnimationEnd={(e) => e.target === e.currentTarget && setPops((l) => l.filter((x) => x.k !== p.k))}><Heart /></span>) };
}
const Edit = lazy(() => import('./edit'));
/** Les trois points : sur ses propres publications, et sur celles des comptes animés pour l'équipe. */
export function Dots({ p, saved, gone }: { p: Post; saved: (x: Partial<Post>) => void; gone: () => void }) {
  const { me } = useApp(), [on, setOn] = useState(false);
  if (!me || !(me.id === p.author.id || (me.team && house(p.author.id)))) return null;
  return <><button type="button" className="opts" aria-label={tr('Plus d’options')} aria-haspopup="dialog" onClick={() => setOn(true)}><Icon n="dots" /></button>{on && <Suspense fallback={null}><Edit p={p} close={() => setOn(false)} saved={saved} gone={gone} /></Suspense>}</>;
}
/** Une publication dans le fil : qui, la photo entière, les boutons, la légende, et de quoi commenter sans changer de page. */
export function Full({ p: was, first }: { p: Post; first?: boolean }) {
  const [fix, setFix] = useState<Partial<Post> | undefined>(() => amended(was.id)), [out, setOut] = useState(false), p = { ...was, ...fix };
  const { me, brandName, attempt } = useApp(), { pop, onClick } = useDouble(p.id), brand = brandName(p.brand), [said, setSaid] = useState<string[]>([]), [body, setBody] = useState(''), [busy, setBusy] = useState(false), n = p.comments + said.length, box = usePinch<HTMLElement>(); 
  const send = async (e: FormEvent) => { e.preventDefault(); const t = body.trim(); if (!t || busy) return; setBusy(true); if (await attempt(() => get(db.from('comments').insert({ post: p.id, body: t })))) { setSaid([...said, t]); setBody(''); offer('mot'); } setBusy(false); };
  if (out) return null;
  return (
    <article className="full">
      <header><A className="by" href={`/m/${p.author.handle}`}><Avatar who={p.author} size={42} /><span><b><At who={p.author} /></b><small>{ago(p.created_at)}</small></span></A><span className="row-d"><Follow slim kind="follows" id={p.author.id} /><Dots p={p} saved={setFix} gone={() => setOut(true)} /></span></header>
      <figure ref={box} onClick={onClick}><Slides hero={p.id} list={slides(p)} label={alt(p, brand)} shape={Math.min(1.25, ratio(p))} first={first} />{pop}</figure>
      <Acts p={{ ...p, comments: n }} />
      <div className="cap">{named(p) && <h2><A href={`/salons/${p.brand}`}>{brand}</A> <A className="mod" href={`/photo/${p.id}`}>{bare(brand, p.model)}</A></h2>}{p.caption && <Said kind="posts" id={p.id} field="caption" text={p.caption} by={p.author.id} before={<><A href={`/m/${p.author.handle}`}><b><At who={p.author} /></b></A> </>} />}
        {n > 0 && <A className="all" href={`/photo/${p.id}`}>{n > 1 ? tr('Voir les {0} commentaires', n) : tr('Voir le commentaire')}</A>}
        {said.map((t, i) => <p key={i} className="body born"><b>@{me?.handle}</b> {t}</p>)}
        {me && <form className="say" onSubmit={send}><Avatar who={me} size={28} /><input value={body} maxLength={1000} onChange={(e) => setBody(e.target.value)} placeholder={tr('Ajouter un commentaire')} aria-label={tr('Ajouter un commentaire')} />{body.trim() && <button disabled={busy}>{tr('Publier')}</button>}</form>}</div>
    </article>
  );
}
/** Partager un lien : la feuille de partage du téléphone, sinon la copie. */
export function Share({ path, children }: { path: string; children?: ReactNode }) {
  const { toast } = useApp(), url = location.origin + path;
  return <button type="button" className="act" aria-label={tr('Partager')} onClick={async () => { try { if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ url }); else { await navigator.clipboard.writeText(url); toast(tr('Lien copié.')); } } catch (e) { if ((e as Error).name !== 'AbortError') toast(url); } }}><Icon n="link" />{children}</button>;
}
/** Voter pour ou contre, avec le score entre les deux. */
export function Vote(p: { kind: Ballot; id: string; n: number }) { const { ready, me } = useApp(); return <Arrows key={`${ready}${me?.id}${p.n}`} {...p} />; }
function Arrows({ kind, id, n }: { kind: Ballot; id: string; n: number }) {
  const { vote, cast, gate } = useApp(), v = vote(kind, id), [start] = useState(v), score = n - start + v, go = (x: 1 | -1) => { if (!gate(tr('Créez un compte pour voter'))) return; if (v !== x) buzz(); setHit(x); cast(kind, id, x); }, [hit, setHit] = useState(0);
  return <div className="vote" data-v={v} data-hit={hit === v ? v : 0} role="group" aria-label={tr('Voter')}><button type="button" aria-label={tr('Pour')} aria-pressed={v === 1} onClick={() => go(1)}><Icon n="up" /></button><b aria-label={plural(score, 'point')}><Roll n={score} /></b><button type="button" aria-label={tr('Contre')} aria-pressed={v === -1} onClick={() => go(-1)}><Icon n="down" /></button></div>;
}
export function Save({ id }: { id: string }) {
  const { has, toggle, gate } = useApp(), on = has('saves', id), hit = useHit(on);
  return <button type="button" className="act" data-k="saves" data-hit={hit > 0 && on} aria-pressed={on} aria-label={tr('Enregistrer')} onClick={() => gate(tr('Créez un compte pour garder cette photo')) && toggle('saves', id)}><Icon n="save" fill={on} /></button>;
}
export function Follow({ kind, id, onChange, slim, back }: { slim?: boolean; back?: boolean; kind: 'follows' | 'brand_follows'; id: string; onChange?: (n: number) => void }) {
  const { me, has, toggle, gate } = useApp(), on = has(kind, id), asked = kind === 'follows' && has('follow_requests', id), hit = useHit(on);
  if (me?.id === id) return null;
  if (asked) return <button type="button" className={slim ? 'sub' : 'btn line'} title={tr('Annuler la demande')} aria-label={tr('Demande envoyée. Toucher pour l’annuler.')} onClick={() => toggle('follow_requests', id)}>{tr('Demandé')}</button>;
  return <button type="button" className={slim ? 'sub' : on ? 'btn line' : 'btn'} aria-pressed={on} data-hit={hit > 0 && on} onClick={async () => { if (!gate(kind === 'follows' ? tr('Créez un compte pour vous abonner à ce membre') : tr('Créez un compte pour vous abonner à ce salon'))) return; const n = await toggle(kind, id); onChange?.(n); }}>{on ? tr('Abonné') : back ? tr('S’abonner en retour') : tr('S’abonner')}</button>;
}
export function Report({ kind, id, path, label = tr('Signaler') }: { kind: string; id: string; path?: string; label?: string }) {
  const { gate, attempt } = useApp(), ref = useRef<HTMLDialogElement>(null);
  return <>
    <button type="button" className="text" onClick={() => gate(tr('Créez un compte pour signaler un contenu')) && ref.current?.showModal()}>{label}</button>
    <dialog ref={ref} aria-label={tr('Signaler')}>
      <form onSubmit={async (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const f = e.currentTarget, reason = String(new FormData(f).get('reason'));
        if (await attempt(() => get(db.from('reports').insert({ kind, target: id, path: path ?? location.pathname, reason })), tr('Merci. L’équipe va regarder.'))) { f.reset(); ref.current?.close(); } }}>
        <h2>{tr('Signaler')}</h2>
        <label>{tr('Que se passe-t-il ?')}<textarea name="reason" required minLength={3} maxLength={500} rows={4} placeholder={tr('Photo volée, contrefaçon, propos déplacés…')} /></label>
        <button className="btn">{tr('Envoyer')}</button><button type="button" className="text" onClick={() => ref.current?.close()}>{tr('Annuler')}</button>
      </form>
    </dialog>
  </>;
}
/** Suppression en deux temps, sans fenêtre du navigateur. */
export function Remove({ what = tr('Supprimer'), yes = tr('Oui, supprimer'), done = tr('Supprimé.'), big, run }: { what?: string; yes?: string; done?: string; big?: boolean; run: () => Promise<unknown> }) {
  const [sure, setSure] = useState(false), { attempt } = useApp();
  return sure ? <span className="sure"><button type="button" className="text warn" onClick={() => attempt(run, done)}>{yes}</button><button type="button" className="text" onClick={() => setSure(false)}>{tr('Annuler')}</button></span>
    : <button type="button" className={big ? 'btn go' : 'text'} onClick={() => setSure(true)}>{what}</button>;
}
/** Des photos de membres en petit, chacune signée en bas à droite. */
export function Mosaic({ list }: { list: Post[] }) {
  const { brandName } = useApp(); if (!list.length) return null;
  return <ul className="mosaic" aria-label={tr('Photos des membres')}>{list.map((p) => <li key={p.id}><A href={`/photo/${p.id}`}><img {...soft} data-hero={p.id} src={photoUrl(p.photo)} alt={alt(p, brandName(p.brand))} loading="lazy" decoding="async" /><i className="sig"><At who={p.author} /></i></A></li>)}</ul>;
}
/** Une publication en vignette, dans une mosaïque. */
export function Card({ p }: { p: Post }) {
  const { brandName } = useApp(), brand = brandName(p.brand);
  return <article className="card"><A href={`/photo/${p.id}`}><img {...soft} data-hero={p.id} src={photoUrl(p.photo)} alt={alt(p, brand)} style={{ aspectRatio: `1 / ${ratio(p)}` }} loading="lazy" decoding="async" />{p.more.length > 0 && <span className="many"><Icon n="stack" /></span>}<i className="sig"><At who={p.author} /></i><span className="over"><span>{named(p) && <b>{brand} {p.model}</b>}@{p.author.handle}</span><span><Icon n="heart" fill />{p.likes}<Icon n="chat" fill />{p.comments}</span></span></A></article>;
}
const PAGE = 24;
/** Mosaïque qui se prolonge quand on descend. « query » rend une page de photos plus anciennes que la date donnée. */
export function Feed({ query, k, empty, big, even, signed, fresh = 0 }: { fresh?: number; even?: boolean; signed?: boolean; query: (before: string | null, n: number) => Promise<Post[]>; k: string; empty: ReactNode; big?: boolean }) {
  const at = () => location.pathname + location.search + '#' + k, [kept] = useState(() => (nav.back ? feedOf(at()) : undefined)), held = useRef(kept ? k : undefined), was = useRef(k);
  const [posts, setPosts] = useState<Post[]>(kept?.posts ?? []), [state, setState] = useState<'load' | 'more' | 'end' | 'error'>(kept?.state ?? 'load'), [n, setN] = useState(1);
  const box = useRef<HTMLDivElement>(null), end = useRef<HTMLDivElement>(null), run = useRef(0), { list } = useApp();
  const more = async (from: Post[], id: number) => {
    setState('load');
    try { const r = await query(from.at(-1)?.at ?? from.at(-1)?.created_at ?? null, PAGE); if (id !== run.current) return; const seen = new Set(from.map((p) => p.id)); setPosts([...from, ...r.filter((p) => !seen.has(p.id))]); setState(r.length < PAGE ? 'end' : 'more'); }
    catch { if (id === run.current) setState('error'); }
  };
  useEffect(() => { // une nouvelle liste repart de zéro ; un fil actualisé garde ses photos à l'écran en attendant
    const id = ++run.current, stop = () => { run.current++; }; if (held.current === k && !fresh) return stop; held.current = undefined; if (was.current !== k) { was.current = k; setPosts([]); } more([], id); return stop;
  }, [k, fresh]); // eslint-disable-line
  useEffect(() => { if (state === 'more' || state === 'end') keepFeed(at(), posts, state); }, [posts, state]); // eslint-disable-line
  useEffect(() => { const o = new ResizeObserver(([e]) => { const w = e.contentRect.width; setN(big ? 1 : even ? 3 : w < 700 ? 2 : w < 1250 ? 3 : 4); }); o.observe(box.current!); return () => o.disconnect(); }, []);
  useEffect(() => { if (state !== 'more') return; const o = new IntersectionObserver(([e]) => e.isIntersecting && more(posts, run.current), { rootMargin: '800px' }); o.observe(end.current!); return () => o.disconnect(); }, [state, posts]); // eslint-disable-line
  const blocked = list('blocks').join(), cols = useMemo(() => { const l = posts.filter((p) => !blocked.includes(p.author.id)); return even ? [l] : columns(l, n); }, [posts, n, blocked, even]);
  return <>
    <div ref={box} data-signed={signed} className={big ? 'stream' : even ? 'feed even' : 'feed'} style={{ gridTemplateColumns: big ? undefined : `repeat(${n}, minmax(0, 1fr))` }}>{big ? cols.flat().map((p, i) => <Full key={p.id} p={p} first={i < 2} />) : even ? cols[0].map((p) => <Card key={p.id} p={p} />) : cols.map((c, i) => <div key={i}>{c.map((p) => <Card key={p.id} p={p} />)}</div>)}</div>
    <div ref={end} />
    {state === 'load' && (posts.length ? <Sweep more /> : <Ghost kind={big ? 'stream' : 'grid'} />)}
    {state === 'error' && <p className="wait">{tr('Les photos n’ont pas pu être chargées.')}{' '}<button type="button" className="text" onClick={() => more(posts, run.current)}>{tr('Réessayer')}</button></p>}
    {state === 'end' && !posts.length && <div className="empty">{empty}</div>}
  </>;
}
/** La place des photos ou des sujets, le temps qu'ils arrivent. */
export const Ghost = ({ kind }: { kind: 'stream' | 'grid' | 'rows' }) => <div className="ghost" data-kind={kind} role="status" aria-label={tr('Chargement')}>{Array.from({ length: kind === 'stream' ? 2 : kind === 'rows' ? 5 : 9 }, (_, i) => <i key={i}><b /><b /><b /></i>)}</div>;
/** Attente : un trait doré, en haut de l'écran, ou sous la liste quand la suite arrive. */
export const Sweep = ({ more }: { more?: boolean }) => <p className={more ? 'sweep more' : 'sweep'} role="status" aria-label={tr('Chargement')}><i /></p>;
export const Wait = ({ error, slim }: { error?: string; slim?: boolean }) => (error ? slim ? <p className="wait" role="alert">{error}{' '}<button type="button" className="text" onClick={() => location.reload()}>{tr('Recharger')}</button></p> : <Broken title={tr('La page n’a pas pu se charger')} text={error}><Again /></Broken> : <Sweep />);
/** Une montre au verre brisé, pour tout ce qui ne marche pas : page introuvable, page arrêtée, chargement manqué. Toujours une sortie. */
export const Broken = ({ title, text, code, children }: { title: string; text: string; code?: string; children: ReactNode }) => <div className="broken page" role={code ? undefined : 'alert'}><img src="/marque/verre-brise.webp" width={900} height={900} alt="" /><div>{code && <b>{code}</b>}<h1>{title}</h1><p>{text}</p><div className="do">{children}</div></div></div>;
export const Again = () => <><button type="button" className="btn" onClick={() => location.reload()}>{tr('Recharger')}</button><a className="btn line" href="/">{tr('Revenir au fil')}</a></>;
export const Missing = ({ what = tr('Cette page') }: { what?: string }) => { useHead(tr('Page introuvable | 10-10'), undefined, true); return <Broken code="404" title={tr('{0} n’existe pas', what)} text={tr('Le lien est peut-être ancien, ou le contenu a été retiré.')}><A className="btn" href="/">{tr('Revenir au fil')}</A><A className="btn line" href="/explorer">{tr('Explorer')}</A></Broken>; };
export const Count = ({ n, one, many }: { n: number; one: string; many?: string }) => (n ? <span className="count">{plural(n, one, many)}</span> : null);
export function BrandSelect({ value }: { value?: string }) {
  const brands = useApp().brands.filter((b) => b.salon), last = ['horlogerie', 'vintage', 'autres'];
  return <select id="f-brand" name="brand" required defaultValue={value ?? ''} key={brands.length}><option value="" disabled>{tr('Choisir…')}</option>{brands.filter((b) => !last.includes(b.slug)).map((b) => <option key={b.slug} value={b.slug}>{b.name}</option>)}<optgroup label={tr('Hors marque')}>{brands.filter((b) => last.includes(b.slug)).map((b) => <option key={b.slug} value={b.slug}>{b.name}</option>)}</optgroup></select>;
}

/* La traduction vient du site, sinon de l'appareil (Chrome sur ordinateur sait traduire seul). */
interface OnDevice { create: (o: { sourceLanguage: string; targetLanguage: string }) => Promise<{ translate: (t: string) => Promise<string> }> }
const device = () => (window as { Translator?: OnDevice }).Translator;
let able: Promise<boolean> | undefined;
/** Déjà traduit pendant cette visite : revenir en arrière ne redemande rien. La fin de l'adresse change si le texte est modifié. */
const done = new Map<string, Promise<Record<string, string> | null>>(), mark32 = (s: string) => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 + s.charCodeAt(i)) >>> 0; return h.toString(36); };
const robot = /bot|crawl|spider|slurp|facebookexternalhit|preview/i.test(navigator.userAgent);
const canSay = () => (able ??= fetch('/api/traduire?etat').then(async (r) => r.ok && (await r.json()).ok === true).catch(() => false));
async function say<T extends Record<string, string>>(kind: string, id: string, own: T, to: string): Promise<T> {
  if (await canSay()) { const u = `/api/traduire?kind=${kind}&id=${id}&to=${to}&v=${mark32(Object.values(own).join('\n'))}`, p = done.get(u) ?? fetch(u).then((r) => (r.ok ? r.json() : null)).catch(() => null); done.set(u, p); const t = await p; if (t) return t as T; done.delete(u); }
  const from = guess(Object.values(own).join(' ')), d = device(); if (!d || from.length !== 2) throw new Error();
  const t = await d.create({ sourceLanguage: from, targetLanguage: to }); return Object.fromEntries(await Promise.all(Object.entries(own).map(async ([k, v]) => [k, v && (await t.translate(v))]))) as T;
}
/** Un texte écrit dans une autre langue se traduit tout seul en approchant de l'écran ; « Voir l'original » dessous. Si la langue est incertaine, ou si le texte est le sien, on propose seulement « Traduire ». */
export function useSay<T extends Record<string, string>>(kind: 'threads' | 'replies' | 'comments' | 'posts', id: string, own: T, by?: string) {
  const { lang, toast, me } = useApp(), [got, setGot] = useState<{ to: string; t: T }>(), [on, setOn] = useState(false), [busy, setBusy] = useState(false), there = on && got?.to === lang;
  const hand = useRef(false), at = useRef<HTMLButtonElement>(null);
  const flip = async (auto = false) => {
    if (!auto) { hand.current = true; if (there) return setOn(false); } if (got?.to === lang) return setOn(true); if (busy) return; setBusy(true);
    try { setGot({ to: lang, t: await say(kind, id, own, lang) }); setOn(true); } catch { if (!auto) toast(tr('Traduction impossible pour l’instant. Réessayez plus tard.')); } setBusy(false);
  };
  const text = there ? { ...own, ...got!.t } : own, need = foreign(Object.values(own).join(' '), lang), [ready, setReady] = useState(false);
  useEffect(() => { if (!need) return; if (device()) return setReady(true); let live = true; canSay().then((y) => { if (live) setReady(y); }); return () => { live = false; }; }, [need]);
  const all = Object.values(own).join(' '), auto = need && ready && !robot && guess(all) !== '' && !(by && me?.id === by);
  useEffect(() => { const el = at.current; if (!auto || !el || hand.current) return; let o: IntersectionObserver | undefined, live = true; canSay().then((y) => { if (!y || !live) return; o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { o?.disconnect(); if (!hand.current) flip(true); } }, { rootMargin: '900px 0px' }); o.observe(el); }); return () => { live = false; o?.disconnect(); }; }, [auto, lang, all]);
  return { text, button: need && ready && <button ref={at} type="button" className="text say" aria-busy={busy} onClick={() => flip()}>{busy ? tr('Traduction…') : there ? tr('Voir l’original') : tr('Traduire')}</button> };
}
/** Le titre ou le début d'un sujet, dans une liste : traduit tout seul en approchant de l'écran, sans bouton. L'original est sur la page du sujet. */
export function Heard({ t, part }: { t: Thread; part: 'title' | 'body' }) {
  const { lang, me } = useApp(), at = useRef<HTMLSpanElement>(null), [got, setGot] = useState<{ to: string; s: string }>(), { id, title, body } = t, all = `${title} ${body}`, l = guess(all), auto = !robot && !!l && l !== lang && t.author?.id !== me?.id;
  useEffect(() => { if (!auto) return; let live = true; const o = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; o.disconnect(); canSay().then((y) => (y ? say('threads', id, { title, body }, lang) : null)).then((x) => { if (live && x?.[part]) setGot({ to: lang, s: x[part] }); }).catch(() => {}); }, { rootMargin: '900px 0px' }); o.observe(at.current!); return () => { live = false; o.disconnect(); }; }, [auto, lang, id, title, body, part]);
  return <span ref={at}>{part === 'body' ? <Words t={auto && got?.to === lang ? got.s : t.body} /> : fr(auto && got?.to === lang ? got.s : t.title)}</span>;
}
/** Un texte de membre et son bouton, quand il n'y a pas d'autre rangée d'actions. */
export const Said = ({ kind, id, field, text, by, before }: { kind: 'comments' | 'posts'; id: string; field: string; text: string; by?: string; before?: ReactNode }) => { const s = useSay(kind, id, { [field]: text }, by); return <><p className="body">{before}<Words t={s.text[field]} /></p>{s.button}</>; };
