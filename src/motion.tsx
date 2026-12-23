import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type SyntheticEvent } from 'react';
import { tr, locale } from './lib/i18n';

/** Le mouvement de 10-10 : les douze index d'un cadran, des aiguilles, de l'or. Rien ne bouge si l'appareil demande le calme. */
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const buzz = (ms: number | number[] = 12) => { try { navigator.vibrate?.(ms); } catch { /* sans vibreur */ } };
const css = (o: Record<string, string | number>) => o as CSSProperties;

/** Douze index qui s'écartent. */
export const Burst = () => <span className="burst" aria-hidden="true">{Array.from({ length: 12 }, (_, i) => <i key={i} data-long={i % 3 === 0} style={css({ '--a': `${i * 30}deg` })} />)}</span>;
export const Heart = () => <svg className="gold-heart" viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="or-c" x1=".2" y1="0" x2=".7" y2="1"><stop stopColor="#fff6e0" /><stop offset=".45" stopColor="#efcd90" /><stop offset="1" stopColor="#b98443" /></linearGradient></defs><path fill="url(#or-c)" d="M12 20.5S3.5 15.5 3.5 9.3A4.6 4.6 0 0 1 12 6.7a4.6 4.6 0 0 1 8.5 2.6c0 6.2-8.5 11.2-8.5 11.2Z" /></svg>;
/** Compte les passages à « oui » faits sous les yeux de la personne : ce qui l'était déjà ne s'anime pas. */
export function useHit(on: boolean) {
  const was = useRef(on), [n, set] = useState(0);
  useEffect(() => { if (on && !was.current) { set((x) => x + 1); buzz(); } was.current = on; }, [on]); return n;
}
/** Un nombre qui défile comme un guichet de date. */
export function Roll({ n }: { n: number }) {
  const t = (x?: number) => x?.toLocaleString(locale()), [s, set] = useState<{ now: number; old?: number }>({ now: n }); if (n !== s.now) set({ now: n, old: s.now });
  return <span key={s.now} className="roll" data-old={t(s.old)} data-dir={s.old === undefined ? undefined : s.now > s.old ? 'up' : 'down'}><span>{t(n)}</span></span>;
}
/** Le trait d'or qui glisse sous l'onglet choisi. À poser dans le conteneur des onglets. */
export function Ink() {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const e = ref.current!, box = e.parentElement!, set = () => { const on = box.querySelector<HTMLElement>(':scope > [aria-pressed=true], :scope > [aria-current]'); e.hidden = !on; if (!on) return; for (const [k, v] of [['--x', on.offsetLeft], ['--y', on.offsetTop], ['--w', on.offsetWidth], ['--h', on.offsetHeight]] as const) e.style.setProperty(k, `${v}px`); };
    set(); const o = new ResizeObserver(set); o.observe(box); for (const c of box.children) if (c !== e) o.observe(c); const t = requestAnimationFrame(() => { e.dataset.on = ''; }); return () => { o.disconnect(); cancelAnimationFrame(t); };
  });
  return <span ref={ref} className="ink" aria-hidden="true" />;
}
/** Les photos apparaissent en fondu quand elles sont prêtes. */
const come = (e: SyntheticEvent<HTMLImageElement>) => { e.currentTarget.dataset.in = ''; };
export const soft = { 'data-soft': '', onLoad: come, onError: come, ref: (e: HTMLImageElement | null) => { if (e?.complete && e.naturalWidth) e.dataset.in = ''; } };

