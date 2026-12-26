import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { A, go, useApp, useData, useHead } from '../lib/app';
import { WHO, db, get, photoUrl, type Slide, type Watch, type Who } from '../lib/db';
import { NONE, Choose, Tag } from '../choose';
import { locale, mark, tr } from '../lib/i18n';
import { ago, plural, shrink } from '../lib/util';
import type { Sort } from '../models';
import { launch } from '../motion';
import { Picker, Slides, sendPics, usePics } from '../pics';
import { By, Icon, Missing, Remove, Report, Share, Wait } from '../ui';
import { Account } from './Account';
import { Market } from './Market';

interface Access { in: boolean; phase: string; test: boolean; fee: number; done: number; ship_days: number; confirm_days: number; unread: number; todo: number }
interface Ad { id: string; seller: Who; brand: string; model: string; ref: string; year: number | null; state: string; box: boolean; papers: boolean; abroad: boolean; price: number; body: string; place: string; photos: Slide[]; status: string; created_at: string }
interface Offer { id: string; author: string; amount: number; status: string; ends_at: string }
interface Order { id: string; listing: string | null; chat: string | null; title: string; photo: string; price: number; fee: number; total: number; status: string; test: boolean; carrier: string; track: string; why: string; verdict: string; pay_by: string; ship_by: string | null; confirm_by: string | null; created_at: string; buyer: Who | null; seller: Who | null }
const AD = `id,brand,model,ref,year,state,box,papers,abroad,price,body,place,photos,status,created_at,seller:profiles!seller(${WHO})`;
const ORDER = `id,listing,chat,title,photo,price,fee,total,status,test,carrier,track,why,verdict,pay_by,ship_by,confirm_by,created_at,buyer:profiles!buyer(${WHO}),seller:profiles!seller(${WHO})`;
const STATES: Record<string, string> = { neuve: mark('Neuve'), excellent: mark('Excellent état'), 'tres-bon': mark('Très bon état'), bon: mark('Bon état'), 'a-reviser': mark('À réviser') };
const STEP: Record<string, string> = { a_payer: mark('En attente de paiement'), payee: mark('Payée, à envoyer'), envoyee: mark('En route'), terminee: mark('Terminée'), litige: mark('Problème signalé'), remboursee: mark('Remboursée'), annulee: mark('Annulée') };
const FACT: Record<string, string> = { paye: mark('Paiement validé. L’argent est gardé jusqu’à la réception.'), envoye: mark('La montre est partie.'), termine: mark('Vente terminée. Le vendeur est payé.'), rembourse: mark('Commande annulée. L’acheteur est remboursé.'), litige: mark('Un problème est signalé. L’argent reste bloqué.') };
/** Un montant en centimes, sans décimales quand il tombe juste. */
export const chf = (c: number) => tr('CHF {0}', (c / 100).toLocaleString(locale(), { minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2 }));
const left = (iso: string | null) => { const h = iso ? (Date.parse(iso) - Date.now()) / 36e5 : 0; return h <= 0 ? tr('Délai passé') : h < 1 ? tr('Encore {0}', plural(Math.ceil(h * 60), 'minute')) : h < 48 ? tr('Encore {0}', plural(Math.ceil(h), 'heure')) : tr('Encore {0}', plural(Math.ceil(h / 24), 'jour')); };
const Line = ({ k, children, strong }: { k: string; children: ReactNode; strong?: boolean }) => <p className="line-m" data-strong={strong}><span>{k}</span><b>{children}</b></p>;
const pct = (fee: number) => (fee / 100).toLocaleString(locale());

/** La marketplace. Qui n'y a pas encore droit voit « Stay tuned », comme avant. */
export function Shop({ b, c }: { b: string; c: string }) {
  const { me } = useApp(), a = useData(() => get<Access>(db.rpc('market_access')), [me?.id]), look = new URLSearchParams(location.search).has('public');
  useEffect(() => { if (a.data?.in) a.load(); }, [b, c]); // les pastilles suivent la lecture
  if (!me && !a.data) return b ? <Wait /> : <Market />;
  if (!a.data) return a.error ? <Market /> : <Wait />;
  if (!a.data.in || (look && !b)) return a.data.in || !b ? <Market /> : <Missing />;
  const x = a.data, mine = (el: ReactNode) => (me ? el : <Account mode="connexion" />);
  const page = !b ? <Browse a={x} /> : b === 'annonce' ? <AdPage key={c} id={c} a={x} /> : b === 'vendre' ? mine(<Sell />) : b === 'acheter' ? mine(<Buy key={c} id={c} a={x} />) : b === 'messages' ? mine(c ? <Chat key={c} id={c} seen={a.load} /> : <Inbox />) : b === 'commandes' ? mine(c ? <OrderPage key={c} id={c} a={x} /> : <Orders />) : b === 'gestion' && me?.team ? <Manage /> : <Missing />;
  const tab = (h: string, l: string, n = 0) => <A href={h} aria-current={(h === '/marketplace' ? !b || b === 'annonce' || b === 'acheter' : h.endsWith(b) && !!b) ? 'page' : undefined}>{l}{n > 0 && <i className="badge">{n}</i>}</A>;
  return <div className="wrap page shop">
    {x.phase === 'ferme' && <p className="trial"><b>{tr('Mode test')}</b><a href="/marketplace?public">{tr('Page publique')}</a>{me?.team && <A href="/marketplace/gestion">{tr('Gérer')}</A>}</p>}
    <nav className="tabs-m" aria-label={tr('Marketplace')}>{tab('/marketplace', tr('Acheter'))}{tab('/marketplace/vendre', tr('Vendre'))}{me && <>{tab('/marketplace/messages', tr('Messages'), x.unread)}{tab('/marketplace/commandes', tr('Commandes'), x.todo)}</>}</nav>{page}</div>;
}

