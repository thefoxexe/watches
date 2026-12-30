import { useEffect, useState, type FormEvent } from 'react';
import { A, go, useApp, useData, useHead } from './lib/app';
import { WHO, db, get, type Who } from './lib/db';
import { NONE, Choose, Tag } from './choose';
import { tr } from './lib/i18n';
import { RATE, home, land, lands, local, money } from './lib/money';
import { ago, bare } from './lib/util';
import type { Sort } from './models';
import { Logo } from './logo';
import { AD, Tile, useCur, type Ad } from './sale';
import { By, Icon, Missing, Remove, Report, Share, Wait } from './ui';

export interface Want { id: string; member: Who; brand: string; model: string; ref: string; budget: number; currency: string; country: string; body: string; status: string; created_at: string }
export const WANT = `id,brand,model,ref,budget,currency,country,body,status,created_at,member:profiles!member(${WHO})`;
/** Rolex Day-Date 228238 : la montre cherchée, sans rien répéter. */
export const wanted = (x: Pick<Want, 'brand' | 'model' | 'ref'>, name: (b: string) => string) => `${name(x.brand)} ${bare(name(x.brand), x.model)}${x.ref && !x.model.includes(x.ref) ? ` ${x.ref}` : ''}`;
const Row = ({ x, own }: { x: Want; own?: boolean }) => { const { brandName } = useApp(), cur = useCur(); return <li><A href={`/marketplace/recherche/${x.id}`}><i className="mark-w"><Logo brand={x.brand} /></i><span><b>{wanted(x, brandName)}</b><small>{[own ? '' : `@${x.member.handle}`, land(x.country), ago(x.created_at)].filter(Boolean).join(', ')}</small></span><strong>{x.status === 'active' ? <><small>{tr('Budget')}</small>{local(x.budget * 100, x.currency, cur)}</> : <small>{tr('Trouvée')}</small>}</strong></A></li>; };

/** Ce que les membres cherchent. Un vendeur y trouve son acheteur. */
export function Wants({ open }: { open: boolean }) {
  const { me, has, brands, brandName } = useApp(), [brand, setBrand] = useState(''), [n, setN] = useState(30);
  useHead(tr('Montres recherchées par des passionnés | 10-10'), tr('Les montres que les membres de 10-10 cherchent, avec leur budget. Vous en avez une ? Écrivez-leur.'), !open);
  const q = useData(async () => { let x = db.from('wants').select(WANT, { count: 'exact' }).eq('status', 'active').order('created_at', { ascending: false }).limit(n); if (brand) x = x.eq('brand', brand); const { data, count, error } = await x; if (error) throw new Error(tr('Connexion impossible. Vérifiez votre réseau et réessayez.')); return { list: data as unknown as Want[], count: count ?? 0 }; }, [brand, n]);
  const mine = useData(() => (me ? get<Want[]>(db.from('wants').select(WANT).eq('member', me.id).order('created_at', { ascending: false }).limit(50)) : Promise.resolve([])), [me?.id]).data ?? [], marks = useData(async () => [...new Set((await get<{ brand: string }[]>(db.from('wants').select('brand').eq('status', 'active').limit(1000))).map((x) => x.brand))], []).data ?? [];
  if (!q.data) return <Wait error={q.error} />; const list = q.data.list.filter((x) => x.member.id !== me?.id && !has('blocks', x.member.id));
  return <div className="wants-m"><header><div><h2>{tr('Vous cherchez une montre précise ?')}</h2><p>{tr('Dites laquelle et votre budget. Les membres qui l’ont vous écrivent.')}</p></div><A className="btn go" href="/marketplace/chercher">{tr('Je recherche une montre')}</A></header>
    {!!mine.length && <section><h3>{tr('Mes recherches')}</h3><ul className="rows-w">{mine.map((x) => <Row key={x.id} x={x} own />)}</ul></section>}
    <section><div className="between"><h3>{tr('Les membres recherchent')}</h3>{marks.length > 1 && <select id="w-brand" value={brand} onChange={(e) => { setBrand(e.target.value); setN(30); }} aria-label={tr('Filtrer par marque')}><option value="">{tr('Toutes les marques')}</option>{brands.filter((b) => marks.includes(b.slug)).map((b) => <option key={b.slug} value={b.slug}>{brandName(b.slug)}</option>)}</select>}</div>
      {list.length ? <ul className="rows-w">{list.map((x) => <Row key={x.id} x={x} />)}</ul> : <p className="mut">{tr('Aucune recherche pour l’instant.')}</p>}{q.data.count > n && <p className="row mid"><button type="button" className="btn line" onClick={() => setN(n + 30)}>{tr('En voir plus')}</button></p>}</section></div>;
}

