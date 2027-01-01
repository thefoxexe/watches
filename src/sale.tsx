import { playing } from './lib/game';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { A, go, useApp, useData, useHead } from './lib/app';
import { WHO, db, get, photoUrl, stripe, type Slide, type Watch, type Who } from './lib/db';
import { lang, locale, mark, tr } from './lib/i18n';
import { CURS, PAID_IN, curStore, home, inEuro, land, lands, local, money } from './lib/money';
import { Case } from './deal';
import { Logo } from './logo';
import { Icon, Wait } from './ui';

export interface Ad { id: string; seller: Who; brand: string; model: string; ref: string; year: number | null; state: string; box: boolean; papers: boolean; abroad: boolean; pickup: boolean; ships: boolean; card: boolean; wire: boolean; price: number; body: string; place: string; photos: Slide[]; status: string; created_at: string; currency: string; country: string; live_at?: string | null }
export const AD = `id,live_at,brand,model,ref,year,state,box,papers,abroad,pickup,ships,card,wire,price,body,place,photos,status,created_at,currency,country,seller:profiles!seller(${WHO})`;
export const STATES: Record<string, string> = { neuve: mark('Neuve'), excellent: mark('Excellent état'), 'tres-bon': mark('Très bon état'), bon: mark('Bon état'), 'a-reviser': mark('À réviser') };
/** Ce qui vient avec la montre, comme on le dit entre passionnés. */
export const withIt = (x: { box: boolean; papers: boolean }) => x.box && x.papers ? tr('Full set') : x.box ? tr('Avec la boîte') : x.papers ? tr('Avec les papiers') : tr('Montre seule');
/** Comment elle change de main. */
export const handed = (x: Ad) => [x.pickup && tr('Main propre'), x.ships && (x.abroad ? tr('Envoi dans tous les pays') : tr('Envoi : {0}', land(x.country)))].filter(Boolean).join(', ');
/** Une annonce prête, qui attend son jour et son heure. */
export const later = (x: { live_at?: string | null }) => !!x.live_at && Date.parse(x.live_at) > Date.now();
export const when = (d: string) => new Date(d).toLocaleString(locale(), { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
export const field = (d: Date) => new Date(+d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
export const useCur = () => useSyncExternalStore(curStore.sub, curStore.get).split(' ')[0];
export const CurPick = () => { const cur = useCur(); return <select id="m-money" className="cur-m" value={cur} onChange={(e) => curStore.set(e.target.value)} aria-label={tr('Monnaie')}>{CURS.map((k) => <option key={k}>{k}</option>)}</select>; };
/** Une montre à vendre, dans une grille : la photo, le nom, l'essentiel, le prix. */
export const Tile = ({ x, kept, keep }: { x: Ad; kept?: boolean; keep?: () => void }) => { const { brandName } = useApp(), cur = useCur(); return <li><A href={`/marketplace/annonce/${x.id}`}><span className="pic"><img src={photoUrl(x.photos[0].p)} alt="" loading="lazy" decoding="async" />{later(x) ? <em>{tr('Programmée')}</em> : x.status !== 'active' && <em>{x.status === 'vendue' ? tr('Vendue') : x.status === 'reservee' ? tr('Réservée') : tr('Retirée')}</em>}</span><span className="cap-m"><b>{brandName(x.brand)}</b><span>{x.model}{x.ref && !x.model.includes(x.ref) ? ` ${x.ref}` : ''}</span><strong>{local(x.price * 100, x.currency, cur)}</strong><small>{[tr(STATES[x.state]), x.year, withIt(x)].filter(Boolean).join(', ')}</small><small>{later(x) ? when(x.live_at!) : [x.place, land(x.country)].filter(Boolean).join(', ')}</small></span></A>{keep && <button type="button" className="keep-m" aria-pressed={kept} aria-label={kept ? tr('Gardée') : tr('Garder')} onClick={keep}><Icon n="save" fill={kept} /></button>}</li>; };

/** Les montres à vendre d'un membre ou d'une marque. Rien à vendre : rien à l'écran. */
export function OnSale({ seller, brand, not, title }: { seller?: string; brand?: string; not?: string; title: string }) {
  const { has } = useApp(), q = useData(() => { let x = db.from('listings').select(AD).eq('status', 'active').order('created_at', { ascending: false }).limit(12); if (seller) x = x.eq('seller', seller); if (brand) x = x.eq('brand', brand); if (not) x = x.neq('id', not); return get<Ad[]>(x); }, [seller, brand, not]), list = (q.data ?? []).filter((x) => !has('blocks', x.seller.id));
  return list.length ? <section className="wrap onsale"><div className="between"><h2>{title}</h2><A className="text" href="/marketplace">{tr('Marketplace')}</A></div><ul className="rail-m">{list.map((x) => <Tile key={x.id} x={x} />)}</ul></section> : null;
}

/** La boutique d'un membre, sur son profil : ce qu'il vend en ce moment. Lui seul voit ce qui attend son heure. */
export function Window({ who, mine }: { who: Who; mine: boolean }) {
  const q = useData(() => get<Ad[]>(db.from('listings').select(AD).eq('seller', who.id).in('status', ['active', 'reservee']).order('created_at', { ascending: false }).limit(200)), [who.id]);
  if (!q.data) return <Wait error={q.error} />;
  return <section className="stand">{mine && <p className="only"><Icon n="bag" />{tr('Votre boutique est visible sur votre profil.')} <A href="/marketplace/vendre">{tr('Vendre une montre')}</A></p>}{q.data.length ? <ul className="ads-m">{q.data.map((x) => <Tile key={x.id} x={x} />)}</ul> : <div className="empty shut"><h2>{tr('Rien à vendre pour l’instant')}</h2>{!mine && <p>{tr('Abonnez-vous à @{0} pour voir ses prochaines montres.', who.handle)}</p>}</div>}</section>;
}

/** L'entrée de la marketplace : ce qu'on y fait, et le bouton pour vendre. */
export function Front({ cards, how, flip }: { cards: boolean; how: boolean; flip: () => void }) {
  return <section className="front-m"><Case open /><div><h2>{tr('Vendez votre montre à quelqu’un qui la portera.')}</h2><p>{cards ? tr('Mettre en ligne est gratuit. L’acheteur paie par carte et l’argent attend qu’il ait reçu la montre.') : tr('Mettre en ligne est gratuit. Les passionnés vous écrivent et vous font leurs offres ici.')}</p><p className="row"><A className="btn go" href="/marketplace/vendre">{tr('Vendre ma montre')}</A><button type="button" className="btn line" aria-expanded={how} onClick={flip}>{tr('Comment ça marche')}</button></p></div></section>;
}
const WALL = [['verte', 'pilote', 'saumon'], ['romaine', 'bordeaux', 'plongee-bleue'], ['chronographe', 'macro-bleue', 'plongee']];
/** Le mur de montres qui défile, toutes à 10 h 10. */
export const Wall = () => <div className="mur-m" aria-hidden="true">{WALL.map((c, i) => <div key={i}>{[...c, ...c, ...c, ...c].map((m, k) => <img key={k} src={`/film/montres/${m}.webp`} width={600} height={800} alt="" />)}</div>)}</div>;
/** Le temps qui reste avant l'ouverture. À zéro, la page se recharge jusqu'à ce que la porte s'ouvre. */
function Until({ at, open }: { at: number; open: () => unknown }) {
  const [now, setNow] = useState(Date.now), left = Math.max(0, at - now), s = Math.floor(left / 1000), go_ = useRef(open); go_.current = open;
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  useEffect(() => { if (left) return; const t = setInterval(() => go_.current(), 4000); return () => clearInterval(t); }, [!left]);
  const n = (v: number) => String(v).padStart(2, '0');
  return <ol className="until-m" role="timer" aria-live="off">{[[Math.floor(s / 86400), tr('jours')], [Math.floor(s / 3600) % 24, tr('heures')], [Math.floor(s / 60) % 60, tr('minutes')], [s % 60, tr('secondes')]].map(([v, l]) => <li key={l}><b>{n(v as number)}</b><span>{l}</span></li>)}</ol>;
}
/** Avant l'ouverture : la date et le compte à rebours pour tous, et l'entrée pour qui a reçu le lien. */
export function Soon({ guest, opens, load }: { guest: boolean; opens?: string | null; load: () => unknown }) {
  const { me, gate, attempt } = useApp(), q = useData(async () => (me ? !!(await get(db.from('market_interest').select('member').maybeSingle())) : false), [me?.id]), at = opens ? new Date(opens) : null;
  useHead(tr('Marketplace de montres entre passionnés | 10-10'), tr('Acheter et vendre des montres entre passionnés, avec le profil et la collection du vendeur sous les yeux.'));
  const flip = () => gate(tr('Créez un compte pour être prévenu')) && attempt(async () => { if (q.data) await get(db.from('market_interest').delete().eq('member', me!.id)); else await get(db.from('market_interest').insert({ member: me!.id })); await q.load(); }, q.data ? tr('Vous ne serez pas prévenu.') : tr('C’est noté.'));
  return <section className="soon-m"><Wall />
    <div>{guest ? <><h1>{tr('Vous êtes invité')}</h1><p>{tr('La marketplace de 10-10 ouvre d’abord à quelques passionnés. Créez votre compte, et votre montre est en ligne dans la minute. C’est gratuit.')}</p><p className="row"><A className="btn go" href="/compte/inscription">{tr('Vendre ma montre')}</A><A className="btn line" href="/compte/connexion">{tr('J’ai déjà un compte')}</A></p></>
      : <><h1>{tr('La marketplace ouvre bientôt.')}</h1><p>{tr('Acheter et vendre des montres entre passionnés, avec le profil et la collection du vendeur sous les yeux.')}</p>{at && <><p className="gold">{at.toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long' })}, {at.toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' })}</p><Until at={+at} open={load} /></>}<p className="row"><button type="button" className="btn go" aria-pressed={!!q.data} onClick={flip}><Icon n="bell" />{q.data ? tr('Vous serez prévenu') : tr('Me prévenir à l’ouverture')}</button></p></>}</div></section>;
}
/** La clé du lien d'invitation, gardée le temps de créer son compte. */
export const doorKey = () => { try { const v = new URLSearchParams(location.search).get('cle'); if (v) localStorage.setItem('marche-cle', v); return v ?? localStorage.getItem('marche-cle') ?? ''; } catch { return ''; } };
/** Où l'on arrive après l'inscription : sur son profil, ou sur sa première annonce si on est venu vendre. */
export const landing = (h: string) => (playing() ? '/concours' : doorKey() ? '/marketplace/vendre' : `/m/${h}`);
/** La même invitation, en une ligne, quand il y a déjà des montres à regarder. */
export const Strip = () => <aside className="strip-m"><p><b>{tr('Vous vendez une montre ?')}</b>{tr('L’annonce est gratuite et en ligne en une minute.')}</p><A className="btn" href="/marketplace/vendre">{tr('Vendre ma montre')}</A></aside>;
/** Ses propres montres, à un geste de la vente. */
export function FromBox({ mine }: { mine: Watch[] }) {
  const { brandName } = useApp();
  return <section className="box-m"><h2>{tr('Dans votre collection')}</h2><p className="mut">{tr('Touchez une montre : son annonce est déjà presque prête.')}</p><ul>{mine.slice(0, 12).map((w) => <li key={w.id}><A href={`/marketplace/vendre?montre=${w.id}`}><span className="pic">{w.photos[0] ? <img src={photoUrl(w.photos[0].p)} alt="" loading="lazy" /> : <Logo brand={w.brand} />}</span><b>{brandName(w.brand)}</b><small>{w.model}</small><em>{tr('Vendre')}</em></A></li>)}</ul></section>;
}
/** Sans la carte, la vente se fait entre membres : on dit comment, et à quoi faire attention. */
export const Direct = () => <ol className="three">{[[tr('Le vendeur publie'), tr('Photos, état, prix. C’est gratuit.')], [tr('Vous en parlez'), tr('Questions, photos et offres dans le chat.')], [tr('Vous vous voyez'), tr('Vérifiez la montre avant de payer.')]].map(([t, d]) => <li key={t}><b>{t}</b><span>{d}</span></li>)}</ol>;

/** Le vrai paiement : la page sécurisée de Stripe, puis retour ici. */
export function Pay({ id, total, cur, load, wiring }: { id: string; total: number; cur: string; load: () => Promise<unknown>; wiring: boolean }) {
  const { attempt } = useApp(), [back] = useState(() => new URLSearchParams(location.search).has('paye')), [st, setSt] = useState<'' | 'wait' | 'check'>(back ? 'check' : ''), once = useRef(false);
  const pay = () => { setSt('wait'); attempt(async () => { const r = await stripe<{ url?: string; paid?: boolean }>('pay', { order: id, lang: lang() }); if (r.url) location.assign(r.url); else { await load(); setSt(''); } }).then((ok) => ok || setSt('')); };
  useEffect(() => { if (!back || once.current) return; once.current = true; attempt(async () => { await stripe('pay', { order: id, lang: lang() }); await load(); }).then(() => setSt('')); }, []);
  useEffect(() => { const f = (e: PageTransitionEvent) => { if (e.persisted) setSt(''); }; addEventListener('pageshow', f); return () => removeEventListener('pageshow', f); }, []); // retour en arrière depuis Stripe
  return <div className="pay-m"><button type="button" className="btn go" disabled={!!st} onClick={pay}>{st === 'check' ? tr('Nous vérifions votre paiement…') : st ? tr('Un instant…') : wiring ? tr('Voir les coordonnées du virement') : tr('Payer {0}', money(total, cur))}</button><p className="mut"><Icon n="lock" /> {wiring ? tr('Envoyez le montant exact à l’IBAN indiqué. Dès qu’il arrive, le vendeur est prévenu.') : tr('Vous payez sur la page sécurisée de Stripe. 10-10 ne voit jamais votre numéro de carte.')}</p></div>;
}

export interface Payee { sent: boolean; ready: boolean; bank: string; country: string }
/** Le compte de paiement du vendeur, ouvert une fois chez Stripe. */
export function Activate({ p, load, first }: { p: Payee | null; load: () => Promise<unknown>; first?: boolean }) {
  const { attempt, toast } = useApp(), [busy, setBusy] = useState(false), once = useRef(false), [to, setTo] = useState(() => p?.country ?? (PAID_IN.includes(home().land) ? home().land : 'FR'));
  const open = async () => { if (busy) return; setBusy(true); if (!(await attempt(async () => { location.assign((await stripe<{ url: string }>('sell', { land: to })).url); }))) setBusy(false); };
  useEffect(() => { const v = new URLSearchParams(location.search).get('stripe'); if (!v || once.current) return; once.current = true; if (v === 'encore') { open(); return; } attempt(async () => { const r = await stripe<{ sent: boolean; ready: boolean }>('check'); await load(); if (r.ready) toast(tr('Votre compte vendeur est prêt.')); go(r.ready ? '/marketplace' : '/marketplace/portefeuille', true); }).then((ok) => ok || go('/marketplace/portefeuille', true)); }, []);
  if (p?.ready) return <button type="button" className="to-bank" disabled={busy} onClick={open}><span>{tr('Compte bancaire')}</span><em>{p.bank ? `•••• ${p.bank}` : tr('Actif')}</em><Icon n="right" /></button>;
  return <section className="ready-m"><h2>{p?.sent ? tr('Stripe vérifie votre compte') : p ? tr('Terminez votre compte vendeur') : tr('Créez votre compte vendeur')}</h2><p>{p?.sent ? tr('Cela prend souvent quelques minutes. S’il manque un document, le bouton vous le dira.') : tr('Stripe, notre service de paiement, vérifie votre identité et votre compte bancaire une seule fois. 10-10 ne voit ni vos papiers ni votre IBAN.')}</p>
    {first && !p?.sent && <ol className="three">{[[tr('Votre identité'), tr('Nom, adresse et date de naissance.')], [tr('Votre banque'), tr('L’IBAN où arrive l’argent de vos ventes.')], [tr('Votre première annonce'), tr('Des photos, un prix, et c’est en ligne.')]].map(([t, d]) => <li key={t}><b>{t}</b><span>{d}</span></li>)}</ol>}
    {!p?.sent && <label className="fields">{tr('Votre pays')}<select id="m-land" value={to} onChange={(e) => setTo(e.target.value)}>{lands(PAID_IN).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>}{!p?.sent && !inEuro(to) && <p className="bank-m"><b>{tr('Votre compte bancaire peut-il recevoir des euros ?').replace(' ?', '\u00a0?')}</b>{tr('Les ventes par virement sont en euros. Donnez à Stripe un IBAN qui les accepte ; sinon, l’argent est changé dans la monnaie de votre compte, avec des frais de change.')}</p>}
    <button type="button" className="btn go" disabled={busy} onClick={open}>{busy ? tr('Un instant…') : p?.sent ? tr('Voir où ça en est') : p ? tr('Continuer') : tr('Créer mon compte vendeur')}</button>{first && <A className="text" href="/marketplace/vendre">{tr('Préparer d’abord mon annonce')}</A>}</section>;
}
