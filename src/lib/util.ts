import { tr, word, locale } from './i18n';
export const slugify = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const HANDLE = /^[a-z0-9][a-z0-9-]{1,18}[a-z0-9]$/;
export const plural = (n: number, one: string, many = one + 's') => `${n.toLocaleString(locale())} ${word(n, one, many)}`;

export function ago(iso: string, now = Date.now()): string {
  const s = Math.max(0, (now - Date.parse(iso)) / 1000);
  if (s < 60) return tr('à l’instant');
  if (s < 3600) return tr('il y a {0} min', Math.floor(s / 60));
  if (s < 86400) return tr('il y a {0} h', Math.floor(s / 3600));
  if (s < 604800) return tr('il y a {0} j', Math.floor(s / 86400));
  return new Date(iso).toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' });
}
/** Chaleur d'un sujet : l'engagement compte de moins en moins à mesure qu'il vieillit. */
export const heat = (t: { votes: number; replies: number; created_at: string }) => { const n = t.votes + t.replies; return Math.sign(n) * Math.log10(Math.max(1, Math.abs(n))) + Date.parse(t.created_at) / 45e6; };
export type Node<T> = T & { kids: Node<T>[] };
/** Range les réponses sous celle à laquelle elles répondent, en gardant leur ordre. */
export function tree<T extends { id: string; parent: string | null }>(list: T[]): Node<T>[] {
  const all = new Map(list.map((x) => [x.id, { ...x, kids: [] } as Node<T>])), top: Node<T>[] = [];
  for (const n of all.values()) (n.parent && all.has(n.parent) ? all.get(n.parent)!.kids : top).push(n);
  return top;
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
export async function shrink(file: Blob, max = 2048): Promise<{ blob: Blob; w: number; h: number }> {
  const img = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => { throw new Error(tr('Ce fichier n’est pas une photo lisible. Essayez un JPEG ou un PNG.')); });
  if (Math.min(img.width, img.height) < 300) throw new Error(tr('Cette photo est trop petite : il faut au moins 300 pixels de côté.'));
  const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  const g = c.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
  const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', 0.9));
  if (!blob) throw new Error(tr('La photo n’a pas pu être préparée.'));
  return { blob, w: c.width, h: c.height };
}

/** Espace insécable devant la ponctuation double : jamais un « ? » seul à la ligne. */
export const fr = (s: string) => s.replace(/ ([:;?!»])/g, '\u00a0$1');
/** Google refuse les navigateurs cachés dans les applis (TikTok, Instagram…) : on n'y montre pas un bouton qui échouerait. */
export const inApp = (ua: string, alone = false) => /musical_ly|Bytedance|TikTok|Instagram|FBAN|FBAV|FB_IAB|Snapchat|Pinterest|Line\/|LinkedInApp|; wv\)/i.test(ua) || (/iPhone|iPad|iPod/.test(ua) && /AppleWebKit/.test(ua) && !/Safari\//.test(ua) && !alone);