const Tile = ({ x }: { x: Ad }) => { const { brandName } = useApp(); return <li><A href={`/marketplace/annonce/${x.id}`}><span className="pic"><img src={photoUrl(x.photos[0].p)} alt="" loading="lazy" decoding="async" />{x.status !== 'active' && <em>{x.status === 'vendue' ? tr('Vendue') : x.status === 'reservee' ? tr('Réservée') : tr('Retirée')}</em>}</span><b>{chf(x.price * 100)}</b><span>{brandName(x.brand)} {x.model}</span><small>{[tr(STATES[x.state]), x.year].filter(Boolean).join(', ')}</small></A></li>; };
const BUDGET = [500, 1000, 2500, 5000, 10000, 25000], STEP_N = 24;
/** L'argent, en trois temps : la seule chose à comprendre avant d'acheter. */
const Three = () => <ol className="three">{[[tr('Vous payez'), tr('10-10 garde l’argent.')], [tr('Le vendeur envoie'), tr('Vous suivez le colis.')], [tr('Vous validez'), tr('Le vendeur est payé.')]].map(([t, d]) => <li key={t}><b>{t}</b><span>{d}</span></li>)}</ol>;
function Browse({ a }: { a: Access }) {
  const { brands, has, me } = useApp(), [q, setQ] = useState(''), [word, setWord] = useState(''), [max, setMax] = useState(0), [sort, setSort] = useState('neuf'), [kept, setKept] = useState(false), [n, setN] = useState(STEP_N);
  useHead(tr('Marketplace de montres entre passionnés | 10-10'), tr('Acheter et vendre des montres entre passionnés, avec un chat, des offres et un paiement gardé jusqu’à la réception.'), a.phase !== 'ouvert');
  useEffect(() => { const t = setTimeout(() => { setWord(q.replace(/[^\p{L}\p{N} .-]/gu, ' ').trim()); setN(STEP_N); }, 300); return () => clearTimeout(t); }, [q]);
  const r = useData(async () => {
    let x = db.from('listings').select(kept ? `${AD},market_saves!inner(member)` : AD).in('status', kept ? ['active', 'reservee', 'vendue'] : ['active', 'reservee']).limit(n);
    if (max) x = x.lte('price', max);
    for (const w of word.split(/\s+/).filter(Boolean).slice(0, 4)) { const s = brands.filter((y) => y.name.toLowerCase().includes(w.toLowerCase())).map((y) => y.slug).slice(0, 40); x = x.or([`model.ilike.%${w}%`, `ref.ilike.%${w}%`, ...(s.length ? [`brand.in.(${s.join()})`] : [])].join()); }
    return get<Ad[]>(sort === 'neuf' ? x.order('created_at', { ascending: false }) : x.order('price', { ascending: sort === 'bas' }));
  }, [word, max, sort, kept, n]), list = (r.data ?? []).filter((x) => !has('blocks', x.seller.id));
  return <><h1>{tr('Montres à vendre')}</h1><Three />
    <div className="sift"><label className="seek-m"><Icon n="find" /><input id="m-q" value={q} maxLength={60} onChange={(e) => setQ(e.target.value)} placeholder={tr('Marque, modèle, référence')} aria-label={tr('Chercher une annonce')} /></label>
      <select id="m-max" value={max} onChange={(e) => { setMax(+e.target.value); setN(STEP_N); }} aria-label={tr('Budget')}><option value={0}>{tr('Tous les prix')}</option>{BUDGET.map((v) => <option key={v} value={v}>{tr('Jusqu’à {0}', chf(v * 100))}</option>)}</select>
      <select id="m-sort" value={sort} onChange={(e) => setSort(e.target.value)} aria-label={tr('Trier')}><option value="neuf">{tr('Les plus récentes')}</option><option value="bas">{tr('Prix croissant')}</option><option value="haut">{tr('Prix décroissant')}</option></select>
      {me && <button type="button" className="btn line" aria-label={tr('Mes favoris')} title={tr('Mes favoris')} aria-pressed={kept} onClick={() => setKept(!kept)}><Icon n="save" fill={kept} /></button>}</div>
    {!r.data ? <Wait error={r.error} /> : list.length ? <><ul className="ads-m">{list.map((x) => <Tile key={x.id} x={x} />)}</ul>{r.data.length >= n && <p className="row mid"><button type="button" className="btn line" onClick={() => setN(n + STEP_N)}>{tr('En voir plus')}</button></p>}</>
      : <div className="empty none-m"><h3>{kept ? tr('Aucun favori') : word || max ? tr('Aucune annonce ne correspond') : tr('Aucune annonce pour l’instant')}</h3><p>{kept ? tr('Gardez une annonce pour la retrouver ici.') : word || max ? tr('Essayez un autre mot ou un budget plus large.') : tr('La première peut être la vôtre.')}</p></div>}</>;
}

