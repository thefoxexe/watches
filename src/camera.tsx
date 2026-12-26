import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { useApp } from './lib/app';
import { ZOOM, area, settle, type Aim } from './lib/crop';
import { Icon } from './ui';
import { tr, mark } from './lib/i18n';

export interface Shot { blob: Blob; w: number; h: number }
/** Téléphone ou tablette : on ouvre le vrai appareil photo (mise au point, macro, pleine résolution). Le flux vidéo d'une page web, lui, est flou de près. */
export const native = () => matchMedia('(pointer: coarse)').matches && navigator.maxTouchPoints > 0;
/** À appeler pendant le toucher, sinon le navigateur refuse. Rend rien si la personne annule. */
export function takePhoto(): Promise<File | null> {
  document.getElementById('prise')?.remove(); const i = document.createElement('input'); Object.assign(i, { type: 'file', accept: 'image/*', id: 'prise', hidden: true }); i.setAttribute('capture', 'environment'); document.body.append(i); // hors de la page, Safari oublie la réponse
  return new Promise((done) => { const end = () => { done(i.files?.[0] ?? null); i.remove(); }; i.addEventListener('change', end); i.addEventListener('cancel', end); i.click(); });
}
/** Prise à l'instant ? Certains navigateurs proposent quand même la galerie : une photo plus ancienne est refusée. */
export const justNow = (f: File) => Math.abs(Date.now() - f.lastModified) < 10 * 60e3;
/** Dessine une zone de l'image et la rend en JPEG, sans aucune donnée cachée. */
async function jpeg(src: CanvasImageSource, k: { x: number; y: number; w: number; h: number }, max: number): Promise<Shot> {
  const s = Math.min(1, max / Math.max(k.w, k.h)), c = document.createElement('canvas'); c.width = Math.round(k.w * s); c.height = Math.round(k.h * s);
  const g = c.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.drawImage(src, k.x, k.y, k.w, k.h, 0, 0, c.width, c.height);
  const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', .9)); if (!blob) throw new Error(tr('La photo n’a pas pu être préparée.'));
  return { blob, w: c.width, h: c.height };
}
const why = (e: unknown) => { const n = (e as Error)?.name; return n === 'NotAllowedError' || n === 'SecurityError' ? tr('L’accès à l’appareil photo est refusé. Autorisez-le pour ce site dans les réglages du navigateur, puis réessayez.') : n === 'NotFoundError' || n === 'OverconstrainedError' ? tr('Aucun appareil photo trouvé sur cet appareil.') : n === 'NotReadableError' ? tr('L’appareil photo est déjà utilisé par une autre application.') : tr('Ce navigateur ne donne pas accès à l’appareil photo. Ouvrez 10-10 dans Safari ou Chrome.'); };

