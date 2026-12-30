import { useRef, useState, type FormEvent, type KeyboardEvent, type PointerEvent } from 'react';
import { A, go, useApp, useData, useHead } from '../lib/app';
import { POST, WHO, db, get, photoUrl, slides, type Post, type Shelf, type Watch, type Who } from '../lib/db';
import { Logo } from '../logo';
import { NONE, Choose, Tag } from '../choose';
import { bare, ago, plural } from '../lib/util';
import { catalog } from '../lib/catalog';
import { find, keyOf, made } from '../lib/watches';
import { Census, members, modelPath, same, type Sort } from '../models';
import { launch } from '../motion';
import { Picker, Slides, sendPics, usePics, type Pic } from '../pics';
import { By, Feed, Icon, Missing, Remove, Report, Share, Wait } from '../ui';
import { tr } from '../lib/i18n';

/** La photo d'une publication, copiée : retirer la montre plus tard ne doit pas vider la publication. */
const copy = async (x: Pic): Promise<Pic> => { if (x.blob) return x; const r = await fetch(photoUrl(x.p)); if (!r.ok) throw new Error('La photo de la publication n’a pas pu être reprise. Réessayez.'); return { ...x, blob: await r.blob() }; };
/** Ajouter une montre à sa collection, ou la modifier : la photo, puis la montre, puis ses détails. « as » : au nom d'un de mes comptes. */
export function WatchForm({ w, start, as, post, done, close }: { w?: Watch; start?: Sort; as?: Who; post?: Post; done: () => Promise<unknown>; close: () => void }) {
  const { me, attempt, toast } = useApp(), s = usePics(w?.photos ?? (post && slides(post))), [busy, setBusy] = useState(false), [v, setV] = useState<Sort>(w ? { brand: w.brand, model: w.model, ref: w.ref } : start ?? NONE), [ask, setAsk] = useState(false), on = !!v.brand;
  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); if (busy || s.busy || !on) return; const f = new FormData(e.currentTarget), x = (k: string) => String(f.get(k) ?? '').trim(); setBusy(true); const sort = { ...v, ref: v.ref.trim() };
    const show = !w && !as && s.pics.length > 0, work = () => attempt(async () => sendPics(as?.id ?? me!.id, post ? await Promise.all(s.pics.map(copy)) : s.pics, async (photos) => {
      const row = { ...sort, year: Number(x('year')) || null, note: x('note'), photos }, secret = f.get('secret') === 'on';
      if (as) { const id = await get<string>(db.rpc('watch_as', { who: as.id, what: w?.id ?? null, ...row })); if (post) await get(db.rpc('link_as', { who: as.id, what: post.id, watch: id })).catch(() => {}); }
      else await get(w ? db.from('watches').update({ ...row, secret }).eq('id', w.id) : db.from('watches').insert({ ...row, secret }));
      const gone = (w?.photos ?? []).filter((o) => !photos.some((y) => y.p === o.p)).map((o) => o.p); if (gone.length) await db.storage.from('photos').remove(gone);
    }), w ? tr('Montre modifiée.') : show ? undefined : as ? `Ajoutée à la collection de ${as.name}.` : tr('Ajoutée à votre collection.'));
    const ok = show ? await launch({ img: s.pics[0].p, ticks: 60, wait: tr('Un instant…'), ok: tr('Dans votre collection.'), sub: sort.model }, work) : await work();
    if (ok) {
      await done(); close();
      if (!w && !as) same(sort).then((l) => { const n = members(l).filter((o) => o.id !== me!.id).length; if (n) toast(tr('Ajoutée. {0} la même.', plural(n, 'autre membre a', 'autres membres ont'))); }, () => {});
    }
    setBusy(false);
  };
  const tag = <Tag v={v} empty={tr('Quelle montre ?')} onClick={() => setAsk(true)} />, now = s.pics[0];
  return <form onSubmit={save} data-on={on}><div className="between"><h2 id="watch-t">{w ? tr('Modifier la montre') : as ? `Collection de ${as.name}` : tr('Ajouter à ma collection')}</h2><button type="button" className="round" onClick={close} aria-label={tr('Fermer')}><Icon n="x" /></button></div>
    <Picker s={s} id="w-file" slim={on} over={tag} ready={() => { if (!on) setAsk(true); }}><button type="button" className="btn line" onClick={() => setAsk(true)}>{tr('Sans photo pour l’instant')}</button></Picker>
    {on && <>{!now && tag}<div className="two"><label>{tr('Référence')}<input id="w-ref" maxLength={40} value={v.ref} onChange={(e) => setV({ ...v, ref: e.target.value })} autoComplete="off" spellCheck={false} placeholder={tr('Facultatif')} /></label><label>{tr('Année')}<input name="year" type="number" min={1700} max={2100} inputMode="numeric" defaultValue={w?.year ?? ''} placeholder={tr('Facultatif')} /></label></div>
      <label>{tr('Son histoire')}<textarea name="note" rows={2} maxLength={200} defaultValue={w?.note} placeholder={tr('Reçue de mon grand-père')} /></label>
      {!as && <label className="switch"><span><b>{tr('Garder pour moi')}</b><small>{tr('Personne d’autre ne voit cette montre dans votre collection')}</small></span><input name="secret" type="checkbox" role="switch" defaultChecked={w?.secret} /></label>}
      <button className="btn go" disabled={busy || s.busy}>{busy ? tr('Un instant…') : w ? tr('Enregistrer') : as ? 'Ajouter à la collection' : tr('Ajouter à ma collection')}</button></>}
    {ask && <Choose photo={now && (now.blob ? now.p : photoUrl(now.p))} need refs done={(x) => { setV(x); setAsk(false); }} close={() => setAsk(false)} />}</form>;
}
/** La fenêtre du formulaire ; rend de quoi l'ouvrir. */
export function useWatchForm(done: () => Promise<unknown>, w?: Watch, start?: Sort, as?: Who, post?: Post) {
  const ref = useRef<HTMLDialogElement>(null), [n, setN] = useState(0);
  return { open: () => { setN((x) => x + 1); ref.current?.showModal(); }, dialog: <dialog ref={ref} className="compose" aria-labelledby="watch-t">{n > 0 && <WatchForm key={n} w={w} start={start} as={as} post={post} done={done} close={() => ref.current?.close()} />}</dialog> };
}
/** Sans photo, le logo de la marque. */
export const Dial = ({ w }: { w: Pick<Watch, 'photos' | 'brand' | 'model'> }) => { const { brandName } = useApp(); return w.photos[0] ? <Slides list={w.photos.slice(0, 1)} label={`${brandName(w.brand)} ${w.model}`} shape={1.25} /> : <span className="blank"><Logo brand={w.brand} /></span>; };
/** Le choix de l'ordre, au-dessus de sa propre collection. */
export function Order({ list, how, load }: { list: Watch[]; how: Shelf | undefined; load: () => Promise<unknown> }) {
  const { me, attempt } = useApp(), ref = useRef<HTMLDialogElement>(null), [n, setN] = useState(0), now = how ?? 'prestige';
  const set = (shelf: Shelf) => attempt(async () => { await get(db.from('profiles').update({ shelf }).eq('id', me!.id)); await load(); });
  const hand = () => { setN((x) => x + 1); ref.current?.showModal(); };
  return <><div className="rangs" role="group" aria-label={tr('Ordre de la collection')}>{([['prestige', tr('Prestige')], ['mine', tr('À la main')], ['recent', tr('Récentes')], ['brand', tr('Par marque')], ['year', tr('Par année')]] as [Shelf, string][]).map(([k, l]) => <button key={k} type="button" aria-pressed={now === k} onClick={() => (k === 'mine' ? hand() : now !== k && set(k))}>{l}</button>)}</div>
    <dialog ref={ref} className="compose" aria-labelledby="rang-t">{n > 0 && <ByHand key={n} list={list} done={load} close={() => ref.current?.close()} />}</dialog></>;
}
/** Ranger à la main : on tire la poignée, ou les flèches du clavier. */
function ByHand({ list, done, close }: { list: Watch[]; done: () => Promise<unknown>; close: () => void }) {
  const { brandName, attempt } = useApp(), [l, setL] = useState(list), [held, setHeld] = useState(''), [busy, setBusy] = useState(false), ul = useRef<HTMLUListElement>(null);
  const move = (id: string, to: number) => setL((x) => { const from = x.findIndex((w) => w.id === id), t = Math.max(0, Math.min(x.length - 1, to)); if (from === t) return x; const y = [...x]; y.splice(t, 0, ...y.splice(from, 1)); return y; });
  const drag = (e: PointerEvent<HTMLButtonElement>) => {
    if (!held || !ul.current) return; const box = ul.current, r = box.getBoundingClientRect(), row = (box.firstElementChild as HTMLElement).offsetHeight;
    if (e.clientY < r.top + 36) box.scrollTop -= 9; else if (e.clientY > r.bottom - 36) box.scrollTop += 9;
    move(held, Math.floor((e.clientY - r.top + box.scrollTop) / row));
  };
  const key = (e: KeyboardEvent, w: Watch, i: number) => { const d = { ArrowUp: -1, ArrowDown: 1 }[e.key]; if (d) { e.preventDefault(); move(w.id, i + d); } };
  const save = async () => { if (busy) return; setBusy(true); if (await attempt(async () => { await get(db.rpc('order_watches', { list: l.map((w) => w.id) })); await done(); }, tr('Ordre enregistré.'))) close(); setBusy(false); };
  return <div className="hand"><div className="between"><h2 id="rang-t">{tr('Ranger ma collection')}</h2><button type="button" className="round" onClick={close} aria-label={tr('Fermer')}><Icon n="x" /></button></div><p className="mut">{tr('Tirez une montre pour la déplacer.')}</p>
    <ul ref={ul}>{l.map((w, i) => <li key={w.id} data-held={held === w.id}><span className="disc">{w.photos[0] ? <img src={photoUrl(w.photos[0].p)} alt="" /> : <Logo brand={w.brand} />}</span><p><b>{brandName(w.brand)}</b>{w.model}</p>
      <button type="button" className="grip" aria-label={tr('Déplacer {0}', `${brandName(w.brand)} ${w.model}`)} onKeyDown={(e) => key(e, w, i)} onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setHeld(w.id); }} onPointerMove={drag} onPointerUp={() => setHeld('')} onPointerCancel={() => setHeld('')}><i /><i /><i /></button></li>)}</ul>
    <button type="button" className="btn go" disabled={busy} onClick={save}>{busy ? tr('Un instant…') : tr('Enregistrer')}</button></div>;
}