function AdPage({ id, a }: { id: string; a: Access }) {
  const { me, gate, attempt, brandName, toast } = useApp(), ok = /^[0-9a-f-]{36}$/.test(id), q = useData(async () => (ok ? get<Ad | null>(db.from('listings').select(AD).eq('id', id).maybeSingle()) : null), [id]);
  const sid = q.data?.seller.id, s = useData(async () => (sid ? get<{ sold: number; watches: number } | null>(db.rpc('market_seller', { who: sid })) : null), [sid]).data, kept = useData(async () => (me && ok ? !!(await get(db.from('market_saves').select('listing').eq('listing', id).eq('member', me.id).maybeSingle())) : false), [me?.id]), [bid, setBid] = useState(false);
  useHead(q.data ? `${brandName(q.data.brand)} ${q.data.model}, ${chf(q.data.price * 100)} | 10-10` : undefined, q.data?.body.slice(0, 160) || undefined, a.phase !== 'ouvert');
  if (q.data === undefined) return <Wait error={q.error} />; const x = q.data; if (!x) return <Missing what={tr('Cette annonce')} />;
  const own = me?.id === x.seller.id, live = x.status === 'active', name = `${brandName(x.brand)} ${x.model}`, fee = Math.round((x.price * a.fee) / 100);
  const talk = (then?: (chat: string) => Promise<unknown>) => gate(tr('Créez un compte pour écrire au vendeur')) && attempt(async () => { const chat = await get<string>(db.rpc('market_ask', { l: id })); await then?.(chat); go(`/marketplace/messages/${chat}`); });
  const keep = () => gate(tr('Créez un compte pour garder une annonce')) && attempt(async () => { await get(kept.data ? db.from('market_saves').delete().eq('member', me!.id).eq('listing', id) : db.from('market_saves').insert({ listing: id })); await kept.load(); });
  const facts = [[tr('État'), tr(STATES[x.state])], [tr('Référence'), x.ref], [tr('Année'), x.year], [tr('Boîte'), x.box ? tr('Oui') : tr('Non')], [tr('Papiers'), x.papers ? tr('Oui') : tr('Non')], [tr('Où'), x.place], [tr('Envoi'), x.abroad ? tr('Suisse et étranger') : tr('Suisse')]].filter(([, v]) => v);
  return <div className="ad"><div className="shots"><Slides list={x.photos} label={name} first /></div>
    <div className="info-m"><p className="price">{chf(x.price * 100)}{!live && <em>{x.status === 'vendue' ? tr('Vendue') : x.status === 'reservee' ? tr('Réservée') : tr('Retirée')}</em>}{live && !own && <small>{tr('{0} avec les frais de service', chf(x.price * 100 + fee))}</small>}</p><h1>{name}</h1>
      {own ? <div className="acts-m">{live || x.status === 'retiree' ? <><A className="btn" href={`/marketplace/vendre?annonce=${id}`}>{tr('Modifier')}</A><button type="button" className="btn line" onClick={() => attempt(async () => { await get(db.from('listings').update({ status: live ? 'retiree' : 'active' }).eq('id', id)); await q.load(); }, live ? tr('Annonce retirée.') : tr('Annonce remise en ligne.'))}>{live ? tr('Retirer de la vente') : tr('Remettre en vente')}</button></> : <A className="btn line" href="/marketplace/commandes">{tr('Voir la commande')}</A>}</div>
        : <><div className="acts-m">{live && <button type="button" className="btn go" onClick={() => gate(tr('Créez un compte pour acheter')) && go(`/marketplace/acheter/${id}`)}>{tr('Acheter')}</button>}<button type="button" className="btn line" onClick={() => talk()}><Icon n="chat" />{tr('Écrire au vendeur')}</button>{live && <button type="button" className="btn line" aria-expanded={bid} onClick={() => (me ? setBid(!bid) : gate(tr('Créez un compte pour faire une offre')))}>{tr('Faire une offre')}</button>}</div>
          {bid && live && <Bid top={x.price} send={(v) => talk(async (chat) => { await get(db.rpc('market_offer', { c: chat, francs: v })); toast(tr('Offre envoyée.')); })} />}
          {live && <Three />}</>}
      <dl className="facts facts-m">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>{x.body && <p className="body">{x.body}</p>}
      <div className="who-m"><By who={x.seller}>{s ? [s.sold ? plural(s.sold, 'montre vendue', 'montres vendues') : tr('Première vente'), s.watches ? tr('{0} dans sa collection', plural(s.watches, 'montre')) : ''].filter(Boolean).join(', ') : ' '}</By></div>
      <p className="tools">{!own && <button type="button" className="text" aria-pressed={!!kept.data} onClick={keep}><Icon n="save" fill={!!kept.data} />{kept.data ? tr('Gardée') : tr('Garder')}</button>}{a.phase === 'ouvert' && <Share path={`/marketplace/annonce/${id}`}>{tr('Partager')}</Share>}{own ? (live || x.status === 'retiree') && <Remove what={tr('Supprimer l’annonce')} run={async () => { const g = await get<unknown[]>(db.from('listings').delete().eq('id', id).select('id')); if (!g.length) throw new Error(tr('Une commande est liée à cette annonce : retirez-la plutôt de la vente.')); await db.storage.from('photos').remove(x.photos.map((p) => p.p)); go('/marketplace/vendre', true); }} /> : <Report kind="listings" id={id} path={`/marketplace/annonce/${id}`} />}<small className="mut">{ago(x.created_at)}</small></p></div></div>;
}
/** Un montant en francs entiers. */
function Bid({ top, send, label = tr('Envoyer l’offre') }: { top: number; send: (v: number) => unknown; label?: string }) {
  const [v, setV] = useState(''), [busy, setBusy] = useState(false), n = Math.round(+v.replace(/[^\d]/g, ''));
  return <form className="bid" onSubmit={async (e) => { e.preventDefault(); if (busy || n < 20) return; setBusy(true); await send(n); setBusy(false); }}><label>{tr('Votre prix')}<span className="unit"><i>CHF</i><input id="m-bid" inputMode="numeric" autoFocus autoComplete="off" maxLength={9} value={v} onChange={(e) => setV(e.target.value)} placeholder={String(top)} /></span></label><button className="btn" disabled={busy || n < 20 || n > 500000}>{label}</button></form>;
}