/** L'appareil photo, en plein écran. `ratio` : largeur ÷ hauteur du cadre ; `whole` : rend l'image entière, à recadrer ensuite. */
export function Camera({ ratio, whole, title, done, close }: { ratio: number; whole?: boolean; title?: string; done: (s: Shot) => void; close: () => void }) {
  const { attempt } = useApp(), dlg = useRef<HTMLDialogElement>(null), video = useRef<HTMLVideoElement>(null), live = useRef<MediaStream>(null), [face, setFace] = useState<'environment' | 'user'>('environment'), [err, setErr] = useState(''), [on, setOn] = useState(false), [lamp, setLamp] = useState<boolean | null>(null), [flash, setFlash] = useState(false), [turn, setTurn] = useState(0);
  useEffect(() => { dlg.current?.showModal(); dlg.current?.focus(); }, []);
  useEffect(() => {
    let gone = false; setErr(''); setOn(false); setLamp(null);
    (async () => {
      const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: face }, width: { ideal: 3840 }, height: { ideal: 2160 } } });
      if (gone) { s.getTracks().forEach((t) => t.stop()); return; }
      live.current = s; const v = video.current!, t = s.getVideoTracks()[0]; v.srcObject = s; v.play().catch(() => {}); t.onended = () => { if (!gone) setErr(tr('L’appareil photo s’est arrêté. Réessayez.')); };
      const can = t.getCapabilities?.() as { torch?: boolean; focusMode?: string[] } | undefined; if (can?.torch) setLamp(false);
      if (can?.focusMode?.includes('continuous')) t.applyConstraints({ advanced: [{ focusMode: 'continuous' } as MediaTrackConstraintSet] }).catch(() => {});
    })().catch((e) => { if (!gone) setErr(why(e)); });
    return () => { gone = true; live.current?.getTracks().forEach((t) => t.stop()); live.current = null; };
  }, [face, turn]);
  const light = async () => { try { await live.current?.getVideoTracks()[0].applyConstraints({ advanced: [{ torch: !lamp } as MediaTrackConstraintSet] }); setLamp(!lamp); } catch { setLamp(null); } };
  const snap = async () => {
    const v = video.current!; if (flash || !v.videoWidth) return; setFlash(true);
    if (!(await attempt(async () => done(await jpeg(v, area(v.videoWidth, v.videoHeight, whole ? 0 : ratio, { x: .5, y: .5, z: 1 }), whole ? 3200 : 1920))))) setFlash(false);
  };
  return createPortal(<dialog ref={dlg} tabIndex={-1} className="cam" aria-label={tr('Appareil photo')} onClose={close}>
    <div className="top-cam"><button type="button" onClick={() => dlg.current?.close()} aria-label={tr('Fermer')}><Icon n="x" /></button>{title && <b>{title}</b>}{lamp !== null ? <button type="button" aria-pressed={lamp} onClick={light} aria-label={tr('Lumière')}><Icon n="bolt" fill={lamp} /></button> : <i />}</div>
    <div className="view" style={{ aspectRatio: ratio, '--v': ratio } as React.CSSProperties}>{err ? <div className="no" role="alert"><p>{err}</p><button type="button" className="btn" onClick={() => setTurn((n) => n + 1)}>{tr('Réessayer')}</button></div> : <video ref={video} playsInline muted autoPlay data-face={face} onPlaying={() => setOn(true)} />}{flash && <span className="flash" />}</div>
    <div className="shoot"><i /><button type="button" className="shutter" disabled={!on || !!err || flash} onClick={snap} aria-label={tr('Prendre la photo')} /><button type="button" onClick={() => setFace(face === 'user' ? 'environment' : 'user')} aria-label={tr('Changer de caméra')}><Icon n="flip" /></button></div>
  </dialog>, document.body);
}

