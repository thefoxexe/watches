import raw from '../data/prestige.txt?raw';
import type { Shelf, Watch } from './db';

/* L'ordre d'une collection. Le rang des marques et le niveau de prix des modèles viennent de « prestige.txt » et ne s'affichent jamais. */
const [top, low] = raw.split('\n\n'), key = (s: string) => s.normalize('NFD').toLowerCase().replace(/[^a-z0-9]/g, '');
const RANK = new Map(top.split('\n').filter((l) => l[0] !== '#').flatMap((l, i) => l.split(' ').map((b) => [b, i] as const)));
const PRICE = new Map(low.trim().split('\n').map((l) => { const [b, m] = l.split('='); return [b, m.split(' ').map((x) => { const [n, p] = x.split(':'); return [n, +p] as const; }).sort((x, y) => y[0].length - x[0].length)] as const; }));
const rank = (b: string) => RANK.get(b) ?? 3.5, price = (w: Pick<Watch, 'brand' | 'model'>) => { const k = key(w.model); return PRICE.get(w.brand)?.find(([n]) => k.includes(n))?.[1] ?? 0; };
const by = new Intl.Collator('fr', { numeric: true, sensitivity: 'base' }).compare;

/** La liste reçue va de la plus récente à la plus ancienne ; cet ordre départage les égalités. */
export function arrange<W extends Pick<Watch, 'brand' | 'model' | 'year' | 'rank'>>(list: W[], how: Shelf | undefined, name: (b: string) => string): W[] {
  const s = [...list], brand = (a: W, b: W) => by(name(a.brand), name(b.brand));
  if (how === 'recent') return s;
  if (how === 'brand') return s.sort((a, b) => brand(a, b) || by(a.model, b.model));
  if (how === 'year') return s.sort((a, b) => (b.year ?? 0) - (a.year ?? 0)); // sans année : à la fin
  if (how === 'mine') return s.sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0)); // pas encore rangée : en tête
  return s.sort((a, b) => rank(a.brand) - rank(b.brand) || price(b) - price(a) || brand(a, b));
}
/** Les grandes marques, de la plus connue à la moins connue : elles passent devant dans la recherche, l'exploration et le choix d'une marque. */
export const FAMOUS = 'rolex patek-philippe audemars-piguet omega cartier vacheron-constantin tudor jaeger-lecoultre breitling iwc panerai tag-heuer hublot a-lange-sohne zenith grand-seiko breguet blancpain richard-mille longines seiko tissot casio citizen hamilton nomos-glashutte oris timex swatch orient'.split(' ');
export const fame = (b: string) => { const i = FAMOUS.indexOf(b); return i < 0 ? FAMOUS.length : i; };
