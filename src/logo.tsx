import raw from './data/logos.txt?raw';
import { useApp } from './lib/app';

/* Le logo d'une marque, d'une seule teinte pour que toutes aillent ensemble. Il sert à la reconnaître : 10-10 est indépendant des marques. */
const RATIO = new Map(raw.split('\n').filter((l) => l && l[0] !== '#').map((l) => { const [k, r] = l.split('~'); return [k, +r] as const; }));
export const hasLogo = (brand: string) => RATIO.has(brand);
/** Sans logo libre d'usage, le nom de la marque en tient lieu. La taille suit la forme : un logo large et un blason pèsent pareil à l'œil. */
export function Logo({ brand }: { brand: string }) {
  const { brandName } = useApp(), r = RATIO.get(brand);
  if (!r) return <span className="logo-n" aria-hidden="true">{brandName(brand)}</span>;
  return <span className="logo" aria-hidden="true" style={{ aspectRatio: r, width: `${Math.min(76, 40 * Math.sqrt(r))}%`, '--l': `url(/logos/${brand}.webp)` } as React.CSSProperties} />;
}