function Sell() {
  const p = new URLSearchParams(location.search), [edit] = useState(p.get('annonce') ?? ''), { me } = useApp(), q = useData(async () => (edit ? get<Ad | null>(db.from('listings').select(AD).eq('id', edit).maybeSingle()) : null), [edit]);
  useHead(`${edit ? tr('Modifier l’annonce') : tr('Vendre une montre')} | 10-10`, undefined, true);
  if (q.data === undefined) return <Wait error={q.error} />; if (edit && (!q.data || q.data.seller.id !== me!.id || !['active', 'retiree'].includes(q.data.status))) return <Missing what={tr('Cette annonce')} />;
  return q.data ? <SellForm x={q.data} /> : <MyAds />;
}
/** Ce que je vends déjà, et de quoi ajouter une montre. */
function MyAds() {
  const { me } = useApp(), [add, setAdd] = useState(false), q = useData(() => get<Ad[]>(db.from('listings').select(AD).eq('seller', me!.id).order('created_at', { ascending: false }).limit(200)), []);
  if (!q.data) return <Wait error={q.error} />; if (add || !q.data.length) return <SellForm />;
  return <><div className="between-m"><h1>{tr('Mes annonces')}</h1><button type="button" className="btn" onClick={() => setAdd(true)}><Icon n="plus" />{tr('Vendre une montre')}</button></div><ul className="ads-m">{q.data.map((x) => <Tile key={x.id} x={x} />)}</ul></>;
}
function SellForm({ x }: { x?: Ad }) {
  const { me, attempt, brandName, toast } = useApp(), s = usePics(x?.photos), [v, setV] = useState<Sort>(x ? { brand: x.brand, model: x.model, ref: x.ref } : NONE), [from, setFrom] = useState<Watch>(), [ask, setAsk] = useState(false), [busy, setBusy] = useState(false), [state, setState] = useState(x?.state ?? ''), [price, setPrice] = useState(x ? String(x.price) : '');
  const mine = useData(() => get<Watch[]>(db.from('watches').select('*').eq('owner', me!.id).order('created_at', { ascending: false })), []).data ?? [], n = Math.round(+price.replace(/[^\d]/g, ''));
  // Une montre de la collection apporte ses photos, en copie : l'annonce et la collection vivent chacune leur vie.
  const pick = (k: Sort, w?: Watch) => { setV(k); setFrom(w); setAsk(false); if (w && !s.pics.length && w.photos.length) attempt(async () => { await s.add(await Promise.all(w.photos.map((y) => fetch(photoUrl(y.p)).then((r) => { if (!r.ok) throw new Error(tr('Connexion impossible. Vérifiez votre réseau et réessayez.')); return r.blob(); })))); }); };
  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); if (busy || s.busy) return; const f = new FormData(e.currentTarget), t = (k: string) => String(f.get(k) ?? '').trim();
    if (!s.pics.length) return toast(tr('Ajoutez au moins une photo.')); if (!v.brand || !v.model) return setAsk(true); if (!state) return toast(tr('Choisissez l’état de la montre.')); if (n < 20 || n > 500000) return toast(tr('Indiquez un prix entre CHF 20 et CHF 500 000.'));
    setBusy(true); let id = x?.id ?? '';
    const work = () => attempt(() => sendPics(me!.id, s.pics, async (photos) => {
      const row = { brand: v.brand, model: v.model, ref: t('ref'), year: Number(t('year')) || null, state, price: n, body: t('body'), place: t('place'), box: f.has('box'), papers: f.has('papers'), abroad: f.has('abroad'), photos };
      if (x) { const r = await get<unknown[]>(db.from('listings').update(row).eq('id', x.id).select('id')); if (!r.length) throw new Error(tr('Cette annonce ne peut plus être modifiée.')); const gone = x.photos.filter((o) => !photos.some((y) => y.p === o.p)).map((o) => o.p); if (gone.length) await db.storage.from('photos').remove(gone); }
      else id = (await get<{ id: string }>(db.from('listings').insert({ ...row, watch: from?.id ?? null }).select('id').single())).id;
    }), x ? tr('Annonce modifiée.') : undefined);
    if (x ? await work() : await launch({ img: s.pics[0].p, ticks: 60, wait: tr('Un instant…'), ok: tr('Votre annonce est en ligne.'), sub: `${brandName(v.brand)} ${v.model}` }, work)) go(`/marketplace/annonce/${id}`, true); setBusy(false);
  };
  const tag = <Tag v={v} empty={tr('Quelle montre ?')} onClick={() => setAsk(true)} />;
  return <form className="sell" onSubmit={save} noValidate><h1>{x ? tr('Modifier l’annonce') : tr('Vendre une montre')}</h1>{!s.pics.length && <p className="mut">{tr('Photographiez le cadran, le fond, le bracelet et les défauts.')}</p>}
    <Picker s={s} id="m-file" over={tag} ready={() => { if (!v.brand) setAsk(true); }}>{!!mine.length && !v.brand && <button type="button" className="btn line" onClick={() => setAsk(true)}>{tr('Depuis ma collection')}</button>}</Picker>
    {(s.pics.length > 0 || v.brand) && <div className="fields">{!s.pics.length && tag}
      <label>{tr('Prix')}<span className="unit"><i>CHF</i><input id="m-price" inputMode="numeric" autoComplete="off" maxLength={9} value={price} onChange={(e) => setPrice(e.target.value)} /></span>{n >= 20 && <small>{tr('Vous recevez {0}, moins les frais de carte.', chf(n * 100))}</small>}</label>
      <div className="pick" role="group" aria-label={tr('État')}><b>{tr('État')}</b><ul className="pills">{Object.entries(STATES).map(([k, l]) => <li key={k}><button type="button" aria-pressed={state === k} onClick={() => setState(k)}>{tr(l)}</button></li>)}</ul></div>
      <div className="two"><label>{tr('Référence')}<input name="ref" id="m-ref" key={v.ref} defaultValue={v.ref} maxLength={40} autoComplete="off" spellCheck={false} placeholder={tr('Facultatif')} /></label><label>{tr('Année')}<input name="year" type="number" min={1700} max={2100} inputMode="numeric" defaultValue={x?.year ?? from?.year ?? ''} placeholder={tr('Facultatif')} /></label></div>
      <label>{tr('Description')}<textarea name="body" id="m-body" rows={5} maxLength={2000} defaultValue={x?.body} placeholder={tr('Dernière révision, rayures, bracelet d’origine, pourquoi vous la vendez')} /></label>
      <label>{tr('Où')}<input name="place" maxLength={60} defaultValue={x?.place ?? me!.city} placeholder={tr('Lausanne')} /></label>
      <div>{([['box', tr('Boîte d’origine'), '', x?.box], ['papers', tr('Papiers ou carte'), tr('Cachez le numéro de série sur les photos.'), x?.papers], ['abroad', tr('Envoi à l’étranger'), tr('Sinon, l’annonce reste réservée à la Suisse.'), x?.abroad]] as const).map(([k, l, d, on]) => <label key={k} className="switch"><span><b>{l}</b>{d && <small>{d}</small>}</span><input type="checkbox" role="switch" name={k} defaultChecked={!!on} /></label>)}</div>
      <button className="btn go" disabled={busy || s.busy}>{busy ? tr('Un instant…') : x ? tr('Enregistrer') : tr('Mettre en vente')}</button><p className="mut">{tr('Votre montre, authentique, comme sur les photos.')}</p></div>}
    {ask && <Choose photo={s.pics[0] && (s.pics[0].blob ? s.pics[0].p : photoUrl(s.pics[0].p))} mine={x ? [] : mine} need refs done={pick} close={() => setAsk(false)} />}</form>;
}

