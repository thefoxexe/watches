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
/** L'image à partager, format story : deux « 10 » géants, la photo entière posée dessus. Le texte vit dans les coins libres ou sur la photo, jamais sur les chiffres. */
export async function card(x: Ten10, n: number, handle: string) {
  const [photo, logo] = await Promise.all([pic(x.url, true), pic('/marque/10-10-or.png')]); await Promise.all([860, 700].map((w) => document.fonts.load(`${w} 40px "Archivo Variable"`))).catch(() => {});
  const c = document.createElement('canvas'), W = c.width = 1080, H = c.height = 1920, g = c.getContext('2d')!, late = x.late ?? 0, font = (w: number, s: number) => { g.font = `${w} ${s}px "Archivo Variable", Arial, sans-serif`; };
  const fit = (t: string, w: number, s: number, max: number) => { do font(w, s--); while (s > 24 && g.measureText(t).width > max); };
  const gold = (x0: number, y0: number, x1: number, y1: number) => { const o = g.createLinearGradient(x0, y0, x1, y1); o.addColorStop(0, '#fff1d2'); o.addColorStop(.5, '#e0b880'); o.addColorStop(1, '#b98a4b'); return o; };
  g.fillStyle = '#0b0b0c'; g.fillRect(0, 0, W, H); g.imageSmoothingQuality = 'high';
  // les deux « 10 », calés sur leur encre : en haut à gauche, en bas à droite
  g.fillStyle = '#f3f2ef'; g.letterSpacing = '-52px'; font(860, 640); const m = g.measureText('10'), up = m.actualBoundingBoxAscent, ink = m.actualBoundingBoxRight; g.fillText('10', 62 + m.actualBoundingBoxLeft, 112 + up); g.fillText('10', W - 62 - ink, H - 112); g.letterSpacing = '0px';
  // la photo, jamais coupée
  const k = Math.min(760 / photo.width, 1190 / photo.height), w = photo.width * k, h = photo.height * k, l = (W - w) / 2, t = (H - h) / 2;
  g.save(); g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 70; g.shadowOffsetY = 24; g.fillStyle = '#0b0b0c'; g.beginPath(); g.roundRect(l, t, w, h, 40); g.fill(); g.restore();
  g.save(); g.beginPath(); g.roundRect(l, t, w, h, 40); g.clip(); g.drawImage(photo, l, t, w, h); const v = g.createLinearGradient(0, t + h - 380, 0, t + h); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.82)'); g.fillStyle = v; g.fillRect(l, t + h - 380, w, 380); g.restore();
  // sur la photo : la montre, son porteur, ses jours de suite, puis le cachet en haut
  const L = l + 40, max = w - 80, fire = n > 1 ? String(n) : ''; let y = t + h - 44; g.textBaseline = 'alphabetic';
  font(800, 40); const fw = fire ? g.measureText(fire).width + 50 : 0; fit(`@${handle}`, 620, 40, max - fw - 24); g.fillStyle = '#ffffffd9'; g.fillText(`@${handle}`, L, y);
  if (fire) { font(800, 40); g.fillStyle = '#ff9a3d'; g.fillText(fire, L + max - fw + 50, y); g.save(); g.translate(L + max - fw, y - 36); g.scale(1.8, 1.8); g.fill(new Path2D(FLAME)); g.restore(); }
  y -= 58; g.fillStyle = '#fff'; if (x.model) { fit(x.model, x.name ? 560 : 780, x.name ? 46 : 64, max); g.fillText(x.model, L, y); y -= 60; } if (x.name) { fit(x.name, 800, 68, max); g.fillText(x.name, L, y); }
  const word = punctual(late); font(800, 40); const ww = g.measureText(word).width + 60; g.beginPath(); g.roundRect(l + 30, t + 30, ww, 78, 39); g.fillStyle = late ? 'rgba(11,11,12,.78)' : gold(l + 30, t + 30, l + 30 + ww, t + 108); g.fill(); g.fillStyle = late ? '#fff' : '#17110a'; g.textBaseline = 'middle'; g.fillText(word, l + 60, t + 72);
  // les coins libres : le logo, puis la question et l'adresse
  const lw = 206; g.drawImage(logo, W - 62 - lw, 112, lw, lw * logo.height / logo.width);
  g.textBaseline = 'alphabetic'; font(700, 36); g.fillStyle = '#f3f2ef'; g.fillText('What are', 62, H - 200); g.fillText('you wearing?', 62, H - 158); g.fillStyle = gold(62, 0, 300, 0); g.fillText('10-10.watch', 62, H - 112);
  return new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('image'))), 'image/jpeg', .94));
}
/** Vers les applis du téléphone ; sur ordinateur, l'image se télécharge. */
export interface Ten10 { url: string; late: number | null; model?: string; name?: string }
export async function shareTen(x: Ten10, n: number, handle: string) {
  const b = await card(x, n, handle), f = new File([b], '10-10.jpg', { type: 'image/jpeg' });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = '10-10.jpg'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4);
}
