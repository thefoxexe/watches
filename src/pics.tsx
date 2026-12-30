import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { useApp } from './lib/app';
import { db, photoUrl, type Slide } from './lib/db';
import { shrink } from './lib/util';
import { film, isVideo } from './lib/video';
import { Camera, Crop, native, takePhoto, type Shot } from './camera';
import { Shutter } from './choose';
import { Film } from './film';
import { soft } from './motion';
import { Icon } from './ui';
import { tr } from './lib/i18n';

/** Une vidéo dans le carrousel : son image d'attente, un bouton, et elle s'arrête quand on passe à la suite. */
function Clip({ x, on, src, label, shape }: { x: Slide; on: boolean; src: (p: string) => string; label: string; shape?: number }) {
  const v = useRef<HTMLVideoElement>(null), [live, setLive] = useState(false), [bad, setBad] = useState(false); useEffect(() => { if (!on) v.current?.pause(); }, [on]);
  const play = (e: MouseEvent) => { e.preventDefault(); e.stopPropagation(); setLive(true); v.current?.play().catch((o: Error) => { if (o.name !== 'AbortError') setLive(false); }); };
  return <div className="clip" style={shape ? { aspectRatio: `1 / ${shape}` } : undefined}><video ref={v} src={x.v!.startsWith('blob:') ? x.v : photoUrl(x.v!)} poster={src(x.p)} width={x.w} height={x.h} aria-label={label} controls={live} playsInline preload="none" onEnded={() => setLive(false)} onError={() => { setBad(true); setLive(false); }} />
    {bad ? <span className="no-clip">{tr('Votre navigateur ne lit pas cette vidéo.')}</span> : !live && <button type="button" className="go-clip" aria-label={tr('Lire la vidéo')} onClick={play}><i /></button>}</div>;
}
/** Une ou plusieurs photos : on glisse du doigt, ou on clique sur les flèches. */
export function Slides({ hero, thumbs, list, label, shape, first, src = photoUrl, onAt, children }: { hero?: string; thumbs?: boolean; onAt?: (i: number) => void; list: Slide[]; label: string; shape?: number; first?: boolean; src?: (p: string) => string; children?: ReactNode }) {
  const [at, setAt] = useState(0), box = useRef<HTMLDivElement>(null), n = list.length, i = Math.min(at, n - 1);
  const to = (e: MouseEvent, k: number) => { e.preventDefault(); e.stopPropagation(); box.current?.scrollTo({ left: k * box.current.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
  return <div className="slides" data-many={n > 1} role={n > 1 ? 'group' : undefined} aria-label={n > 1 ? `${label}, ${n} photos` : undefined}>
    <div ref={box} className="track" onScroll={(e) => { const k = Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth); setAt(k); onAt?.(k); }}>{list.map((x, k) => x.v ? <Clip key={x.p} x={x} on={k === i} src={src} label={`${label}, vidéo`} shape={shape} /> : <img key={x.p} {...soft} data-hero={k === i ? hero : undefined} src={src(x.p)} alt={k ? `${label}, photo ${k + 1}` : label} width={x.w} height={x.h} style={shape ? { aspectRatio: `1 / ${shape}` } : undefined} loading={first && !k ? 'eager' : 'lazy'} decoding="async" draggable={false} />)}</div>
    {n > 1 && <><span className="nth" aria-hidden="true">{i + 1}/{n}</span>
      {i > 0 && <button type="button" className="step" data-to="prev" aria-label={tr('Photo précédente')} onClick={(e) => to(e, i - 1)}><Icon n="left" /></button>}
      {i < n - 1 && <button type="button" className="step" data-to="next" aria-label={tr('Photo suivante')} onClick={(e) => to(e, i + 1)}><Icon n="right" /></button>}
      {!thumbs && <span className="dots" aria-hidden="true">{list.map((x, k) => <i key={x.p} data-on={k === i} />)}</span>}</>}
    {thumbs && n > 1 && <ul className="thumbs">{list.map((x, k) => <li key={x.p}><button type="button" aria-label={tr('Photo {0}', k + 1)} aria-pressed={k === i} onClick={(e) => to(e, k)} data-film={!!x.v}><img src={src(x.p)} alt="" loading="lazy" /></button></li>)}</ul>}
    {children}
  </div>;
}

/** Photo en préparation : nouvelle (blob) ou déjà enregistrée. `raw` est l'originale, d'où repart chaque recadrage. */
export interface Pic extends Slide { blob?: Blob; raw?: Blob; film?: Blob }
export function usePics(start: Slide[] = [], max = 10, films = 0) {
  const { attempt, toast } = useApp(), [pics, setPics] = useState<Pic[]>(start), [busy, setBusy] = useState(false), urls = useRef<string[]>([]);
  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), []);
  const keep = (s: Shot) => { const p = URL.createObjectURL(s.blob); urls.current.push(p); return { ...s, p }; };
  const add = async (files?: Iterable<Blob> | null) => {
    const all = [...(files ?? [])], some = all.slice(0, max - pics.length); if (!some.length) { if (all.length) toast(tr('{0} photos au plus.', max)); return ''; }
    setBusy(true); let last = '', n = pics.filter((x) => x.v).length;
    for (const f of some) await attempt(async () => {
      if (films && isVideo(f)) { if (n >= films) throw new Error(tr('{0} vidéos au plus.', films)); const m = await film(f), v = URL.createObjectURL(m.film); urls.current.push(v); n++; const x: Pic = { ...keep(m), v }; last ||= x.p; setPics((l) => [...l, x]); return; }
      const x = { ...keep(await shrink(f)), raw: f }; last = x.p; setPics((l) => [...l, x]); });
    if (some.length < all.length) toast(tr('{0} photos au plus.', max)); setBusy(false); return last;
  };
  const drop = (p: string) => setPics((l) => l.filter((x) => x.p !== p)), lead = (p: string) => setPics((l) => [...l.filter((x) => x.p === p), ...l.filter((x) => x.p !== p)]);
  const shoot = (s: Shot) => { const x = { ...keep(s), raw: s.blob }; setPics((l) => [...l, x]); return x.p; }, swap = (p: string, s: Shot) => { const x = keep(s); setPics((l) => l.map((o) => (o.p === p ? { ...x, raw: o.raw } : o))); };
  return { pics, add, shoot, swap, drop, lead, busy, max, films };
}
const seen = (x: Pic) => (x.blob ? x.p : photoUrl(x.p));
/** Grande zone de dépôt, puis aperçu et vignettes à réordonner. */
export function Picker({ s, id = 'f-file', over: tag, ready, slim, children }: { s: ReturnType<typeof usePics>; id?: string; over?: ReactNode; ready?: () => void; slim?: boolean; children?: ReactNode }) {
  const [over, setOver] = useState(false), first = useRef(false), load = async (files: Blob[]) => { const none = !s.pics.length; if ((await s.add(files)) && none) ready?.(); }, input = <input id={id} type="file" accept={s.films ? 'image/*,video/*' : 'image/*'} multiple onChange={(e) => { load([...(e.target.files ?? [])]); e.target.value = ''; }} />;
  const drag = { 'data-over': over, onDragOver: (e: React.DragEvent) => { e.preventDefault(); setOver(true); }, onDragLeave: () => setOver(false), onDrop: (e: React.DragEvent) => { e.preventDefault(); setOver(false); load([...e.dataTransfer.files]); } };
  const [cam, setCam] = useState(false), [cut, setCut] = useState(''), [at, setAt] = useState(0), now = s.pics[Math.min(at, s.pics.length - 1)], edit = s.pics.find((x) => x.p === cut);
  const lead = s.pics[0]?.p; useEffect(() => setAt(0), [lead]); // une nouvelle première photo : l'aperçu y revient
  const take = async () => { first.current = !s.pics.length; if (!native()) return setCam(true); const f = await takePhoto(); if (f) setCut(await s.add([f])); };
  const framed = () => { setCut(''); if (first.current) { first.current = false; ready?.(); } }; // recadrée ou gardée telle quelle : on passe à la suite
  const tools = <>{cam && <Camera ratio={.8} whole done={(shot) => { setCut(s.shoot(shot)); setCam(false); }} close={() => setCam(false)} />}{edit && <Crop key={cut} src={edit.raw ?? photoUrl(edit.p)} done={(shot) => { s.swap(cut, shot); framed(); }} close={framed} />}</>;
  const gallery = <label className="btn line">{s.busy ? tr('Préparation…') : tr('Choisir dans la galerie')}{input}</label>;
  if (!s.pics.length) return slim ? <div className="row slim">{gallery}<button type="button" className="btn line" onClick={take}><Icon n="camera" />{tr('Photographier')}</button>{tools}</div> : <div className="drop" {...drag}><span className="aim"><Film n="viseur" /></span><div className="stack-b"><Shutter onClick={take}>{tr('Prendre une photo')}</Shutter>{gallery}{children}</div><small>{s.films ? tr('Jusqu’à {0} fichiers, dont {1} vidéos. Sur ordinateur, glissez-les ici.', s.max, s.films) : tr('Jusqu’à {0} photos. Sur ordinateur, glissez-les ici.', s.max)}</small>{tools}</div>;
  const urls = new Map(s.pics.map((x) => [x.p, seen(x)]));
  return <div className="picked" {...drag}><Slides key={lead} list={s.pics} label={tr('Aperçu de vos photos')} src={(p) => urls.get(p)!} onAt={setAt}>{!now.v && <button type="button" className="cut-it" onClick={() => setCut(now.p)}><Icon n="crop" />{tr('Recadrer')}</button>}{tag}</Slides>
    <ul className="thumbs">{s.pics.map((x, i) => <li key={x.p}><button type="button" className="lead" data-film={!!x.v} onClick={() => s.lead(x.p)} aria-label={i ? tr('Mettre la photo {0} en premier', i + 1) : tr('Première photo')}><img src={urls.get(x.p)} alt="" /></button><button type="button" className="off" onClick={() => s.drop(x.p)} aria-label={tr('Retirer la photo {0}', i + 1)}><Icon n="x" /></button></li>)}
      {s.pics.length < s.max && <li><label className="more" aria-label={s.films ? tr('Ajouter des photos ou des vidéos') : tr('Ajouter des photos')}>{s.busy ? <span>…</span> : <Icon n="plus" />}{input}</label></li>}{s.pics.length < s.max && <li><button type="button" className="more" onClick={take} aria-label={tr('Prendre une photo')}><Icon n="camera" /></button></li>}</ul>{tools}
    {s.pics.length > 1 && <small>{tr('Touchez une vignette pour la mettre en premier.')}</small>}</div>;
}
/** Envoie les nouvelles photos, puis enregistre. Si l'un échoue, rien ne traîne dans le stockage. */
export async function sendPics<T>(uid: string, pics: Pic[], save: (list: Slide[]) => Promise<T>): Promise<T> {
  const bucket = db.storage.from('photos'), sent: string[] = [];
  try {
    const list = await Promise.all(pics.map(async (x) => { if (!x.blob) return { p: x.p, w: x.w, h: x.h, ...(x.v && { v: x.v }) }; let v = '';
      if (x.film) { v = `${uid}/${crypto.randomUUID()}.${x.film.type === 'video/webm' ? 'webm' : 'mp4'}`; const up = await bucket.upload(v, x.film, { contentType: x.film.type, cacheControl: '31536000' }); if (up.error) throw new Error(tr('La vidéo n’a pas pu être envoyée. Réessayez.')); sent.push(v); }
      const p = `${uid}/${crypto.randomUUID()}.jpg`, up = await bucket.upload(p, x.blob, { contentType: 'image/jpeg', cacheControl: '31536000' }); if (up.error) throw new Error(tr('Une photo n’a pas pu être envoyée. Réessayez.')); sent.push(p); return { p, w: x.w, h: x.h, ...(v && { v }) }; }).map((q) => q.then((v) => ({ v }), (e: Error) => ({ e }))));
    for (const r of list) if ('e' in r) throw r.e;
    return await save(list.map((r) => (r as { v: Slide }).v));
  } catch (e) { if (sent.length) await bucket.remove(sent); throw e; }
}