const LANDS = ['CH', 'FR', 'DE', 'IT', 'AT', 'LI', 'BE', 'LU', 'NL', 'ES', 'PT', 'GB'];
function Buy({ id, a }: { id: string; a: Access }) {
  const { me, attempt, brandName } = useApp(), [busy, setBusy] = useState(false);
  const q = useData(async () => { const [x, last, offers] = await Promise.all([get<Ad | null>(db.from('listings').select(AD).eq('id', id).maybeSingle()), get<Record<string, string>[]>(db.from('market_orders').select('to:market_addresses(name,street,zip,city,country)').eq('buyer', me!.id).order('created_at', { ascending: false }).limit(1)), get<Offer[]>(db.from('market_offers').select('id,amount,status,ends_at,author,c:market_chats!inner(listing,buyer)').eq('c.listing', id).eq('c.buyer', me!.id).eq('status', 'acceptee').gt('ends_at', new Date().toISOString()).limit(1))]); return { x, to: (last[0]?.to ?? null) as unknown as Record<string, string> | null, deal: offers[0] }; }, [id]);
  useHead(`${tr('Acheter')} | 10-10`, undefined, true);
  if (!q.data) return <Wait error={q.error} />; const { x, to, deal } = q.data; if (!x || x.seller.id === me!.id || x.status === 'vendue' || x.status === 'retiree') return <Missing what={tr('Cette annonce')} />;
  const price = (deal?.amount ?? x.price) * 100, fee = Math.round((price * a.fee) / 1e4);
  const send = async (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); if (busy) return; const f = Object.fromEntries(new FormData(e.currentTarget)); setBusy(true); await attempt(async () => { go(`/marketplace/commandes/${await get<string>(db.rpc('market_buy', { l: id, dest: f }))}`, true); }); setBusy(false); };
  const land = new Intl.DisplayNames([locale()], { type: 'region' });
  return <form className="buy" onSubmit={send}><h1>{tr('Votre achat')}</h1><div className="with-m"><img src={photoUrl(x.photos[0].p)} alt="" /><div><b>{brandName(x.brand)} {x.model}</b><small>{tr('Vendue par @{0}', x.seller.handle)}</small></div></div>
    <div className="bill"><Line k={deal ? tr('Prix convenu') : tr('Prix')}>{chf(price)}</Line><Line k={tr('Frais de service, {0} %', pct(a.fee))}>{chf(fee)}</Line><Line strong k={tr('Total')}>{chf(price + fee)}</Line></div>
    <h2>{tr('Où l’envoyer ?')}</h2><div className="fields"><label>{tr('Nom et prénom')}<input name="name" required minLength={2} maxLength={80} autoComplete="name" defaultValue={to?.name} /></label><label>{tr('Rue et numéro')}<input name="street" required minLength={3} maxLength={120} autoComplete="street-address" defaultValue={to?.street} /></label>
      <div className="two"><label>{tr('Code postal')}<input name="zip" required minLength={3} maxLength={12} autoComplete="postal-code" defaultValue={to?.zip} /></label><label>{tr('Ville')}<input name="city" required minLength={2} maxLength={80} autoComplete="address-level2" defaultValue={to?.city} /></label></div>
      {x.abroad ? <label>{tr('Pays')}<select name="country" defaultValue={to?.country ?? 'CH'}>{LANDS.map((l) => <option key={l} value={l}>{land.of(l)}</option>)}</select></label> : <input type="hidden" name="country" value="CH" />}
      <button className="btn go" disabled={busy}>{busy ? tr('Un instant…') : tr('Continuer vers le paiement')}</button><p className="mut">{tr('Le vendeur voit votre adresse seulement après le paiement.')}</p></div></form>;
}

