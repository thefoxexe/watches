import type { Contest } from './db';

export const slugify = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const HANDLE = /^[a-z0-9][a-z0-9-]{1,18}[a-z0-9]$/;
export const plural = (n: number, one: string, many = one + 's') => `${n.toLocaleString('fr-CH')} ${n < 2 ? one : many}`;

export function ago(iso: string, now = Date.now()): string {
  const s = Math.max(0, (now - Date.parse(iso)) / 1000);
  if (s < 60) return 'à l’instant';
  if (s < 3600) return `il y a ${Math.floor(s / 60)} min`;
  if (s < 86400) return `il y a ${Math.floor(s / 3600)} h`;
  if (s < 604800) return `il y a ${Math.floor(s / 86400)} j`;
  return new Date(iso).toLocaleDateString('fr-CH', { day: 'numeric', month: 'long', year: 'numeric' });
}
export const phase = (c: Pick<Contest, 'starts_at' | 'ends_at'>, now = Date.now()): 'avant' | 'ouvert' | 'fini' =>
  now < Date.parse(c.starts_at) ? 'avant' : now > Date.parse(c.ends_at) ? 'fini' : 'ouvert';
export function left(iso: string, now = Date.now()): string {
  const m = Math.max(0, Math.floor((Date.parse(iso) - now) / 60000));
  const d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60);
  return d ? `${plural(d, 'jour')}${h ? ` et ${h} h` : ''}` : h ? `${h} h ${m % 60} min` : `${m} min`;
}
/** Répartit les photos dans la colonne la plus courte, sans déplacer celles déjà posées. */
export function columns<T extends { w: number; h: number }>(items: T[], n: number, extra = 0): T[][] {
  const cols: T[][] = Array.from({ length: n }, () => []), tall = Array(n).fill(0);
  for (const it of items) { const i = tall.indexOf(Math.min(...tall)); cols[i].push(it); tall[i] += ratio(it) + extra; }
  return cols;
}
/** Hauteur ÷ largeur affichée, bornée pour que rien n'écrase la grille. */
export const ratio = (p: { w: number; h: number }) => Math.min(1.4, Math.max(0.66, p.h / p.w));

/** Réduit la photo et la réencode : plus légère, et sans la position GPS que les téléphones y inscrivent. */
export async function shrink(file: File, max = 1600): Promise<{ blob: Blob; w: number; h: number }> {
  const img = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => { throw new Error('Ce fichier n’est pas une photo lisible. Essayez un JPEG ou un PNG.'); });
  if (Math.min(img.width, img.height) < 300) throw new Error('Cette photo est trop petite : il faut au moins 300 pixels de côté.');
  const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
  const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', 0.86));
  if (!blob) throw new Error('La photo n’a pas pu être préparée.');
  return { blob, w: c.width, h: c.height };
}
/** Angles des aiguilles, heure et minute, à cet instant. */
export const hands = (): [number, number] => { const d = new Date(), m = d.getMinutes() + d.getSeconds() / 60; return [((d.getHours() % 12) + m / 60) * 30, m * 6]; };