/* Publier : la photo devient un cadran, les aiguilles filent pendant l'envoi, puis se posent sur 10 h 10. */
interface Show { img: string; ticks: 60 | 24; wait: string; ok: string; sub?: string; step: 'run' | 'done' | 'bye' }
let show: Show | null = null; const subs = new Set<() => void>(), rest = (ms: number) => new Promise((r) => setTimeout(r, ms));
let skip = () => {};
const put = (s: Show | null) => { show = s; subs.forEach((f) => f()); };
export const launching = () => !!show;
export async function launch(o: Omit<Show, 'step'>, work: () => Promise<boolean>) {
  const still = calm(); put({ ...o, step: 'run' });
  const [ok] = await Promise.all([work(), rest(still ? 0 : 1200)]); if (!ok) { put(null); return false; }
  put({ ...o, step: 'done' }); buzz([14, 70, 24]); await Promise.race([rest(still ? 900 : 2100), new Promise<void>((r) => { skip = r; })]);
  setTimeout(() => { put({ ...o, step: 'bye' }); setTimeout(() => put(null), still ? 0 : 520); }, 80); return true;
}
export function Launch() {
  const s = useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => show), ref = useRef<HTMLDialogElement>(null), on = !!s, [go, setGo] = useState(false);
  useLayoutEffect(() => { const d = ref.current!; if (!on) { if (d.open) d.close(); setGo(false); return; } if (!d.open) d.showModal(); const t = setTimeout(() => setGo(true), 40); return () => clearTimeout(t); }, [on]);
  return <dialog ref={ref} className="launch" tabIndex={-1} aria-label={tr('Publication')} data-step={s?.step} data-go={go} onCancel={(e) => e.preventDefault()} onClick={() => skip()}>{s && <>
    <div className="dial-l" style={css({ '--n': s.ticks })}><img src={s.img} alt="" /><i className="ring" />
      <svg viewBox="-100 -100 200 200" aria-hidden="true"><path className="h" d="M0 9-4 0 0-42 4 0Z" /><path className="m" d="M0 11-3.300 0 0-66 3.300 0Z" /><circle r="3.400" /></svg>{s.step !== 'run' && <Burst />}</div>
    <p role="status"><b key={s.step === 'run' ? 'a' : 'b'}>{s.step === 'run' ? s.wait : s.ok}</b>{s.step !== 'run' && s.sub && <span>{s.sub}</span>}</p></>}</dialog>;
}

