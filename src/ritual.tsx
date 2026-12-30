import { clock, step } from './lib/ten';
import { lang, tr } from './lib/i18n';
import { Icon } from './ui';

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
export const hhmm = (iso: string) => new Intl.DateTimeFormat(lang(), { hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(iso));
/** Le retard, par paliers. */
export const behind = (raw: number) => { const m = step(Math.max(6, raw)); return m < 60 ? tr('{0} min de retard', m) : tr('{0} h de retard', m / 60); };
/** Le tampon posé sur la photo : l'heure exacte, et si on était au rendez-vous. */
export const Stamp = ({ at, late }: { at: string; late: number }) => <p className="stamp" data-ok={!late}><Dial size={46} /><b>{hhmm(at)}</b><span>{late ? behind(late) : tr('À l’heure')}</span></p>;
/** Une semaine de flammes, puis on recommence. */
export const Week = ({ n }: { n: number }) => { const k = n ? ((n - 1) % 7) + 1 : 0; return <span className="week" aria-hidden="true">{[...Array(7)].map((_, i) => <i key={i} data-on={i < k}><Icon n="flame" fill /></i>)}</span>; };
export const Timer = ({ left }: { left: number }) => <time role="timer" aria-label={tr('Temps restant')}>{clock(left)}</time>;

const pic = (src: string, cors = false) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); if (cors) i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = no; i.src = src; });
/** L'image à partager : sa photo, le tampon, ses flammes, et l'adresse. Format story. */
async function card(url: string, at: string, late: number, n: number, handle: string) {
  const [photo, logo] = await Promise.all([pic(url, true), pic('/marque/10-10-or.png')]); await document.fonts.load('700 40px "Archivo Variable"').catch(() => {});
  const c = document.createElement('canvas'), W = c.width = 1080, H = c.height = 1920, g = c.getContext('2d')!, k = Math.max(W / photo.width, H / photo.height), F = '"Archivo Variable", Arial, sans-serif';
  g.drawImage(photo, (W - photo.width * k) / 2, (H - photo.height * k) / 2, photo.width * k, photo.height * k);
  const shade = (y0: number, y1: number, a: number) => { const s = g.createLinearGradient(0, y0, 0, y1); s.addColorStop(0, `rgba(5,5,5,${a})`); s.addColorStop(1, 'rgba(5,5,5,0)'); g.fillStyle = s; g.fillRect(0, Math.min(y0, y1), W, Math.abs(y1 - y0)); }; shade(0, 620, .8); shade(H, H - 900, .92);
  g.drawImage(logo, W / 2 - 170, 210, 340, 340 * logo.height / logo.width); g.textAlign = 'center';
  const or = g.createLinearGradient(240, 1240, 840, 1500); or.addColorStop(0, '#fff1d2'); or.addColorStop(.5, '#d9b077'); or.addColorStop(1, '#a87a41');
  g.fillStyle = or; g.font = `750 250px ${F}`; g.fillText(hhmm(at), W / 2, 1450); g.fillStyle = '#f6f4ef'; g.font = `650 58px ${F}`; g.fillText(late ? behind(late) : tr('À l’heure'), W / 2, 1535);
  if (n > 1) { g.fillStyle = '#ff9a3d'; g.font = `650 46px ${F}`; g.fillText(`🔥 ${tr('{0} jours de suite', n)}`, W / 2, 1612); }
  g.fillStyle = '#ffffffc8'; g.font = `600 40px ${F}`; g.fillText(`@${handle}  |  10-10.watch`, W / 2, 1700);
  return new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('image'))), 'image/jpeg', .93));
}
/** Vers les applis du téléphone ; sur ordinateur, l'image se télécharge. */
export async function shareTen(x: { url: string; created_at: string; late: number | null }, n: number, handle: string) {
  const b = await card(x.url, x.created_at, x.late ?? 0, n, handle), f = new File([b], '10-10.jpg', { type: 'image/jpeg' });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = '10-10.jpg'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4);
}