const SHAPES: [string, number][] = [[mark('Original'), 0], ['4:5', .8], ['1:1', 1], ['16:9', 16 / 9]];
/** Recadrer : on déplace et on pince la photo sous un cadre fixe. `round` : photo de profil, le cercle montre ce qui sera visible. */
export function Crop({ src, only, round, done, close }: { src: Blob | string; only?: number; round?: boolean; done: (s: Shot) => void; close: () => void }) {
  const { attempt } = useApp(), dlg = useRef<HTMLDialogElement>(null), cv = useRef<HTMLCanvasElement>(null), [img, setImg] = useState<HTMLCanvasElement | null>(null), [ratio, setRatio] = useState(only ?? .8), [a, setA] = useState<Aim>({ x: .5, y: .5, z: 1 }), [busy, setBusy] = useState(false), fingers = useRef(new Map<number, { x: number; y: number }>());
  useEffect(() => { dlg.current?.showModal(); dlg.current?.focus(); let gone = false;
    attempt(async () => { const b = await createImageBitmap(typeof src === 'string' ? await fetch(src).then((r) => r.blob()) : src, { imageOrientation: 'from-image' }), s = Math.min(1, 3200 / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = Math.round(b.width * s); c.height = Math.round(b.height * s); const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(b, 0, 0, c.width, c.height); b.close(); if (!gone) setImg(c); }).then((ok) => { if (!ok && !gone) dlg.current?.close(); });
    return () => { gone = true; }; }, []);
  const iw = img?.width ?? 1, ih = img?.height ?? 1, k = area(iw, ih, ratio, a), aim = (f: (o: Aim) => Aim) => setA((o) => settle(iw, ih, ratio, f(o)));
  useEffect(() => { const c = cv.current; if (!c || !img) return; const W = 1000, H = Math.round(W * k.h / k.w); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } c.getContext('2d')!.drawImage(img, k.x, k.y, k.w, k.h, 0, 0, W, H);
    if (round) { const g = c.getContext('2d')!; g.beginPath(); g.rect(0, 0, W, H); g.arc(W / 2, H / 2, W / 2 - 3, 0, Math.PI * 2); g.fillStyle = 'rgba(5, 5, 5, .72)'; g.fill('evenodd'); g.beginPath(); g.arc(W / 2, H / 2, W / 2 - 3, 0, Math.PI * 2); g.strokeStyle = '#f3f2ef'; g.lineWidth = 5; g.stroke(); } }, [img, k.x, k.y, k.w, k.h]);
  // La molette zoome la photo, pas la page.
  useEffect(() => { const c = cv.current; if (!c) return; const f = (e: WheelEvent) => { e.preventDefault(); aim((o) => ({ ...o, z: o.z * Math.exp(-e.deltaY / 500) })); }; c.addEventListener('wheel', f, { passive: false }); return () => c.removeEventListener('wheel', f); });
  const spread = () => { const [p, q] = [...fingers.current.values()]; return q ? Math.hypot(p.x - q.x, p.y - q.y) : 0; };
  const move = (e: PointerEvent<HTMLCanvasElement>) => {
    const was = fingers.current.get(e.pointerId); if (!was) return; const n = fingers.current.size, before = spread(), box = e.currentTarget.getBoundingClientRect(); fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const pinch = before ? spread() / before : 1, dx = (e.clientX - was.x) / n / box.width, dy = (e.clientY - was.y) / n / box.height;
    aim((o) => { const r = area(iw, ih, ratio, o); return { x: o.x - dx * r.w / iw, y: o.y - dy * r.h / ih, z: o.z * pinch }; });
  };
  const up = (e: PointerEvent) => { fingers.current.delete(e.pointerId); };
  const keys = (e: KeyboardEvent) => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return; e.preventDefault(); aim((o) => ({ ...o, x: o.x + d[0] * .03, y: o.y + d[1] * .03 })); };
  const spin = () => { if (!img) return; const c = document.createElement('canvas'); c.width = img.height; c.height = img.width; const g = c.getContext('2d')!; g.translate(c.width, 0); g.rotate(Math.PI / 2); g.drawImage(img, 0, 0); setImg(c); setA({ x: 1 - a.y, y: a.x, z: a.z }); };
  const save = async () => { if (!img || busy) return; setBusy(true); if (await attempt(async () => { if (Math.min(k.w, k.h) < (round ? 150 : 300)) throw new Error(tr('Ce cadrage est trop serré : la photo serait floue.')); done(await jpeg(img, k, round ? 640 : only ? 1920 : 2048)); })) dlg.current?.close(); else setBusy(false); };
  return createPortal(<dialog ref={dlg} tabIndex={-1} className="cropper" data-round={round} aria-labelledby="crop-t" onClose={close}>
    <div className="between"><button type="button" className="text" onClick={() => dlg.current?.close()}>{tr('Annuler')}</button><h2 id="crop-t">{tr('Recadrer')}</h2><button type="button" className="btn" disabled={!img || busy} onClick={save}>{tr('Valider')}</button></div>
    <div className="stage"><canvas ref={cv} tabIndex={0} role="img" aria-label={tr('Photo à recadrer. Les flèches la déplacent.')} style={{ aspectRatio: `${k.w} / ${k.h}`, '--r': k.w / k.h } as React.CSSProperties} onKeyDown={keys} onPointerDown={(e) => { try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* pointeur déjà levé */ } fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); }} onPointerMove={move} onPointerUp={up} onPointerCancel={up} /></div>
    <div className="shapes" role="group" aria-label={tr('Format')}>{!only && SHAPES.map(([l, r]) => <button key={l} type="button" aria-pressed={ratio === r} onClick={() => { setRatio(r); setA((o) => settle(iw, ih, r, o)); }}>{tr(l)}</button>)}<button type="button" onClick={spin} aria-label={tr('Pivoter')}><Icon n="spin" /></button></div>
    <label className="zoom">{tr('Zoom')}<input id="crop-z" type="range" min={1} max={ZOOM} step={.01} value={a.z} onChange={(e) => { const z = +e.target.value; aim((o) => ({ ...o, z })); }} /></label>
  </dialog>, document.body);
}