/** Deux doigts sur une photo : elle sort du fil, suit les doigts, puis reprend sa place. */
export function usePinch<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current; if (!el) return; let img: HTMLImageElement | null = null, layer: HTMLElement | null = null, copy: HTMLElement | null = null, d0 = 1, mx = 0, my = 0, box = new DOMRect();
    const mid = (t: TouchList) => [(t[0].clientX + t[1].clientX) / 2, (t[0].clientY + t[1].clientY) / 2, Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY)];
    const start = (e: TouchEvent) => {
      if (e.touches.length !== 2 || layer) return; const [x, y, d] = mid(e.touches); img = document.elementsFromPoint(x, y).find((n): n is HTMLImageElement => n instanceof HTMLImageElement && el.contains(n)) ?? null; if (!img) return; e.preventDefault();
      box = img.getBoundingClientRect(); [mx, my, d0] = [x, y, d || 1]; layer = document.createElement('div'); layer.className = 'grow'; copy = img.cloneNode() as HTMLElement; copy.removeAttribute('data-hero'); copy.removeAttribute('loading'); copy.style.cssText = `position:absolute;left:${box.left}px;top:${box.top}px;width:${box.width}px;height:${box.height}px;object-fit:${getComputedStyle(img).objectFit};transform-origin:${mx - box.left}px ${my - box.top}px;max-width:none`; layer.append(copy); document.body.append(layer); img.style.visibility = 'hidden';
    };
    const move = (e: TouchEvent) => { if (!layer || !copy || e.touches.length < 2) return; e.preventDefault(); const [x, y, d] = mid(e.touches), k = Math.min(5, Math.max(1, d / d0)); copy.style.transform = `translate(${x - mx}px, ${y - my}px) scale(${k})`; layer.style.setProperty('--k', String(Math.min(1, (k - 1) * .9))); };
    const end = () => { if (!layer || !copy) return; const l = layer, i = img; layer = null; copy.style.transition = 'transform .32s cubic-bezier(.16, .8, .2, 1)'; copy.style.transform = 'none'; l.style.setProperty('--k', '0'); setTimeout(() => { if (i) i.style.visibility = ''; l.remove(); }, calm() ? 0 : 320); };
    const stop = (e: Event) => e.preventDefault();
    el.addEventListener('touchstart', start, { passive: false }); el.addEventListener('touchmove', move, { passive: false }); el.addEventListener('touchend', end); el.addEventListener('touchcancel', end); el.addEventListener('gesturestart', stop);
    return () => { end(); el.removeEventListener('touchstart', start); el.removeEventListener('touchmove', move); el.removeEventListener('touchend', end); el.removeEventListener('touchcancel', end); el.removeEventListener('gesturestart', stop); };
  }); return ref;
}
/** La loupe d'horloger, à la souris : un cercle cerclé d'or qui grossit la photo sous le pointeur. */
export function Loupe({ box }: { box: React.RefObject<HTMLElement | null> }) {
  const lens = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = box.current, l = lens.current; if (!el || !l) return; const Z = 2.6;
    const move = (e: PointerEvent) => {
      const img = document.elementsFromPoint(e.clientX, e.clientY).find((n): n is HTMLImageElement => n instanceof HTMLImageElement && el.contains(n)); l.dataset.on = String(!!img && e.pointerType === 'mouse'); if (!img) return;
      const r = img.getBoundingClientRect(), o = el.getBoundingClientRect(), cover = getComputedStyle(img).objectFit === 'cover', k = Math[cover ? 'max' : 'min'](r.width / img.naturalWidth, r.height / img.naturalHeight), w = img.naturalWidth * k, h = img.naturalHeight * k, x = e.clientX - r.left - (r.width - w) / 2, y = e.clientY - r.top - (r.height - h) / 2, R = l.offsetWidth / 2;
      l.style.transform = `translate(${e.clientX - o.left - R}px, ${e.clientY - o.top - R}px)`; l.style.backgroundImage = `url("${img.currentSrc || img.src}")`; l.style.backgroundSize = `${w * Z}px ${h * Z}px`; l.style.backgroundPosition = `${R - x * Z}px ${R - y * Z}px`;
    }, out = () => { l.dataset.on = 'false'; };
    el.addEventListener('pointermove', move); el.addEventListener('pointerleave', out); return () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', out); };
  }, [box]);
  return <span ref={lens} className="loupe" data-on="false" aria-hidden="true" />;
}
/** Tirer le fil vers le bas : les aiguilles se remontent jusqu'à 10 h 10, on lâche, il s'actualise. */
export function usePull(refresh: () => void) {
  const hint = useRef<HTMLDivElement>(null), body = useRef<HTMLDivElement>(null), run = useRef(refresh); run.current = refresh;
  useEffect(() => {
    let x0 = 0, y0 = -1, d = 0, busy = false; const LIM = 74;
    const draw = (v: number, ease = false) => { const h = hint.current, b = body.current; if (!h || !b) return; const t = ease ? 'transform .45s cubic-bezier(.16, .8, .2, 1), opacity .3s' : 'none'; h.style.transition = b.style.transition = t; h.style.setProperty('--pull', String(Math.min(1, v / LIM))); h.style.transform = `translate(-50%, ${v - 56}px)`; h.style.opacity = String(Math.min(1, v / 40)); b.style.transform = v ? `translateY(${v}px)` : ''; h.dataset.full = String(v >= LIM); };
    const start = (e: TouchEvent) => { y0 = !busy && scrollY <= 0 && e.touches.length === 1 && !document.querySelector('dialog[open]') ? e.touches[0].clientY : -1; x0 = e.touches[0].clientX; d = 0; };
    const move = (e: TouchEvent) => { if (y0 < 0 || e.touches.length > 1) return; const dy = e.touches[0].clientY - y0; if (!d && (dy < 8 || Math.abs(e.touches[0].clientX - x0) > dy)) { if (dy < -4 || Math.abs(e.touches[0].clientX - x0) > 14) y0 = -1; return; } const was = d; d = Math.max(0, (dy - 8) * .46); d = d > LIM ? LIM + (d - LIM) * .3 : d; if (was < LIM && d >= LIM) buzz(); draw(d); };
    const end = () => { if (y0 < 0 || !d) { y0 = -1; return; } y0 = -1; if (d < LIM) return draw(0, true); busy = true; draw(LIM, true); if (hint.current) hint.current.dataset.spin = ''; run.current(); setTimeout(() => { busy = false; if (hint.current) delete hint.current.dataset.spin; draw(0, true); }, 1000); };
    addEventListener('touchstart', start, { passive: true }); addEventListener('touchmove', move, { passive: true }); addEventListener('touchend', end); addEventListener('touchcancel', end);
    return () => { removeEventListener('touchstart', start); removeEventListener('touchmove', move); removeEventListener('touchend', end); removeEventListener('touchcancel', end); };
  }, []);
  return { body, hint: <div ref={hint} className="pull" aria-hidden="true"><svg viewBox="-20 -20 40 40"><circle r="17" /><path className="h" d="M0 2-1.500 0 0-9 1.500 0Z" /><path className="m" d="M0 2.500-1.300 0 0-13 1.300 0Z" /></svg></div> };
}