interface Row { id: string; last_at: string; buyer_seen: string; seller_seen: string; buyer: Who; seller: Who; ad: Pick<Ad, 'brand' | 'model' | 'photos' | 'price' | 'status'>; last: { author: string | null; kind: string; body: string; created_at: string }[] }
const said = (m?: { kind: string; body: string }) => (!m ? tr('Nouvelle conversation') : m.kind === 'photo' ? tr('Photo') : m.kind === 'offre' ? tr('Offre') : m.kind === 'fait' ? tr(FACT[m.body] ?? m.body) : m.body);
function Inbox() {
  const { me, brandName, has } = useApp(), q = useData(() => get<Row[]>(db.from('market_chats').select(`id,last_at,buyer_seen,seller_seen,buyer:profiles!buyer(${WHO}),seller:profiles!seller(${WHO}),ad:listings!listing(brand,model,photos,price,status),last:market_messages(author,kind,body,created_at)`).order('last_at', { ascending: false }).order('id', { referencedTable: 'market_messages', ascending: false }).limit(1, { referencedTable: 'market_messages' }).limit(100)), []);
  useHead(`${tr('Messages')} | 10-10`, undefined, true); if (!q.data) return <Wait error={q.error} />;
  const list = q.data.filter((c) => (c.last.length || c.buyer.id === me!.id) && [c.buyer.id, c.seller.id].includes(me!.id) && !has('blocks', c.buyer.id) && !has('blocks', c.seller.id));
  return <><h1>{tr('Messages')}</h1>{list.length ? <ul className="inbox">{list.map((c) => { const buy = c.buyer.id === me!.id, o = buy ? c.seller : c.buyer, m = c.last[0], fresh = m && m.author !== me!.id && m.created_at > (buy ? c.buyer_seen : c.seller_seen); return <li key={c.id} data-new={fresh}><A href={`/marketplace/messages/${c.id}`}><img src={photoUrl(c.ad.photos[0].p)} alt="" loading="lazy" /><span><b>@{o.handle}</b><small>{brandName(c.ad.brand)} {c.ad.model}, {chf(c.ad.price * 100)}</small><span className="cut">{said(m)}</span></span><time>{ago(c.last_at)}</time></A></li>; })}</ul>
    : <div className="empty none-m"><h3>{tr('Aucun message')}</h3><p>{tr('Écrivez à un vendeur depuis son annonce : la conversation s’ouvrira ici.')}</p></div>}</>;
}
interface Msg { id: number; author: string | null; kind: string; body: string; created_at: string; offer: Offer | null }
function Chat({ id, seen }: { id: string; seen: () => unknown }) {
  const { me, attempt, brandName } = useApp(), ok = /^[0-9a-f-]{36}$/.test(id), end = useRef<HTMLDivElement>(null), count = useRef(0), [text, setText] = useState(''), [bid, setBid] = useState(false), [busy, setBusy] = useState(false), urls = useRef(new Map<string, string>());
  const q = useData(async () => {
    if (!ok) return null;
    const [c, m, o] = await Promise.all([get<{ buyer: Who; seller: Who; ad: Ad } | null>(db.from('market_chats').select(`buyer:profiles!buyer(${WHO}),seller:profiles!seller(${WHO}),ad:listings!listing(${AD})`).eq('id', id).maybeSingle()), get<Msg[]>(db.from('market_messages').select('id,author,kind,body,created_at,offer:market_offers(id,author,amount,status,ends_at)').eq('chat', id).order('id', { ascending: false }).limit(200)), get<Order[]>(db.from('market_orders').select(ORDER).eq('chat', id).not('status', 'in', '(annulee,remboursee)').order('created_at', { ascending: false }).limit(1))]);
    if (!c) return null; const need = m.filter((y) => y.kind === 'photo' && !urls.current.has(y.body)).map((y) => y.body);
    if (need.length) for (const s of (await db.storage.from('market').createSignedUrls(need, 3600)).data ?? []) if (s.path && s.signedUrl) urls.current.set(s.path, s.signedUrl);
    if (m.length !== count.current) { await db.rpc('market_seen', { c: id }); seen(); } return { ...c, list: m.reverse(), order: o[0] };
  }, [id]);
  useEffect(() => { const t = setInterval(() => { if (!document.hidden) q.load(); }, 6000); return () => clearInterval(t); }, [q.load]);
  const n = q.data?.list.length ?? 0; useEffect(() => { if (n === count.current) return; end.current?.scrollIntoView({ block: 'nearest' }); count.current = n; }, [n]);
  useHead(`${tr('Messages')} | 10-10`, undefined, true);
  if (q.data === undefined) return <Wait error={q.error} />; if (!q.data) return <Missing what={tr('Cette conversation')} />;
  const { buyer, seller, ad, list, order } = q.data, buy = buyer.id === me!.id, judge = !buy && seller.id !== me!.id, o = buy ? seller : buyer, live = ad.status === 'active', deal = list.map((m) => m.offer).filter((y) => y?.status === 'acceptee' && Date.parse(y.ends_at) > Date.now()).at(-1);
  const act = async (f: () => Promise<unknown>) => { if (busy) return false; setBusy(true); const r = await attempt(async () => { await f(); await q.load(); }); setBusy(false); return r; };
  const say = async (e: FormEvent) => { e.preventDefault(); const t = text.trim(); if (t && (await act(() => get(db.rpc('market_say', { c: id, what: t }))))) setText(''); };
  const pic = (f?: File) => f && act(async () => { const s = await shrink(f, 1600), path = `${me!.id}/${id}/${crypto.randomUUID()}.jpg`, up = await db.storage.from('market').upload(path, s.blob, { contentType: 'image/jpeg' }); if (up.error) throw new Error(tr('La photo n’a pas pu être envoyée.')); await get(db.rpc('market_say', { c: id, what: path, pic: true })); });
  const WAS: Record<string, string> = { acceptee: tr('Acceptée'), refusee: tr('Refusée'), retiree: tr('Retirée'), expiree: tr('Expirée') };
  return <div className="chat-m"><header><A className="with-m" href={`/marketplace/annonce/${ad.id}`}><img src={photoUrl(ad.photos[0].p)} alt="" /><div><b>{brandName(ad.brand)} {ad.model}</b><small>{chf(ad.price * 100)}{!live && `, ${ad.status === 'vendue' ? tr('Vendue') : ad.status === 'reservee' ? tr('Réservée') : tr('Retirée')}`}</small></div></A><A className="at" href={`/m/${o.handle}`}>@{o.handle}</A>
      {order ? <A className="btn" href={`/marketplace/commandes/${order.id}`}>{order.status === 'a_payer' && buy ? tr('Payer') : tr('Voir la commande')}</A> : buy && live && <A className="btn" href={`/marketplace/acheter/${ad.id}`}>{tr('Acheter à {0}', chf((deal?.amount ?? ad.price) * 100))}</A>}</header>
    <ol className="talk-m" role="log" aria-label={tr('Conversation avec @{0}', o.handle)}>{!list.length && <li data-kind="fait">{buy ? tr('Posez votre question. Demandez une photo du fond ou la date de la dernière révision.') : tr('Pas encore de message.')}</li>}
      {list.map((m) => { const mine = m.author === me!.id, f = m.offer, open = f?.status === 'ouverte' && Date.parse(f.ends_at) > Date.now(); return <li key={m.id} data-mine={mine} data-kind={m.kind}>{m.kind === 'fait' ? tr(FACT[m.body] ?? m.body) : m.kind === 'photo' ? <a href={urls.current.get(m.body)} target="_blank" rel="noreferrer"><img src={urls.current.get(m.body)} alt={tr('Photo envoyée dans la conversation')} loading="lazy" /></a>
        : f ? <><small>{mine ? tr('Votre offre') : tr('Offre de @{0}', o.handle)}</small><b className="price">{chf(f.amount * 100)}</b>{open && !judge ? (mine ? <button type="button" className="text" disabled={busy} onClick={() => act(() => get(db.rpc('market_answer', { o: f.id, yes: false })))}>{tr('Retirer l’offre')}</button> : <span className="row"><button type="button" className="btn" disabled={busy} onClick={() => act(() => get(db.rpc('market_answer', { o: f.id, yes: true })))}>{tr('Accepter')}</button><button type="button" className="btn line" disabled={busy} onClick={() => act(() => get(db.rpc('market_answer', { o: f.id, yes: false })))}>{tr('Refuser')}</button></span>) : <small>{open ? tr('En attente') : WAS[f.status] ?? tr('Expirée')}</small>}</> : m.body}<time>{ago(m.created_at)}</time></li>; })}</ol>
    {!judge && <footer>{!order && <p className="mut">{tr('Payez toujours sur 10-10. Ailleurs, vous n’êtes pas protégé.')}</p>}{bid && live && <Bid top={ad.price} send={async (v) => { if (await act(() => get(db.rpc('market_offer', { c: id, francs: v })))) setBid(false); }} />}
      <form className="say-m" onSubmit={say}><label className="round" aria-label={tr('Envoyer une photo')}><Icon n="camera" /><input type="file" accept="image/*" className="hid" disabled={busy} onChange={(e) => { pic(e.target.files?.[0]); e.target.value = ''; }} /></label>{live && !order && <button type="button" className="btn line" aria-expanded={bid} onClick={() => setBid(!bid)}>{tr('Offre')}</button>}<input id="m-say" value={text} maxLength={1000} autoComplete="off" onChange={(e) => setText(e.target.value)} placeholder={tr('Votre message')} aria-label={tr('Votre message')} /><button className="round" disabled={busy || !text.trim()} aria-label={tr('Envoyer')}><Icon n="right" /></button></form></footer>}<div ref={end} /></div>;
}

