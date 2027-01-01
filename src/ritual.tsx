import { clock, step } from './lib/ten';
import { tr } from './lib/i18n';
import { FLAME, Icon } from './ui';

/** Le signe du 10-10 : un cadran doré. Pendant les cinq minutes, l'anneau se vide et l'aiguille avance pour de vrai ; sinon, il sourit à 10 h 10. */
export function Dial({ left, size = 132 }: { left?: number; size?: number }) {
  const on = left !== undefined, share = on ? left / 3e5 : 1, min = 10 + (on ? (3e5 - left) / 6e4 : 0), R = 94, L = 2 * Math.PI * R, id = `or-${size}`;
  const hand = (deg: number, len: number, w: number) => <path d={`M0 ${len * .16}L${w} 0L0 ${-len}L${-w} 0Z`} transform={`rotate(${deg})`} fill={`url(#${id})`} stroke="#0b0b0c" strokeWidth="1" />;
  return <svg className="dial10" viewBox="-100 -100 200 200" width={size} height={size} aria-hidden="true">
    <defs><linearGradient id={id} gradientUnits="userSpaceOnUse" x1="-80" y1="-90" x2="80" y2="90"><stop offset="0" stopColor="#fff1d2" /><stop offset=".45" stopColor="#d3a869" /><stop offset="1" stopColor="#8a6231" /></linearGradient><radialGradient id={`${id}-f`} cy=".3"><stop offset="0" stopColor="#26231f" /><stop offset="1" stopColor="#0c0c0d" /></radialGradient></defs>
    <circle r={R} fill={`url(#${id}-f)`} stroke="#3a3127" strokeWidth="5" /><circle r={R} fill="none" stroke={`url(#${id})`} strokeWidth="5" strokeLinecap="round" transform="rotate(-90)" strokeDasharray={L} strokeDashoffset={L * (1 - share)} />
    {[...Array(12)].map((_, i) => <g key={i} transform={`rotate(${i * 30})`}>{(i ? [0] : [-5, 5]).map((x) => <rect key={x} x={x - 1.8} y={-80} width={3.6} height={i % 3 ? 12 : 17} rx={1} fill={`url(#${id})`} />)}</g>)}
    {hand(300 + min / 2, 46, 6.5)}{hand(min * 6, 72, 5)}<circle r="5.500" fill={`url(#${id})`} /><circle r="2" fill="#0b0b0c" /></svg>;
}
/** Le retard, par paliers. */
export const behind = (raw: number) => { const m = step(Math.max(6, raw)); return m < 60 ? tr('{0} min de retard', m) : tr('{0} h de retard', m / 60); };
/** À l'heure ou en retard, à côté de « il y a 5 min » : jamais l'heure exacte. */
export const punctual = (late: number) => (late ? behind(late) : tr('À l’heure'));
/** Une semaine de flammes, puis on recommence. */
export const Week = ({ n }: { n: number }) => { const k = n ? ((n - 1) % 7) + 1 : 0; return <span className="week" aria-hidden="true">{[...Array(7)].map((_, i) => <i key={i} data-on={i < k}><Icon n="flame" fill /></i>)}</span>; };
export const Timer = ({ left }: { left: number }) => <time role="timer" aria-label={tr('Temps restant')}>{clock(left)}</time>;

