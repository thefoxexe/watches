import { Suspense, lazy, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { flushSync } from 'react-dom';
import { A, go, useApp, useData, useHead } from '../lib/app';
import { Invite } from '../join';
import { POST, WHO, db, get, house, slides, type Note, type Post } from '../lib/db';
import { aimed, land } from '../lib/nav';
import { amended, forget, known, offer } from '../lib/keep';
import { bare, ago, plural } from '../lib/util';
import { Loupe, usePinch } from '../motion';
import { Acts, By, Dots, Follow, NoteHeart, Icon, Missing, Remove, Report, Wait, alt, named, useDouble, Said } from '../ui';
import { Slides } from '../pics';
import { tr } from '../lib/i18n';

const Voice = lazy(() => import('../as').then((m) => ({ default: m.Voice })));
const AsOne = lazy(() => import('../as').then((m) => ({ default: m.AsOne })));

export function PhotoPage({ id }: { id: string }) {
  const { me, brandName, gate, attempt, list } = useApp(), { toast } = useApp(), [body, setBody] = useState(''), [sending, setSending] = useState(false), [voice, setVoice] = useState(''), [at, setAt] = useState(''), { pop, onClick } = useDouble(id), box = usePinch<HTMLElement>(), [loupe, setLoupe] = useState(false), born = useRef(''), goal = useMemo(aimed, [id]), [to, setTo] = useState<Note | null>(null), [fix, setFix] = useState<{ id: string } & Partial<Post>>();
  const q = useData(() => Promise.all([get<Post | null>(db.from('posts').select(POST).eq('id', id).maybeSingle()), get<Note[]>(db.from('comments').select(`id,body,parent,likes,created_at,author:profiles!author(${WHO})`).eq('post', id).order('created_at').limit(300))]), [id]);
  const ready = !!q.data; useEffect(() => { if (ready && goal) land(goal); }, [ready, goal]);
  const raw = q.data ? q.data[0] : known(id), post = raw && { ...raw, ...(q.data ? undefined : amended(id)), ...(fix?.id === id ? fix : undefined) }; useHead(post ? `${alt(post, brandName(post.brand))} | 10-10` : undefined, post?.caption || undefined);
  if (!post) return q.data ? <Missing what={tr('Cette photo')} /> : <Wait error={q.error} />;
  const p = post, notes = q.data?.[1] ?? [];
  const team = me?.team, blocked = list('blocks');
  const send = async (e: FormEvent) => { e.preventDefault(); if (sending || !gate(tr('Créez un compte pour commenter')) || !body.trim()) return; setSending(true); const plan = voice && at; if (await attempt(async () => { if (plan) { await (await import('../as')).later({ who: voice, post: id, parent: to?.id, say: body, at }); return; } born.current = voice ? await get<string>(db.rpc('comment_as', { who: voice, what: id, say: body.trim(), parent: to?.id ?? null })) : (await get<{ id: string }>(db.from('comments').insert({ post: id, body: body.trim(), parent: to?.id ?? null }).select('id').single())).id; })) { setBody(''); setTo(null); if (plan) { setAt(''); toast('Commentaire prévu. Il est dans « Mes comptes ».'); } else { if (!voice) offer('mot'); await q.load(); } } setSending(false); };
  // Une réponse se range sous le premier commentaire du fil ; à quelqu'un d'autre que son auteur, on garde le @pseudo.
  const shown = notes.filter((n) => !blocked.includes(n.author.id)), by = new Map(shown.map((n) => [n.id, n])), root = (n: Note): Note => { const u = n.parent ? by.get(n.parent) : undefined; return u ? root(u) : n; };
  const answer = (n: Note) => { if (!gate(tr('Créez un compte pour commenter'))) return; flushSync(() => { setTo(n); setBody(root(n) === n ? '' : `@${n.author.handle} `); }); const el = document.getElementById('c-body') as HTMLTextAreaElement | null; el?.focus(); el?.setSelectionRange(el.value.length, el.value.length); };
  const remove = async () => { await get(db.from('posts').delete().eq('id', id)); forget(id); await db.storage.from('photos').remove(slides(p).map((x) => x.p)); go(`/m/${p.author.handle}`); };
  const note = (n: Note) => <><By who={n.author}>{ago(n.created_at)}</By><NoteHeart id={n.id} likes={n.likes ?? 0} /><Said kind="comments" id={n.id} field="body" text={n.body} by={n.author.id} /><button type="button" className="text answer" onClick={() => answer(n)}>{tr('Répondre')}</button>{me?.id === n.author.id || team ? <Remove run={async () => { await get(db.from('comments').delete().eq('id', n.id)); if (to && (to.id === n.id || root(to).id === n.id)) setTo(null); await q.load(); }} /> : <Report kind="comments" id={n.id} />}</>;
  const form = <form className="write" onSubmit={send}>{to && <p className="to">{tr('Réponse à @{0}', to.author.handle)}<button type="button" className="text" onClick={() => { setTo(null); setBody(''); }}>{tr('Annuler')}</button></p>}{team && <Suspense fallback={null}><Voice value={voice} pick={setVoice} at={at} setAt={setAt} /></Suspense>}<textarea id="c-body" aria-label={to ? tr('Votre réponse') : tr('Votre commentaire')} value={body} maxLength={1000} rows={2} placeholder={to ? tr('Votre réponse') : notes.length ? tr('Votre commentaire') : tr('Lancez la conversation')} onChange={(e) => setBody(e.target.value)} onFocus={(e) => { if (!me) { e.target.blur(); gate(tr('Créez un compte pour commenter')); } }} /><button className="btn" disabled={sending}>{voice && at ? 'Prévoir' : tr('Envoyer')}</button></form>;
  return (
    <div className="photo">
      <figure ref={box} onClick={onClick} data-loupe={loupe}><Slides hero={id} list={slides(p)} label={alt(p, brandName(p.brand))} first />{pop}{loupe && <Loupe box={box} />}<button type="button" className="lens" aria-pressed={loupe} onClick={() => setLoupe(!loupe)}><Icon n="find" />{tr('Loupe')}</button></figure>
      <div className="info">
        <div className="between"><By who={p.author}>{ago(p.created_at)}</By><span className="row-d"><Follow kind="follows" id={p.author.id} /><Dots p={p} saved={(x) => setFix({ id, ...x })} gone={() => go(`/m/${p.author.handle}`)} /></span></div>
        {named(p) ? <h1><A href={`/salons/${p.brand}`}>{brandName(p.brand)}</A> {bare(brandName(p.brand), p.model)}</h1> : <h1 className="skip">{tr('Photo de @{0}', p.author.handle)}</h1>}
        {p.own && <A className="text inline" href={`/montre/${p.own.id}`}><Icon n="watch" />{tr('Voir la montre dans la collection de @{0}', p.author.handle)}</A>}
        {p.caption && <Said kind="posts" id={p.id} field="caption" text={p.caption} by={p.author.id} />}
        {p.credit && !/Unsplash$/.test(p.credit) && <p className="mut">{tr('Photo : {0}', p.credit)}</p>}
        <Acts p={p} onComment={() => (me ? document.getElementById('c-body')?.focus() : gate(tr('Créez un compte pour commenter')))} />
        <h2>{notes.length ? plural(notes.length, 'commentaire') : q.data ? tr('Aucun commentaire') : p.comments ? plural(p.comments, 'commentaire') : tr('Commentaires')}</h2>
        {q.error && <p className="mut" role="alert">{q.error}</p>}
        <ul className="notes">{shown.filter((n) => root(n) === n).map((n) => { const under = shown.filter((x) => x !== n && root(x) === n); return <li key={n.id} data-note={n.id} data-born={n.id === (born.current || goal)}>{note(n)}{(under.length > 0 || (to && root(to) === n)) && <ul className="under">{under.map((x) => <li key={x.id} data-note={x.id} data-born={x.id === (born.current || goal)}>{note(x)}</li>)}{to && root(to) === n && <li key="form">{form}</li>}</ul>}</li>; })}</ul>
        {!to && form}
        {team && <Suspense fallback={null}><AsOne post={id} load={q.load} /></Suspense>}
        <Invite />
        <p className="tools">{me?.id === p.author.id || (team && house(p.author.id)) ? null : team ? <Remove what={tr('Supprimer la photo')} run={remove} /> : <Report kind="posts" id={id} />}</p>
      </div>
    </div>
  );
}
