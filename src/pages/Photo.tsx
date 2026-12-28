import { Suspense, lazy, useRef, useState, type FormEvent } from 'react';
import { A, go, useApp, useData, useHead } from '../lib/app';
import { POST, WHO, db, get, slides, type Note, type Post } from '../lib/db';
import { forget, known } from '../lib/keep';
import { ago, plural } from '../lib/util';
import { Loupe, usePinch } from '../motion';
import { Acts, By, Follow, Icon, Missing, Remove, Report, Wait, alt, named, useDouble, Said } from '../ui';
import { Slides } from '../pics';
import { tr } from '../lib/i18n';

const Voice = lazy(() => import('../as').then((m) => ({ default: m.Voice })));
const AsOne = lazy(() => import('../as').then((m) => ({ default: m.AsOne })));

export function PhotoPage({ id }: { id: string }) {
  const { me, brandName, gate, attempt, list } = useApp(), [body, setBody] = useState(''), [sending, setSending] = useState(false), [voice, setVoice] = useState(''), { pop, onClick } = useDouble(id), box = usePinch<HTMLElement>(), [loupe, setLoupe] = useState(false), born = useRef('');
  const q = useData(() => Promise.all([get<Post | null>(db.from('posts').select(POST).eq('id', id).maybeSingle()), get<Note[]>(db.from('comments').select(`id,body,created_at,author:profiles!author(${WHO})`).eq('post', id).order('created_at').limit(300))]), [id]);
  const post = q.data ? q.data[0] : known(id); useHead(post ? `${alt(post, brandName(post.brand))} | 10-10` : undefined, post?.caption || undefined);
  if (!post) return q.data ? <Missing what={tr('Cette photo')} /> : <Wait error={q.error} />;
  const p = post, notes = q.data?.[1] ?? [];
  const team = me?.team, blocked = list('blocks');
  const send = async (e: FormEvent) => { e.preventDefault(); if (sending || !gate(tr('Créez un compte pour commenter')) || !body.trim()) return; setSending(true); if (await attempt(async () => { born.current = voice ? await get<string>(db.rpc('comment_as', { who: voice, what: id, say: body.trim() })) : (await get<{ id: string }>(db.from('comments').insert({ post: id, body: body.trim() }).select('id').single())).id; })) { setBody(''); await q.load(); } setSending(false); };
  const answer = (h: string) => { if (!gate(tr('Créez un compte pour commenter'))) return; setBody((b) => (b.includes(`@${h}`) ? b : `@${h} ${b}`)); const el = document.getElementById('c-body') as HTMLTextAreaElement | null; el?.focus(); };
  const remove = async () => { await get(db.from('posts').delete().eq('id', id)); forget(id); await db.storage.from('photos').remove(slides(p).map((x) => x.p)); go(`/m/${p.author.handle}`); };
  return (
    <div className="photo">
      <figure ref={box} onClick={onClick} data-loupe={loupe}><Slides hero={id} list={slides(p)} label={alt(p, brandName(p.brand))} first />{pop}{loupe && <Loupe box={box} />}<button type="button" className="lens" aria-pressed={loupe} onClick={() => setLoupe(!loupe)}><Icon n="find" />{tr('Loupe')}</button></figure>
      <div className="info">
        <div className="between"><By who={p.author}>{ago(p.created_at)}</By><Follow kind="follows" id={p.author.id} /></div>
        {named(p) ? <h1><A href={`/salons/${p.brand}`}>{brandName(p.brand)}</A> {p.model}</h1> : <h1 className="skip">{tr('Photo de @{0}', p.author.handle)}</h1>}
        {p.own && <A className="text inline" href={`/montre/${p.own.id}`}><Icon n="watch" />{tr('Voir la montre dans la collection de @{0}', p.author.handle)}</A>}
        {p.caption && <Said kind="posts" id={p.id} field="caption" text={p.caption} by={p.author.id} />}
        {p.credit && !/Unsplash$/.test(p.credit) && <p className="mut">{tr('Photo : {0}', p.credit)}</p>}
        <Acts p={p} onComment={() => (me ? document.getElementById('c-body')?.focus() : gate(tr('Créez un compte pour commenter')))} />
        <h2>{notes.length ? plural(notes.length, 'commentaire') : q.data ? tr('Aucun commentaire') : p.comments ? plural(p.comments, 'commentaire') : tr('Commentaires')}</h2>
        {q.error && <p className="mut" role="alert">{q.error}</p>}
        <ul className="notes">{notes.filter((n) => !blocked.includes(n.author.id)).map((n) => <li key={n.id} data-born={n.id === born.current}><By who={n.author}>{ago(n.created_at)}</By><Said kind="comments" id={n.id} field="body" text={n.body} by={n.author.id} />{me?.id !== n.author.id && <button type="button" className="text answer" onClick={() => answer(n.author.handle)}>{tr('Répondre')}</button>}{me?.id === n.author.id || team ? <Remove run={async () => { await get(db.from('comments').delete().eq('id', n.id)); await q.load(); }} /> : <Report kind="comments" id={n.id} />}</li>)}</ul>
        <form className="write" onSubmit={send}>{team && <Suspense fallback={null}><Voice value={voice} pick={setVoice} /></Suspense>}<textarea id="c-body" aria-label={tr('Votre commentaire')} value={body} maxLength={1000} rows={2} placeholder={notes.length ? tr('Votre commentaire') : tr('Lancez la conversation')} onChange={(e) => setBody(e.target.value)} onFocus={(e) => { if (!me) { e.target.blur(); gate(tr('Créez un compte pour commenter')); } }} /><button className="btn" disabled={sending}>{tr('Envoyer')}</button></form>
        {team && <Suspense fallback={null}><AsOne post={id} load={q.load} /></Suspense>}
        <p className="tools">{me?.id === p.author.id || team ? <Remove what={tr('Supprimer la photo')} run={remove} /> : <Report kind="posts" id={id} />}</p>
      </div>
    </div>
  );
}