const pic = (src: string, cors = false) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); if (cors) i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = no; i.src = src; });
/** L'image à partager, format story. La photo entière devient un cadran : le chemin de fer doré des montres rectangulaires l'entoure, et « 10 » « 10 » se lisent là où pointent les aiguilles à 10 h 10. */
export async function card(x: Ten10, n: number, handle: string) {
  const [photo, logo] = await Promise.all([pic(x.url, true), pic('/marque/10-10-or.png')]); await document.fonts.load('700 40px "Archivo Variable"').catch(() => {});
  const c = document.createElement('canvas'), W = c.width = 1080, H = c.height = 1920, g = c.getContext('2d')!, late = x.late ?? 0, font = (w: number, s: number) => { g.font = `${w} ${s}px "Archivo Variable", Arial, sans-serif`; };
  const gold = (x0: number, y0: number, x1: number, y1: number) => { const o = g.createLinearGradient(x0, y0, x1, y1); o.addColorStop(0, '#fff1d2'); o.addColorStop(.45, '#d9b077'); o.addColorStop(1, '#9a6f3a'); return o; };
  // le fond : la photo elle-même, très sombre et floue, pour que chaque image ait sa couleur
  g.fillStyle = '#0b0b0c'; g.fillRect(0, 0, W, H);
  const t = document.createElement('canvas'); t.width = 27; t.height = 48; const q = t.getContext('2d')!, z = Math.max(27 / photo.width, 48 / photo.height); q.drawImage(photo, (27 - photo.width * z) / 2, (48 - photo.height * z) / 2, photo.width * z, photo.height * z); g.imageSmoothingQuality = 'high'; g.globalAlpha = .34; g.drawImage(t, 0, 0, W, H); g.globalAlpha = 1;
  const v = g.createRadialGradient(W / 2, 900, 300, W / 2, 900, 1150); v.addColorStop(0, 'rgba(11,11,12,.35)'); v.addColorStop(1, 'rgba(11,11,12,.96)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
  // l'en-tête
  g.textAlign = 'center'; const lw = 250, lh = lw * logo.height / logo.width; g.drawImage(logo, (W - lw) / 2, 138, lw, lh);
  // la photo, jamais coupée
  const k = Math.min(800 / photo.width, 1000 / photo.height), w = photo.width * k, h = photo.height * k, cx = W / 2, cy = 905, rr = (m: number, r: number) => { g.beginPath(); g.roundRect(cx - w / 2 - m, cy - h / 2 - m, w + 2 * m, h + 2 * m, r); };
  g.save(); rr(0, 44); g.clip(); g.drawImage(photo, cx - w / 2, cy - h / 2, w, h); g.restore();
  // le chemin de fer : soixante minutes, douze heures
  const or = gold(cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2), IN = 22, OUT = 50; g.strokeStyle = or; g.lineWidth = 2.5; rr(IN, 62); g.stroke(); rr(OUT, 86); g.stroke();
  g.save(); const ring = new Path2D(); ring.roundRect(cx - w / 2 - OUT, cy - h / 2 - OUT, w + 2 * OUT, h + 2 * OUT, 86); ring.roundRect(cx - w / 2 - IN, cy - h / 2 - IN, w + 2 * IN, h + 2 * IN, 62); g.clip(ring, 'evenodd');
  const A = w / 2 + 36, B = h / 2 + 36; g.fillStyle = or;
  for (let i = 0; i < 60; i++) { // à pas réguliers le long du cadre, en partant de midi
    const P = 4 * (A + B), d = (i / 60) * P, [px, py, side] = d < A ? [d, -B, 0] : d < A + 2 * B ? [A, d - A - B, 1] : d < 3 * A + 2 * B ? [2 * A + 2 * B - d, B, 0] : d < 3 * A + 4 * B ? [-A, 3 * A + 3 * B - d, 1] : [d - P, -B, 0], f = i % 5 ? 3 : 11;
    if (side) g.fillRect(cx + px - 30, cy + py - f / 2, 60, f); else g.fillRect(cx + px - f / 2, cy + py - 30, f, 60);
  }
  g.restore();
  // « 10 » et « 10 », à la place des aiguilles
  const y10 = cy - (w / 2 + 36) / Math.tan(Math.PI / 3); font(800, 58); g.textBaseline = 'middle';
  for (const s of [-1, 1]) { const X = cx + s * (w / 2 + 36); g.fillStyle = '#0b0b0c'; g.beginPath(); g.roundRect(X - 46, y10 - 42, 92, 84, 26); g.fill(); g.strokeStyle = or; g.lineWidth = 3; g.stroke(); g.fillStyle = gold(X - 40, y10 - 30, X + 40, y10 + 30); g.fillText('10', X, y10 + 4); }
  // à l'heure ou en retard : le cachet, à cheval sur le cadre
  const bottom = cy + h / 2 + 36; font(800, 46); const word = punctual(late), ww = g.measureText(word).width + 84; g.beginPath(); g.roundRect(cx - ww / 2, bottom - 46, ww, 92, 46);
  if (late) { g.fillStyle = '#0b0b0c'; g.fill(); g.strokeStyle = or; g.lineWidth = 3; g.stroke(); g.fillStyle = '#f3dfba'; } else { g.fillStyle = gold(cx - ww / 2, bottom - 46, cx + ww / 2, bottom + 46); g.fill(); g.fillStyle = '#17110a'; }
  g.fillText(word, cx, bottom + 3); g.textBaseline = 'alphabetic';
  // la montre, son porteur, ses jours de suite
  let y = Math.max(bottom + 150, 1560); const watch = [x.name, x.model].filter(Boolean).join(' '); g.fillStyle = '#f6f3ec';
  if (watch) { let s = 68; do font(780, s -= 2); while (s > 34 && g.measureText(watch).width > W - 150); g.fillText(watch, cx, y, W - 150); y += 74; }
  font(600, 42); const at = `@${handle}`, fl = n > 1 ? String(n) : '', gap = fl ? 34 : 0, a1 = g.measureText(at).width; font(800, 44); const a2 = fl ? g.measureText(fl).width + 52 : 0, x0 = cx - (a1 + gap + a2) / 2; g.textAlign = 'left'; font(600, 42); g.fillStyle = '#ffffffc4'; g.fillText(at, x0, y);
  if (fl) { g.save(); g.translate(x0 + a1 + gap, y - 40); g.scale(2, 2); g.fillStyle = '#ff9a3d'; g.fill(new Path2D(FLAME)); g.restore(); font(800, 44); g.fillStyle = '#ff9a3d'; g.fillText(fl, x0 + a1 + gap + 52, y); }
  g.textAlign = 'center'; font(700, 36); g.fillStyle = gold(cx - 200, 0, cx + 200, 0); g.fillText('10-10.watch', cx, 1800);
  return new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('image'))), 'image/jpeg', .94));
}
/** Vers les applis du téléphone ; sur ordinateur, l'image se télécharge. */
export interface Ten10 { url: string; late: number | null; model?: string; name?: string }
export async function shareTen(x: Ten10, n: number, handle: string) {
  const b = await card(x, n, handle), f = new File([b], '10-10.jpg', { type: 'image/jpeg' });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = '10-10.jpg'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4);
}