/** Une recherche : la montre, le budget, et le bouton pour qui l'a. */
export function WantPage({ id, open }: { id: string; open: boolean }) {
  const { me, gate, attempt, brandName } = useApp(), cur = useCur(), ok = /^[0-9a-f-]{36}$/.test(id), q = useData(async () => (ok ? get<Want | null>(db.from('wants').select(WANT).eq('id', id).maybeSingle()) : null), [id]), x = q.data, own = !!x && x.member.id === me?.id;
  const hits = useData(async () => (own ? get<Ad[]>(db.rpc('want_hits', { w: id }).select(AD)) : []), [own, id]).data ?? [];
  useHead(x ? `${tr('Recherche {0}', wanted(x, brandName))} | 10-10` : undefined, x?.body.slice(0, 160) || undefined, !open || x?.status !== 'active');
  if (x === undefined) return <Wait error={q.error} />; if (!x) return <Missing what={tr('Cette recherche')} />;
  const live = x.status === 'active', facts = [[tr('Référence'), x.ref], [tr('Pays'), land(x.country)], [tr('Publiée'), ago(x.created_at)]].filter(([, v]) => v);
  const have = () => gate(tr('Créez un compte pour écrire à ce membre')) && attempt(async () => { go(`/marketplace/messages/${await get<string>(db.rpc('market_have', { w: id }))}`); });
  const mark_ = (status: string) => attempt(async () => { await get(db.from('wants').update({ status }).eq('id', id)); await q.load(); }, status === 'active' ? tr('Votre recherche est de nouveau en ligne.') : tr('Bravo pour votre montre.'));
  return <article className="want-m"><nav className="path-m" aria-label={tr('Fil d’Ariane')}><A href="/marketplace">{tr('Marketplace')}</A><A href="/marketplace/recherches">{tr('Recherches')}</A></nav>
    <header><i className="mark-w"><Logo brand={x.brand} /></i><div><p>{own ? tr('Vous recherchez') : tr('@{0} recherche', x.member.handle)}</p><h1>{wanted(x, brandName)}</h1></div></header>
    <p className="price"><small>{tr('Budget maximum')}</small>{local(x.budget * 100, x.currency, cur)}{!live && <em>{tr('Trouvée')}</em>}{cur !== x.currency && <small>{money(x.budget * 100, x.currency)}</small>}</p>{x.body && <p className="body">{x.body}</p>}
    <dl className="rows-m">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    {own ? <><div className="acts-m">{live ? <><button type="button" className="btn" onClick={() => mark_('trouvee')}>{tr('Je l’ai trouvée')}</button><A className="btn line" href={`/marketplace/chercher?recherche=${id}`}>{tr('Modifier')}</A></> : <button type="button" className="btn line" onClick={() => mark_('active')}>{tr('Je la cherche encore')}</button>}</div>
      {live && (hits.length ? <section><h2>{tr('En vente en ce moment')}</h2><ul className="ads-m">{hits.map((y) => <Tile key={y.id} x={y} />)}</ul></section> : <p className="mut">{tr('Dès qu’elle est mise en vente dans votre budget, vous recevez une notification.')}</p>)}</>
      : <>{live && <div className="acts-m"><button type="button" className="btn go" onClick={have}><Icon n="chat" />{tr('J’ai cette montre')}</button></div>}<div className="who-m"><By who={x.member}>{land(x.country)}</By></div></>}
    <p className="tools">{open && live && <Share path={`/marketplace/recherche/${id}`}>{tr('Partager')}</Share>}{own ? <Remove what={tr('Supprimer la recherche')} run={async () => { await get(db.from('wants').delete().eq('id', id)); go('/marketplace/recherches', true); }} /> : <Report kind="wants" id={id} path={`/marketplace/recherche/${id}`} />}</p></article>;
}

