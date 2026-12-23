import { useRef, useState, type FormEvent } from 'react';
import { A, go, useApp, useData, useHead } from '../lib/app';
import { POST, WHO, db, get, type Post, type Watch, type Who } from '../lib/db';
import { ago, plural } from '../lib/util';
import { catalog } from '../lib/catalog';
import { find, keyOf, made } from '../lib/watches';
import { Census, Which, members, modelPath, same, type Sort } from '../models';
import { launch } from '../motion';
import { Picker, Slides, sendPics, usePics } from '../pics';
import { By, Feed, Icon, Missing, Remove, Report, Share, Wait } from '../ui';

/** Ajouter une montre à sa collection, ou la modifier. */
export function WatchForm({ w, start, done, close }: { w?: Watch; start?: Sort; done: () => Promise<unknown>; close: () => void }) {
  const { me, attempt, toast } = useApp(), s = usePics(w?.photos), [busy, setBusy] = useState(false);
  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); if (busy || s.busy) return; const f = new FormData(e.currentTarget), v = (k: string) => String(f.get(k) ?? '').trim(); setBusy(true); const sort = { brand: v('brand'), model: v('model'), ref: v('ref') };
    const show = !w && s.pics.length > 0, work = () => attempt(() => sendPics(me!.id, s.pics, async (photos) => {
      const row = { ...sort, year: Number(v('year')) || null, note: v('note'), photos };
      await get(w ? db.from('watches').update(row).eq('id', w.id) : db.from('watches').insert(row));
      const gone = (w?.photos ?? []).filter((x) => !photos.some((y) => y.p === x.p)).map((x) => x.p); if (gone.length) await db.storage.from('photos').remove(gone);
    }), w ? 'Montre modifiée.' : show ? undefined : 'Ajoutée à votre collection.');
    const ok = show ? await launch({ img: s.pics[0].p, ticks: 60, wait: 'Un instant…', ok: 'Dans votre collection.', sub: sort.model }, work) : await work();
    if (ok) {
      await done(); close();
      if (!w) same(sort).then((l) => { const n = members(l).filter((x) => x.id !== me!.id).length; if (n) toast(`Ajoutée. ${plural(n, 'autre membre a', 'autres membres ont')} la même.`); }, () => {});
    }
    setBusy(false);
  };
  return <form onSubmit={save}><h2 id="watch-t">{w ? 'Modifier la montre' : 'Ajouter à ma collection'}</h2><Picker s={s} id="w-file" />
    <Which start={w ?? start} /><label>Année d’achat ou de fabrication<input name="year" type="number" min={1700} max={2100} inputMode="numeric" defaultValue={w?.year ?? ''} /></label>
    <label>Son histoire<textarea name="note" rows={2} maxLength={200} defaultValue={w?.note} placeholder="Reçue de mon grand-père" /></label>
    <div className="row"><button className="btn" disabled={busy || s.busy}>{busy ? 'Un instant…' : w ? 'Enregistrer' : 'Ajouter'}</button><button type="button" className="text" onClick={close}>Annuler</button></div></form>;
}
/** La fenêtre du formulaire ; rend de quoi l'ouvrir. */
export function useWatchForm(done: () => Promise<unknown>, w?: Watch, start?: Sort) {
  const ref = useRef<HTMLDialogElement>(null), [n, setN] = useState(0);
  return { open: () => { setN((x) => x + 1); ref.current?.showModal(); }, dialog: <dialog ref={ref} className="compose" aria-labelledby="watch-t">{n > 0 && <WatchForm key={n} w={w} start={start} done={done} close={() => ref.current?.close()} />}</dialog> };
}
export const Dial = ({ w }: { w: Pick<Watch, 'photos' | 'brand' | 'model'> }) => { const { brandName } = useApp(); return w.photos[0] ? <Slides list={w.photos.slice(0, 1)} label={`${brandName(w.brand)} ${w.model}`} shape={1.25} /> : <span className="blank" aria-hidden="true">{brandName(w.brand)}</span>; };

export function WatchPage({ id }: { id: string }) {
  const { me, brandName } = useApp(), q = useData(() => get<(Watch & { created_at: string; who: Who }) | null>(db.from('watches').select(`*,who:profiles!owner(${WHO})`).eq('id', id).maybeSingle()), [id]), form = useWatchForm(q.load, q.data ?? undefined), m = useData(async () => (q.data ? find(await catalog(), q.data.brand, q.data.ref) : undefined), [q.data?.brand, q.data?.ref]).data;
  useHead(q.data ? `${brandName(q.data.brand)} ${q.data.model} de @${q.data.who.handle} | 10-10` : undefined, undefined, true);
  if (q.data === undefined) return <Wait error={q.error} />; const w = q.data; if (!w) return <Missing what="Cette montre" />;
  const mine = me?.id === w.who.id, brand = brandName(w.brand), facts = [['Année', w.year], ['Diamètre', m?.mm && `${m.mm.replace('.', ',')} mm`], ['Calibre', m?.cal], ['Production', m && made(m.years)]].filter(([, v]) => v);
  return <><div className="photo watch"><figure>{w.photos.length ? <Slides list={w.photos} label={`${brand} ${w.model}, montre de @${w.who.handle}`} first /> : <span className="blank" aria-hidden="true">{brand}</span>}</figure>
    <div className="info"><By who={w.who}>Dans sa collection, {ago(w.created_at)}</By><h1><A href={`/salons/${w.brand}`}>{brand}</A> {w.model}</h1>
      {w.ref && (keyOf(w.ref) ? <A className="ref" href={modelPath(w.brand, w.ref)}>{w.ref}</A> : <p className="ref">{w.ref}</p>)}
      {!!facts.length && <dl className="facts">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}{w.note && <p className="body">{w.note}</p>}<Census w={w} not={w.who.id} />
      {mine && <p className="row"><A className="btn" href={`/publier?montre=${id}`}><Icon n="plus" />Publier une photo</A><button type="button" className="btn line" onClick={form.open}>Modifier</button></p>}
      <p className="tools"><Share path={`/montre/${id}`}>Partager</Share>{mine ? <Remove what="Retirer de ma collection" run={async () => { await get(db.from('watches').delete().eq('id', id)); if (w.photos.length) await db.storage.from('photos').remove(w.photos.map((x) => x.p)); go(`/m/${w.who.handle}`); }} /> : <Report kind="watches" id={id} />}</p></div></div>
    <div className="wrap end-page"><h2>Ses photos</h2><Feed even k={id} empty={<p>{mine ? 'Vos publications où l’on voit cette montre se rangeront ici.' : 'Pas encore de publication avec cette montre.'}</p>} query={(before, n) => { let x = db.from('posts').select(POST).eq('watch', id).order('created_at', { ascending: false }).limit(n); if (before) x = x.lt('created_at', before); return get<Post[]>(x); }} /></div>{form.dialog}</>;
}
