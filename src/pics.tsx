import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { useApp } from './lib/app';
import { db, photoUrl, type Slide } from './lib/db';
import { shrink } from './lib/util';
import { Icon } from './ui';

/** Une ou plusieurs photos : on glisse du doigt, ou on clique sur les flèches. */
export function Slides({ list, label, shape, first, src = photoUrl, children }: { list: Slide[]; label: string; shape?: number; first?: boolean; src?: (p: string) => string; children?: ReactNode }) {
  const [at, setAt] = useState(0), box = useRef<HTMLDivElement>(null), n = list.length, i = Math.min(at, n - 1);
  const to = (e: MouseEvent, k: number) => { e.preventDefault(); e.stopPropagation(); box.current?.scrollTo({ left: k * box.current.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
  return <div className="slides" data-many={n > 1} role={n > 1 ? 'group' : undefined} aria-label={n > 1 ? `${label}, ${n} photos` : undefined}>
    <div ref={box} className="track" onScroll={(e) => setAt(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>{list.map((x, k) => <img key={x.p} src={src(x.p)} alt={k ? `${label}, photo ${k + 1}` : label} width={x.w} height={x.h} style={shape ? { aspectRatio: `1 / ${shape}` } : undefined} loading={first && !k ? 'eager' : 'lazy'} decoding="async" draggable={false} />)}</div>
    {n > 1 && <><span className="nth" aria-hidden="true">{i + 1}/{n}</span>
      {i > 0 && <button type="button" className="step" data-to="prev" aria-label="Photo précédente" onClick={(e) => to(e, i - 1)}><Icon n="left" /></button>}
      {i < n - 1 && <button type="button" className="step" data-to="next" aria-label="Photo suivante" onClick={(e) => to(e, i + 1)}><Icon n="right" /></button>}
      <span className="dots" aria-hidden="true">{list.map((x, k) => <i key={x.p} data-on={k === i} />)}</span></>}
    {children}
  </div>;
}

/** Photo en préparation : nouvelle (blob) ou déjà enregistrée. */
export interface Pic extends Slide { blob?: Blob }
export function usePics(start: Slide[] = [], max = 10) {
  const { attempt, toast } = useApp(), [pics, setPics] = useState<Pic[]>(start), [busy, setBusy] = useState(false), urls = useRef<string[]>([]);
  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), []);
  const add = async (files?: Iterable<File> | null) => {
    const all = [...(files ?? [])], some = all.slice(0, max - pics.length); if (!some.length) { if (all.length) toast(`${max} photos au plus.`); return; }
    setBusy(true);
    for (const f of some) await attempt(async () => { const s = await shrink(f), p = URL.createObjectURL(s.blob); urls.current.push(p); setPics((l) => [...l, { ...s, p }]); });
    if (some.length < all.length) toast(`${max} photos au plus.`); setBusy(false);
  };
  const drop = (p: string) => setPics((l) => l.filter((x) => x.p !== p)), lead = (p: string) => setPics((l) => [...l.filter((x) => x.p === p), ...l.filter((x) => x.p !== p)]);
  return { pics, add, drop, lead, busy, max };
}
const seen = (x: Pic) => (x.blob ? x.p : photoUrl(x.p));
/** Grande zone de dépôt, puis aperçu et vignettes à réordonner. */
export function Picker({ s, id = 'f-file' }: { s: ReturnType<typeof usePics>; id?: string }) {
  const [over, setOver] = useState(false), input = <input id={id} type="file" accept="image/*" multiple onChange={(e) => { s.add([...(e.target.files ?? [])]); e.target.value = ''; }} />;
  const drag = { 'data-over': over, onDragOver: (e: React.DragEvent) => { e.preventDefault(); setOver(true); }, onDragLeave: () => setOver(false), onDrop: (e: React.DragEvent) => { e.preventDefault(); setOver(false); s.add([...e.dataTransfer.files]); } };
  if (!s.pics.length) return <label className="drop" {...drag}><span><Icon n="stack" /><b>{s.busy ? 'Préparation…' : 'Choisir des photos'}</b><small>Une seule, ou un carrousel jusqu’à {s.max}</small></span>{input}</label>;
  const urls = new Map(s.pics.map((x) => [x.p, seen(x)]));
  return <div className="picked" {...drag}><Slides list={s.pics} label="Aperçu de vos photos" src={(p) => urls.get(p)!} />
    <ul className="thumbs">{s.pics.map((x, i) => <li key={x.p}><button type="button" className="lead" onClick={() => s.lead(x.p)} aria-label={i ? `Mettre la photo ${i + 1} en premier` : 'Première photo'}><img src={urls.get(x.p)} alt="" /></button><button type="button" className="off" onClick={() => s.drop(x.p)} aria-label={`Retirer la photo ${i + 1}`}><Icon n="x" /></button></li>)}
      {s.pics.length < s.max && <li><label className="more" aria-label="Ajouter des photos">{s.busy ? <span>…</span> : <Icon n="plus" />}{input}</label></li>}</ul>
    {s.pics.length > 1 && <small>Touchez une vignette pour la mettre en premier.</small>}</div>;
}
/** Envoie les nouvelles photos, puis enregistre. Si l'un échoue, rien ne traîne dans le stockage. */
export async function sendPics<T>(uid: string, pics: Pic[], save: (list: Slide[]) => Promise<T>): Promise<T> {
  const bucket = db.storage.from('photos'), sent: string[] = [];
  try {
    const list = await Promise.all(pics.map(async (x) => { if (!x.blob) return { p: x.p, w: x.w, h: x.h }; const p = `${uid}/${crypto.randomUUID()}.jpg`, up = await bucket.upload(p, x.blob, { contentType: 'image/jpeg', cacheControl: '31536000' }); if (up.error) throw new Error('Une photo n’a pas pu être envoyée. Réessayez.'); sent.push(p); return { p, w: x.w, h: x.h }; }).map((q) => q.then((v) => ({ v }), (e: Error) => ({ e }))));
    for (const r of list) if ('e' in r) throw r.e;
    return await save(list.map((r) => (r as { v: Slide }).v));
  } catch (e) { if (sent.length) await bucket.remove(sent); throw e; }
}
