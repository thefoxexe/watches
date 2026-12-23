import data from './photos.json';
import type { Watch } from './watches';

/** f : nom de fichier dans public/photos ; x, y : point d'intérêt du recadrage, en %. */
export type Photo = { f: string; by: string; lic: string; licurl: string; page: string; title: string; x?: number; y?: number; w: number; h: number };
const D = data as unknown as {
  photos: Record<string, Photo>;
  watch: Record<string, [string, 0 | 1]>; // [photo, 1 = référence exacte, 0 = même modèle]
  brand: Record<string, string>;
  hero: string | null; vault?: string; login?: string;
};
export const PHOTOS = D.photos;
export const photoOf = (w: Watch): { p: Photo; exact: boolean } | null => {
  const m = D.watch[w.id];
  return m && D.photos[m[0]] ? { p: D.photos[m[0]], exact: m[1] === 1 } : null;
};
export const brandPhoto = (b: string): Photo | null => D.photos[D.brand[b]] ?? null;
export const scene = (k: 'hero' | 'vault' | 'login'): Photo | null => D.photos[D[k] ?? ''] ?? null;
export const src = (p: Photo) => `./photos/${p.f}`;
