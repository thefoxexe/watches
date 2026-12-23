import { useEffect, useState, type FormEvent } from 'react';
import { A, useApp, useData } from '../lib/app';
import { POST, WHO, db, get, photoUrl, type Post, type Profile, type Watch, type Who } from '../lib/db';
import { ago } from '../lib/util';
import { Avatar, BrandSelect, Feed, Follow, Missing, Remove, Report, Wait } from '../ui';

export function Member({ handle }: { handle: string }) {
  const { me, brandName, attempt, has, toggle, gate } = useApp(), [tab, setTab] = useState<'photos' | 'coffret' | 'reposts' | 'saves'>('photos'), [d, setD] = useState(0), [add, setAdd] = useState(false);
  const q = useData(async () => { const p = await get<Profile | null>(db.from('profiles').select('*').eq('handle', handle).maybeSingle()); return { p, ...(p ? await Promise.all([get<Watch[]>(db.from('watches').select('*').eq('owner', p.id).order('created_at', { ascending: false }).limit(200)), get<{ photo: string } | null>(db.from('posts').select('photo').eq('author', p.id).order('likes', { ascending: false }).order('created_at', { ascending: false }).limit(1).maybeSingle())]).then(([watches, best]) => ({ watches, best })) : { watches: [], best: null }) }; }, [handle]);
  useEffect(() => { setTab('photos'); setD(0); }, [handle]);
  if (!q.data) return <Wait error={q.error} />;
  const { p, watches, best } = q.data; if (!p) return <Missing what="Ce membre" />;
  const mine = me?.id === p.id, blocked = has('blocks', p.id);
  const save = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const f = new FormData(e.currentTarget); attempt(async () => { await get(db.from('watches').insert({ brand: f.get('brand'), model: String(f.get('model')).trim(), year: Number(f.get('year')) || null, note: String(f.get('note')).trim() })); setAdd(false); await q.load(); }, 'Ajoutée au coffret.'); };
  const nums: [number, string][] = [[p.posts, 'photo'], [Math.max(0, p.followers + d), 'abonné'], [p.following, 'abonnement'], [watches.length, 'montre']];
  return <>
    <header className="hero"><img className="cover" src={best && !blocked ? photoUrl(best.photo) : '/marque/soleil.webp'} alt="" />
      <div className="who"><span className="ring"><Avatar who={p} size={148} /></span><h1>@{p.handle}</h1>{(p.city || p.role === 'equipe') && <p className="at">{[p.city, p.role === 'equipe' && 'Équipe 10-10'].filter(Boolean).join(', ')}</p>}{p.bio && <p className="body">{p.bio}</p>}
        <dl className="nums">{nums.map(([n, l]) => <div key={l}><dt>{n > 1 ? l + 's' : l}</dt><dd>{n.toLocaleString('fr-CH')}</dd></div>)}</dl>
        <p className="row">{mine ? <><A className="btn" href="/compte/reglages">Modifier mon profil</A>{p.role === 'equipe' && <A className="btn line" href="/moderation">À valider</A>}</> : <><Follow kind="follows" id={p.id} onChange={(n) => setD((x) => x + n)} /><button type="button" className="text" onClick={() => gate('Créez un compte pour masquer un membre') && toggle('blocks', p.id)}>{blocked ? 'Ne plus masquer' : 'Masquer'}</button><Report kind="profiles" id={p.id} /></>}</p></div></header>
    <div className="wrap shelf">
    <div className="filter" role="group" aria-label="Contenu du profil">{([['photos', 'Photos'], ['coffret', 'Coffret'], ['reposts', 'Reposts'], ...(mine ? [['saves', 'Enregistrées']] : [])] as [typeof tab, string][]).map(([k, l]) => <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)}>{l}</button>)}</div>
    {tab === 'coffret' ? <>
      <ul className="box">{watches.map((w) => <li key={w.id}><b>{brandName(w.brand)}</b><span>{w.model}</span><small>{[w.year, w.note].filter(Boolean).join(', ')}</small>{mine && <Remove what="Retirer" run={async () => { await get(db.from('watches').delete().eq('id', w.id)); await q.load(); }} />}</li>)}</ul>
      {!watches.length && <div className="empty"><h3>Le coffret est vide</h3>{mine && <p>Rangez-y les montres que vous possédez. Il est visible par tout le monde.</p>}</div>}
      {mine && (add ? <form className="fields" onSubmit={save}><label>Marque<BrandSelect /></label><label>Modèle<input name="model" required maxLength={60} /></label><label>Année<input name="year" type="number" min={1700} max={2100} inputMode="numeric" /></label><label>Un mot<input name="note" maxLength={200} placeholder="Reçue de mon grand-père" /></label><button className="btn">Ajouter</button></form> : <button type="button" className="btn" onClick={() => setAdd(true)}>Ajouter une montre</button>)}
    </> : tab === 'saves' && mine ? <Feed even key="s" k="saves" empty={<p>Rien d’enregistré. Le marque-page sous une photo la range ici, à l’abri des regards.</p>} query={async (b) => (b ? [] : (await get<{ post: Post }[]>(db.from('saves').select(`post:posts!post(${POST})`).order('created_at', { ascending: false }).limit(200))).map((x) => x.post))} />
      : tab === 'reposts' ? <Feed even key="r" k={'r' + p.id} empty={<p>Aucun repost pour l’instant.</p>} query={async (b) => (b ? [] : (await get<{ post: Post }[]>(db.from('reposts').select(`post:posts!post(${POST})`).eq('member', p.id).order('created_at', { ascending: false }).limit(200))).map((x) => x.post))} />
      : blocked ? <div className="empty"><p>Vous avez masqué ce membre.</p></div> : <Feed even key={p.id} k={p.id} empty={mine ? <><h3>Votre première photo vous attend</h3><A className="btn" href="/publier">Publier</A></> : <p>Aucune photo pour l’instant.</p>} query={(before, n) => { let x = db.from('posts').select(POST).eq('author', p.id).order('created_at', { ascending: false }).limit(n); if (before) x = x.lt('created_at', before); return get<Post[]>(x); }} />}
  </div></>;
}
interface Notif { id: number; kind: string; post: string | null; thread: string | null; brand: string | null; seen: boolean; created_at: string; actor: Who }
const SAY: Record<string, string> = { like: 'aime votre photo', repost: 'a reposté votre photo', comment: 'a commenté votre photo', follow: 'vous suit', reply: 'vous a répondu', salon: 'a ouvert le salon que vous proposiez', demande: 'propose un nouveau salon' };
export function Activity() {
  const { me, setUnseen } = useApp();
  const q = useData(async () => { const r = await get<Notif[]>(db.from('notifications').select(`id,kind,post,thread,brand,seen,created_at,actor:profiles!actor(${WHO})`).order('created_at', { ascending: false }).limit(100)); if (r.some((n) => !n.seen)) await db.from('notifications').update({ seen: true }).eq('member', me!.id).eq('seen', false); setUnseen(0); return r; }, []);
  if (!q.data) return <Wait error={q.error} />;
  return <div className="wrap page narrow"><h1>Activité</h1>{q.data.length ? <ul className="people">{q.data.map((n) => <li key={n.id} data-new={!n.seen}><A className="by" href={n.kind === 'demande' ? '/moderation' : n.brand ? `/salons/${n.brand}` : n.thread ? `/sujet/${n.thread}` : n.post ? `/photo/${n.post}` : `/m/${n.actor.handle}`}><Avatar who={n.actor} /><span><span><b>@{n.actor.handle}</b> {SAY[n.kind]}</span><small>{ago(n.created_at)}</small></span></A></li>)}</ul> : <div className="empty"><h3>Tout est calme</h3><p>Les j’aime, commentaires, réponses et abonnés arriveront ici.</p></div>}</div>;
}
interface Req { id: string; name: string; why: string; created_at: string; member: Who }
export function Moderation() {
  const { attempt, reloadBrands } = useApp(), [busy, setBusy] = useState(false);
  const q = useData(() => Promise.all([get<Req[]>(db.from('salon_requests').select(`id,name,why,created_at,member:profiles!member(${WHO})`).order('created_at')),
    get<{ id: string; kind: string; target: string; path: string; reason: string; created_at: string }[]>(db.from('reports').select('*').order('created_at'))]), []);
  if (!q.data) return <Wait error={q.error} />;
  const [salons, reports] = q.data;
  const accept = async (e: FormEvent<HTMLFormElement>, r: Req) => { e.preventDefault(); if (busy) return; const title = String(new FormData(e.currentTarget).get('title')).trim(); setBusy(true);
    if (await attempt(() => get(db.rpc('open_salon', { request: r.id, title })), `Le salon ${title} est ouvert.`)) await Promise.all([q.load(), reloadBrands()]); setBusy(false); };
  return <div className="wrap page narrow"><h1>À valider</h1>
    <h2>Salons proposés</h2>{salons.length ? <ul className="notes">{salons.map((r) => <li key={r.id}><form className="ask" onSubmit={(e) => accept(e, r)}><label>Proposé par @{r.member.handle}, {ago(r.created_at)}<input name="title" defaultValue={r.name} required minLength={2} maxLength={40} /></label>{r.why && <p className="body mut">{r.why}</p>}<p className="row"><button className="btn" disabled={busy}>Accepter</button><Remove what="Refuser" run={async () => { await get(db.from('salon_requests').delete().eq('id', r.id)); await q.load(); }} /></p></form></li>)}</ul> : <p className="mut">Aucune proposition en attente.</p>}
    <h2 style={{ marginTop: 56 }}>Signalements</h2>{reports.length ? <ul className="notes">{reports.map((r) => <li key={r.id}><b>{{ posts: 'Photo', comments: 'Commentaire', threads: 'Sujet', replies: 'Réponse', profiles: 'Membre' }[r.kind]}</b><p className="body">{r.reason}</p><p className="row"><A className="btn line" href={r.path}>Ouvrir</A><Remove what="Classer" run={async () => { await get(db.from('reports').delete().eq('id', r.id)); await q.load(); }} /></p></li>)}</ul> : <p className="mut">Aucun signalement.</p>}</div>;
}