/** Le titre d'une commande dit ce qui se passe, ou ce qu'il faut faire. */
const headline = (status: string, buy: boolean) => (buy ? { a_payer: tr('Payez pour confirmer'), payee: tr('Le vendeur prépare le colis'), envoyee: tr('Votre montre est en route'), terminee: tr('Achat terminé') } : { a_payer: tr('L’acheteur est en train de payer'), payee: tr('Envoyez la montre'), envoyee: tr('La montre est en route'), terminee: tr('Vente terminée') } as Record<string, string>)[status] ?? tr(STEP[status]);
function Orders() {
  const { me } = useApp(), q = useData(() => get<Order[]>(db.from('market_orders').select(ORDER).or(`buyer.eq.${me!.id},seller.eq.${me!.id}`).neq('status', 'annulee').order('created_at', { ascending: false }).limit(200)), []);
  useHead(`${tr('Commandes')} | 10-10`, undefined, true); if (!q.data) return <Wait error={q.error} />;
  const mine = (o: Order) => o.buyer?.id === me!.id, todo = (o: Order) => (mine(o) ? o.status === 'a_payer' || o.status === 'envoyee' : o.status === 'payee');
  const block = (t: string, l: Order[]) => !!l.length && <section><h2>{t}</h2><ul className="inbox">{[...l].sort((x, y) => +todo(y) - +todo(x)).map((o) => <li key={o.id} data-new={todo(o)}><A href={`/marketplace/commandes/${o.id}`}><img src={photoUrl(o.photo)} alt="" loading="lazy" /><span><b>{o.title}</b><span className="cut">{headline(o.status, mine(o))}</span></span><b>{chf(mine(o) ? o.total : o.price)}</b></A></li>)}</ul></section>;
  return <><h1>{tr('Commandes')}</h1>{block(tr('Mes achats'), q.data.filter(mine))}{block(tr('Mes ventes'), q.data.filter((o) => !mine(o)))}{!q.data.length && <div className="empty none-m"><h3>{tr('Aucune commande')}</h3><p>{tr('Vos achats et vos ventes apparaîtront ici.')}</p></div>}</>;
}
const WAY = ['payee', 'envoyee', 'recue'];
function OrderPage({ id, a }: { id: string; a: Access }) {
  const { me, attempt } = useApp(), ok = /^[0-9a-f-]{36}$/.test(id), [busy, setBusy] = useState(false), [bad, setBad] = useState(false), q = useData(async () => (ok ? get<(Order & { to: Record<string, string> | null }) | null>(db.from('market_orders').select(`${ORDER},to:market_addresses(name,street,zip,city,country)`).eq('id', id).maybeSingle()) : null), [id]);
  useHead(`${tr('Commande')} | 10-10`, undefined, true); if (q.data === undefined) return <Wait error={q.error} />; const o = q.data; if (!o) return <Missing what={tr('Cette commande')} />;
  const buy = o.buyer?.id === me!.id, sell = o.seller?.id === me!.id, other = buy ? o.seller : o.buyer, late = o.status === 'a_payer' && Date.parse(o.pay_by) < Date.now(), at = o.status === 'terminee' ? 2 : o.status === 'envoyee' || o.status === 'litige' ? 1 : o.status === 'payee' ? 0 : -1;
  const act = async (f: () => PromiseLike<{ data: unknown; error: { message: string; code?: string } | null }>, done?: string) => { if (busy) return; setBusy(true); await attempt(async () => { await get(f()); await q.load(); }, done); setBusy(false); };
  const ship = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const f = new FormData(e.currentTarget); act(() => db.rpc('market_ship', { o: id, by_: String(f.get('by')), no_: String(f.get('no')) }), tr('C’est noté, l’acheteur est prévenu.')); };
  const wrong = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); act(() => db.rpc('market_problem', { o: id, what: String(new FormData(e.currentTarget).get('why')) }), tr('Signalé. L’argent reste bloqué.')); setBad(false); };
  return <div className="order-m"><h1>{late ? tr('Réservation terminée') : headline(o.status, !sell)}</h1><A className="with-m" href={o.listing ? `/marketplace/annonce/${o.listing}` : '/marketplace'}><img src={photoUrl(o.photo)} alt="" /><div><b>{o.title}</b><small>{buy ? tr('Vendue par @{0}', other?.handle ?? '?') : tr('Achetée par @{0}', other?.handle ?? '?')}</small></div></A>
    {at >= 0 && <ol className="way-m" aria-label={tr('Avancement')}>{WAY.map((k, i) => <li key={k} data-on={i <= at}>{[tr('Payée'), tr('Envoyée'), tr('Reçue')][i]}</li>)}</ol>}
    {o.status === 'a_payer' && buy && !late && <section><p>{tr('Elle vous est réservée.')} <b>{left(o.pay_by)}</b></p>{o.test ? <button type="button" className="btn go" disabled={busy} onClick={() => act(() => db.rpc('market_pay_test', { o: id }), tr('Paiement validé.'))}>{tr('Payer {0} (essai, sans argent)', chf(o.total))}</button> : <p className="mut">{tr('Le paiement par carte n’est pas encore relié.')}</p>}<button type="button" className="text" disabled={busy} onClick={() => act(() => db.rpc('market_cancel', { o: id }), tr('Achat annulé.'))}>{tr('Renoncer à cet achat')}</button></section>}
    {late && buy && o.listing && <section><p>{tr('Les 30 minutes sont passées. Vous pouvez recommencer si elle est encore en vente.')}</p><A className="btn" href={`/marketplace/annonce/${o.listing}`}>{tr('Revoir l’annonce')}</A></section>}
    {o.status === 'a_payer' && sell && !late && <section><p>{tr('Il a 30 minutes. N’envoyez rien avant.')}</p></section>}
    {o.status === 'payee' && (sell ? <section><p>{tr('La montre est payée. Envoyez-la à cette adresse, avec suivi et assurance.')} <b>{left(o.ship_by)}</b></p>{o.to && <address><b>{o.to.name}</b><br />{o.to.street}<br />{o.to.zip} {o.to.city}<br />{new Intl.DisplayNames([locale()], { type: 'region' }).of(o.to.country)}</address>}
      <form className="fields" onSubmit={ship}><div className="two"><label>{tr('Transporteur')}<input name="by" id="m-by" required maxLength={40} defaultValue={tr('La Poste')} /></label><label>{tr('Numéro de suivi')}<input name="no" id="m-no" required minLength={4} maxLength={60} autoComplete="off" /></label></div><button className="btn go" disabled={busy}>{tr('J’ai envoyé la montre')}</button></form><Remove what={tr('Annuler et rembourser l’acheteur')} yes={tr('Oui, rembourser')} done={tr('Acheteur remboursé.')} run={async () => { await get(db.rpc('market_cancel', { o: id })); await q.load(); }} /></section>
      : <section><p>{tr('S’il n’envoie rien à temps, vous êtes remboursé.')} <b>{left(o.ship_by)}</b></p></section>)}
    {['envoyee', 'litige', 'terminee'].includes(o.status) && o.track && <p className="track-m"><span>{tr('Suivi')}</span> <b>{o.carrier}, {o.track}</b></p>}
    {o.status === 'envoyee' && (buy ? <section><p>{tr('À l’arrivée, vérifiez la montre puis validez. Sans réponse de votre part, l’achat se valide tout seul.')} <b>{left(o.confirm_by)}</b></p><div className="acts-m"><button type="button" className="btn go" disabled={busy} onClick={() => act(() => db.rpc('market_receive', { o: id }), tr('Merci. Le vendeur est payé.'))}>{tr('Tout est bon, je valide')}</button><button type="button" className="btn line" aria-expanded={bad} onClick={() => setBad(!bad)}>{tr('Signaler un problème')}</button></div>
      {bad && <form className="fields" onSubmit={wrong}><label>{tr('Que se passe-t-il ?')}<textarea name="why" id="m-why" rows={4} required minLength={10} maxLength={1000} placeholder={tr('Colis vide, montre différente, défaut non indiqué')} /></label><button className="btn" disabled={busy}>{tr('Signaler et bloquer l’argent')}</button></form>}</section> : <section><p>{tr('Vous êtes payé dès que l’acheteur valide, ou à la fin du délai.')} <b>{left(o.confirm_by)}</b></p></section>)}
    {o.status === 'litige' && <section><p className="body">{o.why}</p><p>{tr('L’argent reste bloqué. Trouvez un accord dans le chat, sinon 10-10 décide.')}</p>{buy && <button type="button" className="btn line" disabled={busy} onClick={() => act(() => db.rpc('market_receive', { o: id }), tr('Merci. Le vendeur est payé.'))}>{tr('C’est réglé, je valide')}</button>}{sell && <Remove what={tr('Annuler et rembourser l’acheteur')} yes={tr('Oui, rembourser')} done={tr('Acheteur remboursé.')} run={async () => { await get(db.rpc('market_cancel', { o: id })); await q.load(); }} />}{!buy && !sell && me!.team && <Judge o={id} done={q.load} />}</section>}
    {o.status === 'terminee' && <section><p>{sell ? tr('L’argent part vers votre compte bancaire.') : tr('Vous pouvez l’ajouter à votre collection.')}</p>{buy && me && <A className="btn line" href={`/m/${me.handle}`}>{tr('Aller à mon profil')}</A>}</section>}
    {o.status === 'remboursee' && <section><p>{buy ? tr('Tout revient sur votre carte, frais compris.') : tr('L’acheteur est remboursé. Vous pouvez remettre la montre en vente.')}</p></section>}{o.verdict && <p className="mut">{tr('Décision de 10-10 : {0}', o.verdict)}</p>}
    <div className="bill"><Line k={tr('Prix')}>{chf(o.price)}</Line>{!sell && <><Line k={tr('Frais de service')}>{chf(o.fee)}</Line><Line strong k={tr('Total')}>{chf(o.total)}</Line></>}</div>
    {o.chat && (buy || sell || o.status === 'litige') && <A className="btn line" href={`/marketplace/messages/${o.chat}`}><Icon n="chat" />{buy ? tr('Écrire au vendeur') : sell ? tr('Écrire à l’acheteur') : 'Ouvrir le chat'}</A>}{o.test && !a.test && <p className="mut">{tr('Commande d’essai.')}</p>}</div>;
}

