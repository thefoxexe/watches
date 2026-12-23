import { useState, type FormEvent } from 'react';
import { A, go, useApp, useData, useHead } from '../lib/app';
import { POST, WHO, db, get, slides, type Note, type Post } from '../lib/db';
import { ago, plural } from '../lib/util';
import { Acts, By, Follow, Icon, Missing, Remove, Report, Wait, alt, useDouble } from '../ui';
import { Slides } from '../pics';

export function PhotoPage({ id }: { id: string }) {
  const { me, brandName, gate, attempt, list } = useApp(), [body, setBody] = useState(''), [sending, setSending] = useState(false), { pop, onClick } = useDouble(id);
  const q = useData(() => Promise.all([get<Post | null>(db.from('posts').select(POST).eq('id', id).maybeSingle()), get<Note[]>(db.from('comments').select(`id,body,created_at,author:profiles!author(${WHO})`).eq('post', id).order('created_at').limit(300))]), [id]);
  const post = q.data?.[0]; useHead(post ? `${[brandName(post.brand), post.model].filter(Boolean).join(' ')}, photo de @${post.author.handle} | 10-10` : undefined, post?.caption || undefined);
  if (!q.data) return <Wait error={q.error} />;
  const [p, notes] = q.data; if (!p) return <Missing what="Cette photo" />;
  const team = me?.role === 'equipe', blocked = list('blocks');
  const send = async (e: FormEvent) => { e.preventDefault(); if (sending || !gate('Créez un compte pour commenter') || !body.trim()) return; setSending(true); if (await attempt(() => get(db.from('comments').insert({ post: id, body: body.trim() })))) { setBody(''); await q.load(); } setSending(false); };
  const remove = async () => { await get(db.from('posts').delete().eq('id', id)); await db.storage.from('photos').remove(slides(p).map((x) => x.p)); go(`/m/${p.author.handle}`); };
  return (
    <div className="photo">
      <figure onClick={onClick}><Slides list={slides(p)} label={alt(p, brandName(p.brand))} first />{pop}</figure>
      <div className="info">
        <div className="between"><By who={p.author}>{ago(p.created_at)}</By><Follow kind="follows" id={p.author.id} /></div>
        <h1><A href={`/salons/${p.brand}`}>{brandName(p.brand)}</A> {p.model}</h1>
        {p.own && <A className="text inline" href={`/montre/${p.own.id}`}><Icon n="watch" />Voir la montre dans la collection de @{p.author.handle}</A>}
        {p.caption && <p className="body">{p.caption}</p>}
        {p.credit && <p className="mut">Photo : {p.credit}</p>}
        <Acts p={p} onComment={() => (me ? document.getElementById('c-body')?.focus() : gate('Créez un compte pour commenter'))} />
        <h2>{notes.length ? plural(notes.length, 'commentaire') : 'Aucun commentaire'}</h2>
        <ul className="notes">{notes.filter((n) => !blocked.includes(n.author.id)).map((n) => <li key={n.id}><By who={n.author}>{ago(n.created_at)}</By><p className="body">{n.body}</p>{me?.id === n.author.id || team ? <Remove run={async () => { await get(db.from('comments').delete().eq('id', n.id)); await q.load(); }} /> : <Report kind="comments" id={n.id} />}</li>)}</ul>
        <form className="write" onSubmit={send}><textarea id="c-body" aria-label="Votre commentaire" value={body} maxLength={1000} rows={2} placeholder={notes.length ? 'Votre commentaire' : 'Lancez la conversation'} onChange={(e) => setBody(e.target.value)} onFocus={(e) => { if (!me) { e.target.blur(); gate('Créez un compte pour commenter'); } }} /><button className="btn" disabled={sending}>Envoyer</button></form>
        <p className="tools">{me?.id === p.author.id || team ? <Remove what="Supprimer la photo" run={remove} /> : <Report kind="posts" id={id} />}</p>
      </div>
    </div>
  );
}