export function WatchPage({ id }: { id: string }) {
  const { me, brandName, attempt } = useApp(), q = useData(() => get<(Watch & { created_at: string; who: Who }) | null>(db.from('watches').select(`*,who:profiles!owner(${WHO})`).eq('id', id).maybeSingle()), [id]), form = useWatchForm(q.load, q.data ?? undefined), m = useData(async () => (q.data ? find(await catalog(), q.data.brand, q.data.ref) : undefined), [q.data?.brand, q.data?.ref]).data;
  useHead(q.data ? `${brandName(q.data.brand)} ${bare(brandName(q.data.brand), q.data.model)} de @${q.data.who.handle} | 10-10` : undefined, undefined, true);
  if (q.data === undefined) return <Wait error={q.error} />; const w = q.data; if (!w) return <Missing what={tr('Cette montre')} />;
  const mine = me?.id === w.who.id, brand = brandName(w.brand), facts = [[tr('Année'), w.year], [tr('Diamètre'), m?.mm && `${m.mm.replace('.', ',')} mm`], [tr('Calibre'), m?.cal], [tr('Production'), m && made(m.years)]].filter(([, v]) => v);
  return <><div className="photo watch"><figure>{w.photos.length ? <Slides list={w.photos} label={`${brand} ${w.model}, montre de @${w.who.handle}`} first /> : <span className="blank"><Logo brand={w.brand} /></span>}</figure>
    <div className="info"><By who={w.who}>{tr('Dans sa collection, {0}', ago(w.created_at))}</By><h1><A href={`/salons/${w.brand}`}>{brand}</A> {bare(brand, w.model)}</h1>
      {w.ref && (keyOf(w.ref) ? <A className="ref" href={modelPath(w.brand, w.ref)}>{w.ref}</A> : <p className="ref">{w.ref}</p>)}
      {!!facts.length && <dl className="facts">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}{w.note && <p className="body">{w.note}</p>}<Census w={w} not={w.who.id} />
      {mine && <p className="row"><A className="btn" href={`/publier?montre=${id}`}><Icon n="plus" />{tr('Publier une photo')}</A><A className="btn line" href={`/marketplace/vendre?montre=${id}`}>{tr('Vendre')}</A><button type="button" className="btn line" onClick={form.open}>{tr('Modifier')}</button></p>}
      {mine && <p className="only solo"><Icon n={w.secret ? 'lock' : 'user'} />{w.secret ? tr('Vous seul voyez cette montre.') : tr('Visible dans votre collection.')} <button type="button" onClick={() => attempt(async () => { await get(db.from('watches').update({ secret: !w.secret }).eq('id', id)); await q.load(); }, w.secret ? tr('Cette montre est de nouveau visible.') : tr('Vous seul voyez cette montre.'))}>{w.secret ? tr('La montrer') : tr('La rendre privée')}</button></p>}
      <p className="tools">{!w.secret && <Share path={`/montre/${id}`}>{tr('Partager')}</Share>}{mine ? <Remove what={tr('Retirer de ma collection')} run={async () => { await get(db.from('watches').delete().eq('id', id)); if (w.photos.length) await db.storage.from('photos').remove(w.photos.map((x) => x.p)); go(`/m/${w.who.handle}`); }} /> : <Report kind="watches" id={id} />}</p></div></div>
    <div className="wrap end-page"><h2>{tr('Ses photos')}</h2><Feed even k={id} empty={<p>{mine ? tr('Vos publications où l’on voit cette montre se rangeront ici.') : tr('Pas encore de publication avec cette montre.')}</p>} query={(before, n) => { let x = db.from('posts').select(POST).eq('watch', id).order('created_at', { ascending: false }).limit(n); if (before) x = x.lt('created_at', before); return get<Post[]>(x); }} /></div>{form.dialog}</>;
}