/* Ce qui suit n'est vu que par l'équipe : en français. */
function Judge({ o, done }: { o: string; done: () => unknown }) {
  const { attempt } = useApp(), [note, setNote] = useState(''), end = (back: boolean) => attempt(async () => { await get(db.rpc('market_settle', { o, back, note })); await done(); }, 'Litige réglé.');
  return <div className="fields judge"><label>Votre décision, lue par les deux<textarea id="m-note" rows={3} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} /></label><p className="row"><button type="button" className="btn" disabled={note.trim().length < 5} onClick={() => end(true)}>Rembourser l’acheteur</button><button type="button" className="btn line" disabled={note.trim().length < 5} onClick={() => end(false)}>Payer le vendeur</button></p></div>;
}
function Manage() {
  const { attempt } = useApp(), [h, setH] = useState(''), q = useData(async () => { const [set, testers, orders] = await Promise.all([get<{ phase: string; pay: string }>(db.from('market_settings').select('phase,pay').single()), get<{ who: Who }[]>(db.from('market_testers').select(`who:profiles!member(${WHO})`).order('created_at')), get<Order[]>(db.from('market_orders').select(ORDER).order('created_at', { ascending: false }).limit(100))]); return { set, testers, orders }; }, []);
  useHead('Gestion de la marketplace | 10-10', undefined, true); if (!q.data) return <Wait error={q.error} />; const { set, testers, orders } = q.data, war = orders.filter((o) => o.status === 'litige'), stripe = set.pay === 'stripe';
  const tester = (x: string, yes: boolean) => attempt(async () => { await get(db.rpc('market_tester', { h: x, yes })); setH(''); await q.load(); }, yes ? 'Ajouté. Cette personne voit maintenant la marketplace.' : 'Retiré.');
  const phase = (p: string, t: string) => <li key={p}><button type="button" aria-pressed={set.phase === p} disabled={!stripe && p !== 'ferme'} onClick={() => attempt(async () => { await get(db.rpc('market_phase', { p })); await q.load(); }, t)}>{t}</button></li>;
  return <><h1>Gestion</h1><section><h2>Qui peut entrer</h2><ul className="pills">{phase('ferme', 'Vous et vos testeurs')}{phase('fondateurs', 'Les 100 fondateurs')}{phase('ouvert', 'Tout le monde')}</ul>{!stripe && <p className="mut">L’ouverture se débloque une fois Stripe relié : personne ne peut acheter pour de vrai avant.</p>}</section>
    <section><h2>Testeurs</h2><p className="mut">Il faut deux comptes pour essayer une vente. Ajoutez un ami par son pseudo.</p><form className="row" onSubmit={(e) => { e.preventDefault(); if (h.trim()) tester(h, true); }}><input id="m-tester" value={h} maxLength={24} onChange={(e) => setH(e.target.value)} placeholder="@pseudo" aria-label="Pseudo du testeur" autoCapitalize="off" /><button className="btn">Ajouter</button></form>{!!testers.length && <ul className="people">{testers.map(({ who }) => <li key={who.id}><By who={who} /><button type="button" className="btn line" onClick={() => tester(who.handle, false)}>Retirer</button></li>)}</ul>}</section>
    <section><h2>Litiges</h2>{war.length ? <ul className="inbox">{war.map((o) => <li key={o.id} data-new><A href={`/marketplace/commandes/${o.id}`}><img src={photoUrl(o.photo)} alt="" /><span><b>{o.title}</b><small>@{o.buyer?.handle} contre @{o.seller?.handle}, {chf(o.total)}</small><span className="cut">{o.why}</span></span></A></li>)}</ul> : <p className="mut">Aucun litige.</p>}</section>
    <section><h2>Commandes</h2>{orders.length ? <ul className="inbox">{orders.map((o) => <li key={o.id}><A href={`/marketplace/commandes/${o.id}`}><img src={photoUrl(o.photo)} alt="" loading="lazy" /><span><b>{o.title}</b><small>@{o.buyer?.handle ?? 'supprimé'} achète à @{o.seller?.handle ?? 'supprimé'}</small><span className="cut">{tr(STEP[o.status])}, {chf(o.total)}{o.test ? ', essai' : ''}</span></span><time>{ago(o.created_at)}</time></A></li>)}</ul> : <p className="mut">Aucune commande.</p>}</section></>;
}
