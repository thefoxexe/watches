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
/** Ce que dit une affiche à partager. `big` : un ou deux nombres géants ; le QR mène à `link`. */
interface Poster { big: [string, string?]; photo: string; tag: string; dim?: boolean; title?: string; sub?: string; by?: string; fire?: number; link: string }
/** L'affiche, format story : les nombres géants, la photo entière posée dessus. Le texte vit dans les coins libres ou sur la photo, jamais sur les chiffres. */
async function poster(x: Poster) {
  const [photo, logo, { default: qr }] = await Promise.all([pic(x.photo, true), pic('/marque/10-10-or.png'), import('qrcode-generator')]); await Promise.all([860, 700].map((w) => document.fonts.load(`${w} 40px "Archivo Variable"`))).catch(() => {});
  const c = document.createElement('canvas'), W = c.width = 1080, H = c.height = 1920, g = c.getContext('2d')!, two = x.big[1], font = (w: number, s: number) => { g.font = `${w} ${s}px "Archivo Variable", Arial, sans-serif`; };
  const fit = (t: string, w: number, s: number, max: number) => { do font(w, s--); while (s > 24 && g.measureText(t).width > max); };
  const gold = (x0: number, y0: number, x1: number, y1: number) => { const o = g.createLinearGradient(x0, y0, x1, y1); o.addColorStop(0, '#fff1d2'); o.addColorStop(.5, '#e0b880'); o.addColorStop(1, '#b98a4b'); return o; };
  g.fillStyle = '#0b0b0c'; g.fillRect(0, 0, W, H); g.imageSmoothingQuality = 'high';
  // les nombres, calés sur leur encre : en haut à gauche et en bas à droite ; seul, il prend toute la largeur
  g.fillStyle = '#f3f2ef'; g.letterSpacing = '-52px'; font(860, 640); if (!two) { const r = g.measureText(x.big[0]), k = (W - 124) / (r.actualBoundingBoxRight + r.actualBoundingBoxLeft); g.letterSpacing = `${-52 * k}px`; font(860, 640 * k); }
  const m = g.measureText(x.big[0]), up = m.actualBoundingBoxAscent; g.fillText(x.big[0], 62 + m.actualBoundingBoxLeft, 112 + up); if (two) g.fillText(two, W - 62 - g.measureText(two).actualBoundingBoxRight, H - 112); g.letterSpacing = '0px';
  // la photo, jamais coupée
  const k = Math.min(760 / photo.width, 1150 / photo.height), w = photo.width * k, h = photo.height * k, l = (W - w) / 2, t = two ? (H - h) / 2 : Math.max(112 + up * .72, (H - h) / 2 - 20);
  g.save(); g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 70; g.shadowOffsetY = 24; g.fillStyle = '#0b0b0c'; g.beginPath(); g.roundRect(l, t, w, h, 40); g.fill(); g.restore();
  g.save(); g.beginPath(); g.roundRect(l, t, w, h, 40); g.clip(); g.drawImage(photo, l, t, w, h); const v = g.createLinearGradient(0, t + h - 380, 0, t + h); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.82)'); g.fillStyle = v; g.fillRect(l, t + h - 380, w, 380); g.restore();
  // sur la photo : la montre, son porteur, ses jours de suite, puis le cachet en haut
  const L = l + 40, max = w - 80, fire = (x.fire ?? 0) > 1 ? String(x.fire) : ''; let y = t + h - 44; g.textBaseline = 'alphabetic';
  font(800, 40); const fw = fire ? g.measureText(fire).width + 50 : 0;
  if (fire) { g.fillStyle = '#ff9a3d'; g.fillText(fire, L + max - fw + 50, y); g.save(); g.translate(L + max - fw, y - 36); g.scale(1.8, 1.8); g.fill(new Path2D(FLAME)); g.restore(); }
  if (x.by) { fit(x.by, 620, 40, max - fw - 24); g.fillStyle = '#ffffffd9'; g.fillText(x.by, L, y); y -= 58; }
  g.fillStyle = '#fff'; if (x.sub) { fit(x.sub, x.title ? 560 : 780, x.title ? 46 : 64, max); g.fillText(x.sub, L, y); y -= 60; } if (x.title) { fit(x.title, 800, 68, max); g.fillText(x.title, L, y); }
  font(800, 40); const ww = g.measureText(x.tag).width + 60; g.beginPath(); g.roundRect(l + 30, t + 30, ww, 78, 39); g.fillStyle = x.dim ? 'rgba(11,11,12,.78)' : gold(l + 30, t + 30, l + 30 + ww, t + 108); g.fill(); g.fillStyle = x.dim ? '#fff' : '#17110a'; g.textBaseline = 'middle'; g.fillText(x.tag, l + 60, t + 72); g.textBaseline = 'alphabetic';
  // les coins libres : le logo et la question, puis le QR et l'adresse
  const lw = 206, lh = lw * logo.height / logo.width, ly = two ? 112 : H - 112 - lh, R = W - 62; g.drawImage(logo, R - lw, ly, lw, lh);
  if (two) { g.textAlign = 'right'; font(700, 31); g.fillStyle = '#f3f2ef'; g.fillText('What are', R, ly + lh + 52); g.fillText('you wearing?', R, ly + lh + 88); g.textAlign = 'left'; }
  const Q = 222, q = qr(0, 'M'); q.addData(x.link); q.make(); const N = q.getModuleCount(), u = Math.floor((Q - 24) / N), o = Math.round((Q - u * N) / 2), top = H - 112 - 42 - Q;
  g.fillStyle = '#fff'; g.beginPath(); g.roundRect(62, top, Q, Q, 26); g.fill(); g.fillStyle = '#0b0b0c'; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (q.isDark(i, j)) g.fillRect(62 + o + j * u, top + o + i * u, u, u);
  font(740, 37); g.fillStyle = gold(62, 0, 284, 0); g.fillText('10-10.watch', 62, H - 112, Q);
  return new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('image'))), 'image/jpeg', .94));
}
/** Le QR mène à la page qui explique le 10-10, et compte l'ami qui invite. */
const link = (handle: string, page: string) => `https://www.10-10.watch/${page}?ami=${handle}`;
export const card = (x: Ten10, n: number, handle: string) => poster({ big: ['10', '10'], photo: x.url, tag: punctual(x.late ?? 0), dim: !!x.late, title: x.name, sub: x.model, by: `@${handle}`, fire: n, link: link(handle, 'le-10-10') });
export interface Ten10 { url: string; late: number | null; model?: string; name?: string }
export const shareTen = async (x: Ten10, n: number, handle: string) => send(await card(x, n, handle));
/** Vers les applis du téléphone ; sur ordinateur, l'image se télécharge. */
async function send(b: Blob) {
  const f = new File([b], '10-10.jpg', { type: 'image/jpeg' });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = '10-10.jpg'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4);
}