/** Publier une recherche : la montre, le budget, c'est tout. */
export function Seek() {
  const p = new URLSearchParams(location.search), [edit] = useState(p.get('recherche') ?? ''), { me } = useApp(), q = useData(async () => (edit ? get<Want | null>(db.from('wants').select(WANT).eq('id', edit).maybeSingle()) : null), [edit]);
  useHead(`${edit ? tr('Modifier la recherche') : tr('Je recherche une montre')} | 10-10`, undefined, true);
  if (q.data === undefined) return <Wait error={q.error} />; if (edit && q.data?.member.id !== me!.id) return <Missing what={tr('Cette recherche')} />;
  return <SeekForm x={q.data ?? undefined} />;
}
function SeekForm({ x }: { x?: Want }) {
  const { attempt, toast, brands } = useApp(), [v, setV] = useState<Sort>(x ? { brand: x.brand, model: x.model, ref: x.ref } : NONE), [ask, setAsk] = useState(false), [busy, setBusy] = useState(false), [here] = useState(() => home()), [cur, setCur] = useState(x?.currency ?? here.cur), [top, setTop] = useState(x ? String(x.budget) : ''), n = Math.round(+top.replace(/[^\d]/g, ''));
  useEffect(() => { const b = new URLSearchParams(location.search).get('marque'); if (!x && b && brands.some((y) => y.slug === b)) setV({ ...NONE, brand: b }); }, []);
  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); if (busy) return; const f = new FormData(e.currentTarget), t = (k: string) => String(f.get(k) ?? '').trim(); if (!v.brand || !v.model) return setAsk(true); if (n < 1 || n > 500000) return toast(tr('Indiquez un budget entre 1 et 500 000.'));
    const row = { brand: v.brand, model: v.model, ref: v.ref, budget: n, currency: cur, country: t('country'), body: t('body') }; setBusy(true); let id = x?.id ?? '';
    if (await attempt(async () => { if (x) await get(db.from('wants').update(row).eq('id', x.id)); else id = (await get<{ id: string }>(db.from('wants').insert(row).select('id').single())).id; }, x ? tr('Recherche modifiée.') : tr('Votre recherche est en ligne.'))) go(`/marketplace/recherche/${id}`, true); setBusy(false);
  };
  return <form className="sell seek-w" onSubmit={save} noValidate><h1>{x ? tr('Modifier la recherche') : tr('Je recherche une montre')}</h1><div className="fields"><Tag v={v} empty={tr('Quelle montre ?')} onClick={() => setAsk(true)} />
    <div className="cost"><label>{tr('Budget maximum')}<input id="w-top" inputMode="numeric" autoComplete="off" maxLength={9} value={top} onChange={(e) => setTop(e.target.value)} /></label><label>{tr('Monnaie')}<select id="w-cur" value={cur} onChange={(e) => setCur(e.target.value)}>{Object.keys(RATE).map((k) => <option key={k}>{k}</option>)}</select></label></div>
    <label>{tr('Votre pays')}<select name="country" defaultValue={x?.country ?? here.land}>{lands().map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
    <label>{tr('Précisions')}<textarea name="body" id="w-body" rows={4} maxLength={1000} defaultValue={x?.body} placeholder={tr('Année, couleur du cadran, état, boîte et papiers… (facultatif)')} /></label>
    <button className="btn go" disabled={busy}>{busy ? tr('Un instant…') : x ? tr('Enregistrer') : tr('Publier ma recherche')}</button></div>
    {ask && <Choose start={v} at={v.brand && !v.model ? 'model' : 'brand'} need refs done={(k) => { setV(k); setAsk(false); }} close={() => setAsk(false)} />}</form>;
}
