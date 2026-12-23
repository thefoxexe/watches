import { useSyncExternalStore } from 'react';
import data from './photos.json';
import type { Watch } from './watches';

/** f : fichier de public/photos, sinon url : image servie par Wikimedia Commons ; x, y : point d'intérêt du recadrage, en %. */
export type Photo = { f?: string; url?: string; by: string; lic: string; licurl: string; page: string; title: string; x?: number; y?: number; w: number; h: number };
const D = data as unknown as {
  photos: Record<string, Photo>;
  watch: Record<string, [string, 0 | 1]>; // [photo, 1 = référence exacte, 0 = même modèle]
  brand: Record<string, string>;
  hero: string | null; vault?: string; login?: string;
};
export const PHOTOS = D.photos;
/** Aperçu publié sans accès aux images externes : seules les photos locales comptent. */
const LOCAL_ONLY = import.meta.env.VITE_LOCAL_PHOTOS === '1';
const failed = new Set<Photo>(), subs = new Set<() => void>();
let version = 0;
/** Photo injoignable : toute la page repasse au dessin, légende comprise. */
export const fail = (p: Photo) => { if (failed.has(p)) return; failed.add(p); version++; subs.forEach((f) => f()); };
export const usePhotoFailures = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => version);
const ok = (p?: Photo) => (p && !failed.has(p) && (p.f || !LOCAL_ONLY) ? p : null);
export const photoOf = (w: Watch): { p: Photo; exact: boolean } | null => {
  const m = D.watch[w.id], p = m && ok(D.photos[m[0]]);
  return p ? { p, exact: m[1] === 1 } : null;
};
export const brandPhoto = (b: string) => ok(D.photos[D.brand[b]]);
export const scene = (k: 'hero' | 'vault' | 'login') => ok(D.photos[D[k] ?? '']);
export const src = (p: Photo) => (p.f ? `./photos/${p.f}` : p.url!);
