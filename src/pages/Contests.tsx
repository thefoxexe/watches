import { useState, type FormEvent } from 'react';
import { A, useApp, useData } from '../lib/app';
import { POST, db, get, photoUrl, type Contest, type Entry, type Post } from '../lib/db';
import { left, phase, plural, slugify } from '../lib/util';
import { By, Countdown, Icon, Missing, Remove, Wait, alt } from '../ui';

const day = (s: string) => new Date(s).toLocaleDateString('fr-CH', { day: 'numeric', month: 'long' });
const when = (c: Contest) => ({ avant: `Ouvre le ${day(c.starts_at)}`, ouvert: `Encore ${left(c.ends_at)}`, fini: `Terminé le ${day(c.ends_at)}` })[phase(c)];
export function Contests() {
  const { me, attempt } = useApp(), q = useData(() => get<Contest[]>(db.from('contests').select('*').order('ends_at', { ascending: false }).limit(60)), []);
  if (!q.data) return <Wait error={q.error} />;
  const by = (p: string) => q.data!.filter((c) => phase(c) === p), tile = (c: Contest) => <li key={c.id}><A href={`/concours/${c.id}`}><img src={photoUrl(c.cover)} alt="" /><span><b>{c.title}</b><small>{when(c)}</small></span></A></li>;
  const create = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const f = e.currentTarget, d = new FormData(f), s = (k: string) => String(d.get(k)); attempt(async () => { await get(db.from('contests').insert({ id: slugify(s('title')).slice(0, 60), title: s('title'), brief: s('brief'), cover: s('cover'), starts_at: new Date(s('from')).toISOString(), ends_at: new Date(s('to')).toISOString() })); f.reset(); await q.load(); }, 'Concours créé.'); };
  return <div className="wrap page">
    <h1>Concours</h1><p className="lead">Un thème, une photo par membre, un vote chacun. La photo qui récolte le plus de voix gagne.</p>
    <div className="shows">{by('ouvert').map((c) => <A key={c.id} className="stage" href={`/concours/${c.id}`}><img src={photoUrl(c.cover)} alt="" /><div><h2 style={{ fontSize: 'clamp(48px, 7vw, 112px)' }}>{c.title}</h2><p>{c.brief}</p><Countdown to={c.ends_at} /><span className="btn">Participer</span></div></A>)}</div>
    {!!by('avant').length && <><h2>À venir</h2><ul className="tiles">{by('avant').map(tile)}</ul></>}
    {!!by('fini').length && <><h2>Palmarès</h2><ul className="tiles">{by('fini').map(tile)}</ul></>}
    {me?.role === 'equipe' && <form className="fields admin" onSubmit={create}><h2>Créer un concours</h2><label>Titre<input name="title" required minLength={3} maxLength={60} /></label><label>Consigne<textarea name="brief" required maxLength={400} rows={3} /></label><label>Image<select name="cover">{['concours-reflets', 'studio-plongee', 'studio-chronographe', 'studio-verte', 'studio-pilote', 'studio-bordeaux'].map((x) => <option key={x} value={`site/${x}.jpg`}>{x}</option>)}</select></label><label>Début<input name="from" type="datetime-local" required /></label><label>Fin<input name="to" type="datetime-local" required /></label><button className="btn">Créer</button></form>}
  </div>;
}
export function ContestPage({ id }: { id: string }) {
  const { me, gate, attempt, brandName } = useApp(), [busy, setBusy] = useState(false);
  const q = useData(async () => { const [c, e, v, mine] = await Promise.all([
    get<Contest | null>(db.from('contests').select('*').eq('id', id).maybeSingle()),
    get<Entry[]>(db.from('entries').select(`id,votes,post:posts!post(${POST})`).eq('contest', id).order('votes', { ascending: false }).order('created_at').limit(200)),
    me ? get<{ entry: string } | null>(db.from('votes').select('entry').eq('contest', id).maybeSingle()) : null,
    me ? get<Post[]>(db.from('posts').select(POST).eq('author', me.id).order('created_at', { ascending: false }).limit(30)) : [],
  ]); return { c, e, v: v?.entry, mine }; }, [id, me?.id]);
  if (!q.data) return <Wait error={q.error} />;
  const { c, e, v, mine } = q.data; if (!c) return <Missing what="Ce concours" />;
  const ph = phase(c), my = e.find((x) => x.post.author.id === me?.id), best = e[0]?.votes ?? 0;
  const act = async (f: () => Promise<unknown>, ok?: string) => { if (busy) return; setBusy(true); await attempt(f, ok); await q.load(); setBusy(false); };
  const vote = (x: Entry) => gate('Créez un compte pour voter') && act(async () => { if (v) await get(db.from('votes').delete().eq('contest', id).eq('member', me!.id)); if (v !== x.id) await get(db.from('votes').insert({ contest: id, entry: x.id })); }, v === x.id ? 'Vote retiré.' : 'Vote enregistré. Vous pouvez encore changer d’avis.');
  return <>
    <header className="banner tall"><img src={photoUrl(c.cover)} alt="" /><div className="wrap"><h1>{c.title}</h1><p className="lead">{c.brief}</p>{ph === 'ouvert' && <Countdown to={c.ends_at} />}<p>{ph !== 'ouvert' && <span className="count">{when(c)}</span>}{e.length > 0 && <span className="count">{plural(e.length, 'participation')}</span>}</p></div></header>
    <div className="wrap">
      {ph === 'ouvert' && !my && <section className="join"><h2>Participer</h2>{!me ? <><p>Il faut un compte pour envoyer une photo.</p><A className="btn" href="/compte/inscription">Créer un compte</A></> : mine.length ? <><p>Touchez la photo que vous voulez inscrire. Une seule par concours.</p><ul className="pick">{mine.map((p) => <li key={p.id}><button type="button" disabled={busy} aria-label={`Inscrire ${brandName(p.brand)} ${p.model}`} onClick={() => act(() => get(db.from('entries').insert({ contest: id, post: p.id })), 'Votre photo participe.')}><img src={photoUrl(p.photo)} alt="" loading="lazy" /></button></li>)}</ul></> : <><p>Publiez d’abord une photo, vous pourrez l’inscrire au passage.</p><A className="btn" href="/publier">Publier une photo</A></>}</section>}
      {e.length ? <ol className="rank">{e.map((x, i) => <li key={x.id} data-win={ph === 'fini' && x.votes > 0 && x.votes === best}>
        <A href={`/photo/${x.post.id}`}><img src={photoUrl(x.post.photo)} alt={alt(x.post, brandName(x.post.brand))} loading="lazy" /></A>
        <div className="between"><b className="pos">{i + 1}</b><By who={x.post.author}>{brandName(x.post.brand)} {x.post.model}</By></div>
        <div className="between"><span>{plural(x.votes, 'vote')}{ph === 'fini' && x.votes > 0 && x.votes === best && ', photo gagnante'}</span>{ph === 'ouvert' && (x.id === my?.id ? <Remove what="Retirer" run={async () => { await get(db.from('entries').delete().eq('id', x.id)); await q.load(); }} /> : <button type="button" className={v === x.id ? 'btn' : 'btn line'} aria-pressed={v === x.id} disabled={busy} onClick={() => vote(x)}><Icon n="trophy" />{v === x.id ? 'Mon vote' : 'Voter'}</button>)}</div></li>)}</ol>
        : <div className="empty"><h2>{ph === 'avant' ? 'Le concours n’a pas encore commencé' : 'Aucune photo pour l’instant'}</h2><p>{ph === 'avant' ? 'De quoi préparer votre photo tranquillement.' : ph === 'ouvert' ? 'La première place est libre.' : ''}</p></div>}
    </div>
  </>;
}
export function Market() {
  const { me, gate, attempt } = useApp(), q = useData(async () => (me ? !!(await get(db.from('market_interest').select('member').maybeSingle())) : false), [me?.id]);
  const flip = () => gate('Créez un compte pour être prévenu') && attempt(async () => { if (q.data) await get(db.from('market_interest').delete().eq('member', me!.id)); else await get(db.from('market_interest').insert({ member: me!.id })); await q.load(); }, q.data ? 'Vous ne serez pas prévenu.' : 'C’est noté.');
  return <section className="stage market"><img src="/photos/site/studio-marketplace.jpg" alt="" /><div><h1>La marketplace arrive.</h1><p>Acheter et vendre entre passionnés, avec le profil, le coffret et l’historique de chaque membre sous les yeux. On prend le temps de bien faire : la confiance d’abord.</p><button type="button" className="btn" aria-pressed={!!q.data} onClick={flip}><Icon n="bell" />{q.data ? 'Vous serez prévenu à l’ouverture' : 'Me prévenir à l’ouverture'}</button></div></section>;
}
