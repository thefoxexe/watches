import { Film } from '../film';
import { Suspense, lazy, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { A, useApp, useData, useHead } from '../lib/app';
import { Invite } from '../join';
import { POST, WHO, db, get, photoUrl, house, official, type Post, type Profile, type Watch, type Who } from '../lib/db';
import { arrange } from '../lib/shelf';
import { nav } from '../lib/nav';
import { ago } from '../lib/util';
import { Ink, Roll } from '../motion';
import { lit } from '../lib/ten';
import { At, Avatar, By, Feed, Flames, Follow, Icon, Missing, Remove, Report, Share, Wait } from '../ui';
import { Nudge } from '../install';
import { write } from '../lib/dm';
import { SAY as WEAR, Viewer, useMoments } from './Moment';
import { Logo } from '../logo';
import { Window } from '../sale';
import { Dial, Order, useWatchForm } from './Watch';
import { tr, mark, word, locale } from '../lib/i18n';

const Told = lazy(() => import('./Messages').then((m) => ({ default: m.Told })));
const JoinAs = lazy(() => import('../as').then((m) => ({ default: m.JoinAs })));
type Tab = 'photos' | 'collection' | 'shop' | 'saves';
export function Member({ handle }: { handle: string }) {
  const { me, brandName, has, toggle, gate, attempt, reloadMe } = useApp(), [tab, setTab] = useState<Tab>(() => (new URLSearchParams(location.search).has('boutique') ? 'shop' : 'photos')), [d, setD] = useState(0), [ppl, setPpl] = useState<'followers' | 'following' | null>(null);
  const q = useData(async () => { const p = await get<Profile | null>(db.from('profiles').select('*').eq('handle', handle).maybeSingle()); return { p, watches: p ? await get<Watch[]>(db.from('watches').select('*').eq('owner', p.id).order('created_at', { ascending: false }).limit(200)) : [] }; }, [handle, !!me]);
  const form = useWatchForm(q.load), now = useMoments(q.data?.p?.id, !q.data?.p), [look, setLook] = useState(false);
  const shy = !!q.data?.p && (q.data.p.hidden || !q.data.p.findable || (q.data.p.id.startsWith('00000000-0000-4000-8000-10000000') && !official(q.data.p.id)) || !(q.data.p.posts || q.data.watches.length || q.data.p.bio)); // comme api/page.js
  useHead(q.data?.p ? `${q.data.p.name && q.data.p.name !== handle ? `${q.data.p.name} (@${handle})` : `@${handle}`} | 10-10` : undefined, undefined, shy);
  if (!q.data) return <Wait error={q.error} />;
  const { p } = q.data; if (!p) return <Missing what={tr('Ce membre')} />; const watches = arrange(q.data.watches, p.shelf, brandName);
  const mine = me?.id === p.id, blocked = has('blocks', p.id), hidden = p.closed && !mine, locked = p.hidden && !mine && !has('follows', p.id), TABS: [Tab, string, 'grid' | 'watch' | 'bag' | 'save'][] = [['photos', tr('Publications'), 'grid'], ...(official(p.id) ? [] : [['collection', tr('Collection'), 'watch'] as [Tab, string, 'watch']]), ...(p.shop ? [['shop', tr('Boutique'), 'bag'] as [Tab, string, 'bag']] : []), ...(mine ? [['saves', tr('Enregistrées'), 'save'] as [Tab, string, 'save']] : [])];
  const people = (k: 'followers' | 'following') => { if (gate(tr('Créez un compte pour voir les abonnés'))) setPpl(k); }, count = (k: 'followers' | 'following', el: ReactNode) => (locked ? <span>{el}</span> : <button type="button" onClick={() => people(k)}>{el}</button>), few = (n: number, l: string) => <><b><Roll n={n} /></b> {word(n, l)}</>;
  const flip = () => attempt(async () => { await get(db.from('profiles').update({ closed: !p.closed }).eq('id', p.id)); await Promise.all([q.load(), reloadMe()]); }, p.closed ? (p.hidden ? tr('Vos abonnés voient votre collection.') : tr('Votre collection est publique.')) : tr('Votre collection est privée.'));
  const kept = (rows: { post: Post | null }[]) => rows.flatMap((x) => x.post ?? []); // une photo devenue privée ne revient pas
  return <div className="me">
    <header className="card-me">{now.data?.length && !blocked && !locked ? <button type="button" className="live" onClick={() => setLook(true)} aria-label={`${WEAR} Voir la photo de @${p.handle}`}><Avatar who={p} size={150} /><span>24h</span></button> : <Avatar who={p} size={150} />}<div className="top"><h1><At who={p} />{p.hidden && <span className="key" title={tr('Compte privé')}><Icon n="lock" /></span>}{mine && <A className="gear" href="/compte/reglages" aria-label={tr('Réglages')}><Icon n="gear" /></A>}</h1>
      <p className="do">{mine ? <><A className="btn line" href="/compte/reglages">{tr('Modifier le profil')}</A><Share path={`/m/${p.handle}`}>{tr('Partager')}</Share>{me?.team && <><A className="btn line" href="/moderation">{tr('À valider')}</A><A className="btn line" href="/statistiques">Statistiques</A><A className="btn line" href="/comptes">Mes comptes</A></>}</> : <><Follow kind="follows" id={p.id} onChange={(n) => setD((x) => x + n)} />{!house(p.id) && !blocked && <button type="button" className="btn line" onClick={() => gate(tr('Créez un compte pour écrire à un membre')) && attempt(() => write(p.id))}>{tr('Message')}</button>}<Share path={`/m/${p.handle}`}>{tr('Partager')}</Share></>}</p></div>
      <p className="nums"><span>{few(p.posts, 'publication')}</span>{count('followers', few(Math.max(0, p.followers + d), 'abonné'))}{count('following', few(p.following, 'abonnement'))}</p>
      <div className="bio">{(p.name !== p.handle || !!p.num) && <p className="name">{p.name !== p.handle && <span>{p.name}</span>}{p.num && <Number n={p.num} />}</p>}{lit(p) > 0 && <p className="fire"><Flames n={lit(p)} /><span>{lit(p) > 1 ? tr('jours de suite au 10-10') : tr('Première flamme au 10-10')}{(p.flame_best ?? 0) > lit(p) && `, ${tr('record {0}', p.flame_best!)}`}</span></p>}{!p.num && mine && <Seat />}{(p.city || p.since) && <p className="at">{[p.city, p.since && tr('passionné depuis {0}', p.since)].filter(Boolean).join(', ')}</p>}{p.bio && <p className="body">{p.bio}</p>}{p.dream && <p className="dream">{tr('Rêve de')} <b>{p.dream}</b></p>}</div></header>
    {!mine && me?.team && <Suspense fallback={null}><JoinAs target={p.id} handle={p.handle} load={q.load} /></Suspense>}
    {!blocked && !locked && (mine || watches.length > 0) && <ul className="reel" aria-label={tr('Collection')}>{mine && <li><button type="button" onClick={form.open}><span className="disc add"><Icon n="plus" /></span>{tr('Ajouter')}</button></li>}{watches.map((w) => <li key={w.id}><A href={`/montre/${w.id}`}><span className="disc">{w.photos[0] ? <img src={photoUrl(w.photos[0].p)} alt="" loading="lazy" /> : <Logo brand={w.brand} />}</span>{w.model}</A></li>)}</ul>}
    {!locked && <div className="filter icons" role="group" aria-label={tr('Contenu du profil')}>{TABS.map(([k, l, i]) => <button key={k} type="button" aria-pressed={tab === k} onClick={() => { nav.back = false; setTab(k); }}><Icon n={i} /><span>{l}</span></button>)}<Ink /></div>}
    {blocked ? <div className="empty shut"><p>{tr('Vous avez masqué ce membre.')}</p></div>
    : locked ? <div className="empty shut"><span className="disc"><Icon n="lock" /></span><h2>{tr('Ce compte est privé')}</h2><p>{has('follow_requests', p.id) ? tr('Votre demande est envoyée. Vous verrez ses photos dès que @{0} l’aura acceptée.', p.handle) : tr('Abonnez-vous pour demander à voir ses photos et sa collection.')}</p></div>
    : tab === 'collection' ? (hidden ? <div className="empty shut"><span className="disc"><Icon n="lock" /></span><h2>{tr('Collection privée')}</h2><p>{tr('@{0} garde sa collection pour soi.', p.handle)}</p></div> : watches.length ? <>{mine && <p className="only"><Icon n={p.closed ? 'lock' : 'user'} />{p.closed ? tr('Personne d’autre ne voit votre collection.') : p.hidden ? tr('Vos abonnés voient votre collection.') : tr('Tout le monde voit votre collection.')} <button type="button" onClick={flip}>{p.closed ? (p.hidden ? tr('La montrer à mes abonnés') : tr('La rendre publique')) : tr('La rendre privée')}</button></p>}{mine && watches.length > 1 && <Order list={watches} how={p.shelf} load={q.load} />}<ul className="box">{watches.map((w) => <li key={w.id}><A href={`/montre/${w.id}`}><Dial w={w} />{w.secret && <i className="shh"><Icon n="lock" />{tr('Privée')}</i>}<b>{brandName(w.brand)}</b><span>{w.model}</span><small>{[w.year, w.ref].filter(Boolean).join(', ')}</small></A></li>)}</ul></> : <div className="empty shut"><Film n="eclate" /><h2>{mine ? tr('Votre collection') : tr('Pas encore de montre')}</h2>{mine && <><p>{tr('Une fiche par montre : photos, année, référence, histoire.')}</p><button type="button" className="btn" onClick={form.open}>{tr('Ajouter une montre')}</button></>}</div>)
    : tab === 'saves' && mine ? <Feed even key="s" k="saves" empty={<p>{tr('Rien d’enregistré. Le marque-page sous une photo la range ici, à l’abri des regards.')}</p>} query={async (b) => (b ? [] : kept(await get(db.from('saves').select(`post:posts!post(${POST})`).order('created_at', { ascending: false }).limit(200))))} />
    : tab === 'shop' && p.shop ? <Window who={p} mine={mine} />
    : <Feed even key={p.id} k={p.id} empty={mine ? <><Film n="viseur" /><h2>{tr('Partagez votre première photo')}</h2><A className="btn" href="/publier">{tr('Publier')}</A></> : <p>{tr('Aucune publication pour l’instant.')}</p>} query={(before, n) => { let x = db.from('posts').select(POST).eq('author', p.id).order('created_at', { ascending: false }).limit(n); if (before) x = x.lt('created_at', before); return get<Post[]>(x); }} />}
    {!mine && !blocked && <div className="wrap"><Invite title={tr('Suivez @{0} sur 10-10', p.handle)} text={tr('Voyez ses prochaines photos, commentez, et montrez vos propres montres. C’est gratuit.')} /></div>}
    {!mine && <p className="tools foot"><button type="button" className="text" onClick={() => gate(tr('Créez un compte pour masquer un membre')) && toggle('blocks', p.id)}>{blocked ? tr('Ne plus masquer') : tr('Masquer ce membre')}</button><Report kind="profiles" id={p.id} /></p>}
    {look && !!now.data?.length && <Viewer all={now.data} start={0} close={() => setLook(false)} changed={now.load} />}{form.dialog}{ppl && <People kind={ppl} p={p} mine={mine} close={() => { setPpl(null); }} changed={q.load} />}
  </div>;
}
/** Le numéro, comme gravé au dos d'une montre. */
const digits = (n: number) => String(n).padStart(3, '0');
const Number = ({ n }: { n: number }) => n <= 100 ? <A className="num" data-first="true" href="/fondateurs" title={tr('Membre fondateur')}>{tr('N° {0}', digits(n))}</A> : <span className="num">{tr('N° {0}', digits(n))}</span>;
/** Le numéro réservé, tant qu'on n'a rien publié. */
function Seat() {
  const s = useData(() => get<{ num: number; until: string | null } | null>(db.rpc('my_seat')), []).data; if (!s) return null; const late = s.until && Date.parse(s.until) < Date.now();
  return <A className="reserve" href="/publier"><b>{tr('N° {0}', digits(s.num))}</b> {s.until && !late ? tr('Publiez une photo avant le {0} pour le garder.', new Date(s.until).toLocaleDateString(locale(), { day: 'numeric', month: 'long' })) : tr('Publiez une photo pour le garder.')}</A>;
}
/** Abonnés ou abonnements, dans une fenêtre. */
function People({ kind, p, mine, close, changed }: { kind: 'followers' | 'following'; p: Profile; mine: boolean; close: () => void; changed: () => Promise<unknown> }) {
  const ref = useRef<HTMLDialogElement>(null), q = useData(() => get<Who[]>(db.rpc('people', { kind, who: p.id })), []);
  useEffect(() => { ref.current?.showModal(); }, []);
  return <dialog ref={ref} className="folk" onClose={close} aria-labelledby="folk-t"><div className="between"><h2 id="folk-t">{kind === 'followers' ? tr('Abonnés') : tr('Abonnements')}</h2><button type="button" onClick={() => ref.current?.close()} aria-label={tr('Fermer')}><Icon n="x" /></button></div>
    {!q.data ? <Wait error={q.error} /> : q.data.length ? <ul>{q.data.map((x) => <li key={x.id}><By who={x} size={44} />{mine && kind === 'followers' ? <Remove what={tr('Retirer')} run={async () => { await get(db.rpc('drop_follower', { who: x.id })); await Promise.all([q.load(), changed()]); }} /> : <Follow slim kind="follows" id={x.id} />}</li>)}</ul> : <p className="mut">{tr('Personne pour l’instant.')}</p>}</dialog>;
}
/** Compte privé : les demandes d'abonnement, à accepter ou à refuser. */
function Asks() {
  const { attempt, has, me: my } = useApp(), me = my!.id, q = useData(() => get<{ created_at: string; who: Who }[]>(db.from('follow_requests').select(`created_at,who:profiles!member(${WHO})`).eq('target', me).order('created_at', { ascending: false }).limit(100)), []), [busy, setBusy] = useState('');
  const list = (q.data ?? []).filter((x) => !has('blocks', x.who.id)); if (!list.length) return null;
  const act = async (id: string, f: () => Promise<unknown>, ok: string) => { if (busy) return; setBusy(id); await attempt(async () => { await f(); await q.load(); }, ok); setBusy(''); };
  return <section className="asks"><h2>{tr('Demandes d’abonnement')}</h2><ul className="people">{list.map(({ who, created_at }) => <li key={who.id}><By who={who}>{ago(created_at)}</By><button type="button" className="btn" disabled={!!busy} onClick={() => act(who.id, () => get(db.rpc('accept_follow', { who: who.id })), tr('@{0} est abonné à votre compte.', who.handle))}>{tr('Accepter')}</button><button type="button" className="btn line" disabled={!!busy} onClick={() => act(who.id, () => get(db.from('follow_requests').delete().eq('member', who.id).eq('target', me)), tr('Demande refusée.'))}>{tr('Refuser')}</button></li>)}</ul></section>;
}
interface Word { id: string; body: string }
interface Notif { said?: string; id: number; kind: string; post: string | null; thread: string | null; brand: string | null; note: string | null; pic: { photo: string } | null; seen: boolean; created_at: string; actor: Who; chat: string | null; order: string | null; listing: string | null }
const SAY: Record<string, string> = { like: mark('aime votre photo'), clike: mark('aime votre commentaire'), slike: mark('aime votre story'), repost: mark('a reposté votre photo'), comment: mark('a commenté votre photo'), follow: mark('vous suit'), accepted: mark('a accepté votre demande d’abonnement'), reply: mark('vous a répondu'), post: mark('a publié une photo'), salon: mark('Le salon que vous proposiez est ouvert'), demande: mark('propose un nouveau salon'),
  m_mot: mark('vous a écrit sur la marketplace'), m_offre: mark('vous fait une offre'), m_accord: mark('a accepté votre offre'), m_refus: mark('a refusé votre offre'), m_paye: mark('a payé votre montre, à vous de l’envoyer'), m_envoi: mark('a envoyé votre montre'), m_fin: mark('Vente terminée avec'), m_rendu: mark('Commande remboursée avec'), m_litige: mark('signale un problème sur votre vente'), m_juge: mark('ouvre un litige à trancher'), m_rappel: mark('Une commande vous attend avec'), m_trouve: mark('vend une montre que vous recherchez') };
const AFTER = new Set(['m_fin', 'm_rendu', 'm_rappel']); // le pseudo vient à la fin
export function Activity() {
  const { me, setUnseen, has } = useApp();
  const q = useData(async () => { const r = await get<Notif[]>(db.from('notifications').select(`id,kind,post,thread,note,pic:posts!post(photo),brand,chat,order,listing,seen,created_at,actor:profiles!actor(${WHO})`).order('created_at', { ascending: false }).limit(100)); if (r.some((n) => !n.seen)) await db.from('notifications').update({ seen: true }).eq('member', me!.id).eq('seen', false); setUnseen(0); navigator.clearAppBadge?.().catch(() => {}); const ids = [...new Set(r.flatMap((n) => n.note ?? []))], words = ids.length ? (await Promise.all([get<Word[]>(db.from('comments').select('id,body').in('id', ids)), get<Word[]>(db.from('replies').select('id,body').in('id', ids))])).flat() : [], by = new Map(words.map((w) => [w.id, w.body])); return r.filter((n) => n.kind !== 'ask' && !has('blocks', n.actor.id)).map((n) => ({ ...n, said: by.get(n.note ?? '') })); }, []);
  if (!q.data) return <Wait error={q.error} />;
  return <div className="wrap page narrow"><div className="head"><h1>{tr('Activité')}</h1><A className="gear" href="/compte/notifications" aria-label={tr('Régler les notifications')}><Icon n="gear" /></A></div><Nudge /><Asks />{q.data.length ? <ul className="people news">{q.data.map((n) => <li key={n.id} data-new={!n.seen}><A className="by" href={n.kind === 'demande' ? '/moderation' : n.order ? `/marketplace/commandes/${n.order}` : n.listing ? `/marketplace/annonce/${n.listing}` : n.chat ? `/marketplace/messages/${n.chat}` : n.brand ? `/salons/${n.brand}` : n.thread ? `/sujet/${n.thread}${n.note ? `?mot=${n.note}` : ''}` : n.post ? `/photo/${n.post}${n.note ? `?mot=${n.note}` : ''}` : `/m/${n.actor.handle}`}><Avatar who={n.actor} /><span><span>{n.kind !== 'salon' && !AFTER.has(n.kind) && <b><At who={n.actor} /> </b>}{tr(SAY[n.kind] ?? '')}{AFTER.has(n.kind) && <b> @{n.actor.handle}</b>}</span>{n.said && <q>{n.said}</q>}<small>{ago(n.created_at)}</small></span></A>{n.kind === 'follow' ? <Follow slim back kind="follows" id={n.actor.id} /> : n.pic && <A className="pic-s" href={`/photo/${n.post}`} tabIndex={-1} aria-hidden="true"><img src={photoUrl(n.pic.photo)} alt="" width={44} height={44} loading="lazy" /></A>}</li>)}</ul> : <div className="empty"><h3>{tr('Tout est calme')}</h3><p>{tr('Les j’aime, commentaires, réponses et abonnés arriveront ici.')}</p></div>}</div>;
}
interface Req { id: string; name: string; why: string; created_at: string; member: Who }
export function Moderation() {
  const { attempt, reloadBrands } = useApp(), [busy, setBusy] = useState(false);
  const q = useData(() => Promise.all([get<Req[]>(db.from('salon_requests').select(`id,name,why,created_at,member:profiles!member(${WHO})`).order('created_at')),
    get<{ id: string; kind: string; target: string; path: string; reason: string; created_at: string }[]>(db.from('reports').select('*').order('created_at'))]), []);
  if (!q.data) return <Wait error={q.error} />;
  const [salons, reports] = q.data;
  const accept = async (e: FormEvent<HTMLFormElement>, r: Req) => { e.preventDefault(); if (busy) return; const title = String(new FormData(e.currentTarget).get('title')).trim(); setBusy(true);
    if (await attempt(() => get(db.rpc('open_salon', { request: r.id, title })), tr('Le salon {0} est ouvert.', title))) await Promise.all([q.load(), reloadBrands()]); setBusy(false); };
  return <div className="wrap page narrow"><h1>{tr('À valider')}</h1>
    <h2>{tr('Salons proposés')}</h2>{salons.length ? <ul className="notes">{salons.map((r) => <li key={r.id}><form className="ask" onSubmit={(e) => accept(e, r)}><label>{tr('Proposé par @{0}, {1}', r.member.handle, ago(r.created_at))}<input name="title" defaultValue={r.name} required minLength={2} maxLength={40} /></label>{r.why && <p className="body mut">{r.why}</p>}<p className="row"><button className="btn" disabled={busy}>{tr('Accepter')}</button><Remove what={tr('Refuser')} run={async () => { await get(db.from('salon_requests').delete().eq('id', r.id)); await q.load(); }} /></p></form></li>)}</ul> : <p className="mut">{tr('Aucune proposition en attente.')}</p>}
    <h2 style={{ marginTop: 56 }}>{tr('Signalements')}</h2>{reports.length ? <ul className="notes">{reports.map((r) => <li key={r.id}><b>{{ posts: tr('Photo'), comments: tr('Commentaire'), threads: tr('Sujet'), replies: tr('Réponse'), profiles: tr('Membre'), watches: tr('Montre'), moments: tr('What are you wearing?'), listings: tr('Annonce'), wants: tr('Recherche'), dm: 'Message privé' }[r.kind]}</b><p className="body">{r.reason}</p><p className="row">{r.kind === 'dm' ? <Suspense fallback={null}><Told id={r.id} /></Suspense> : <A className="btn line" href={r.path}>{tr('Ouvrir')}</A>}<Remove what={tr('Classer')} run={async () => { await get(db.from('reports').delete().eq('id', r.id)); await q.load(); }} /></p></li>)}</ul> : <p className="mut">{tr('Aucun signalement.')}</p>}</div>;
}
