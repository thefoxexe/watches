/** Recadrage : le centre visé (de 0 à 1) et le zoom, 1 étant la plus grande zone possible. */
export interface Aim { x: number; y: number; z: number }
export const ZOOM = 4;
const clamp = (v: number, a: number, b: number) => Math.min(Math.max(v, a), b);
/** Zone de l'image à garder, toujours à l'intérieur. `ratio` : largeur ÷ hauteur, 0 pour celui de la photo. */
export function area(iw: number, ih: number, ratio: number, a: Aim) {
  const r = ratio || iw / ih, w = Math.min(iw, ih * r) / clamp(a.z, 1, ZOOM), h = w / r;
  return { x: clamp(a.x * iw, w / 2, iw - w / 2) - w / 2, y: clamp(a.y * ih, h / 2, ih - h / 2) - h / 2, w, h };
}
/** Le même cadrage, ramené dans l'image : sans cela, le doigt continuerait de pousser dans le vide. */
export function settle(iw: number, ih: number, ratio: number, a: Aim): Aim {
  const z = clamp(a.z, 1, ZOOM), k = area(iw, ih, ratio, { ...a, z }); return { x: (k.x + k.w / 2) / iw, y: (k.y + k.h / 2) / ih, z };
}
