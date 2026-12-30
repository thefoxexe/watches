/** Les photos du site (src/data/photos.txt), avec leur source : un fichier « nom.jpg » en largeur et « nom-v.jpg » en hauteur dans public/photos/montres. */
export interface Pic { name: string; label: string; by: string; from: string; licence: string; brand: string; fits: RegExp | null; wide: string; tall: string }
export const pics = (text: string): Pic[] => text.split('\n').filter((l) => l && l[0] !== '#').map((l) => {
  const [name, label, by, from, licence, brand, fits] = l.split('~');
  return { name, label: label.replace(/ ([:;?!»])/g, '\u00a0$1').replace(/« /g, '«\u00a0'), by, from, licence, brand, fits: fits ? new RegExp(fits) : null, wide: `/photos/montres/${name}.jpg`, tall: `/photos/montres/${name}-v.jpg` };
});
/** Unsplash et Pexels n'exigent pas de crédit sous la photo : la page des crédits suffit. Les licences Creative Commons, si. */
export const under = (p: Pic) => (p.from.includes('wikimedia') ? credit(p) : '');
export const credit = (p: Pic) => p.by === '10-10' ? 'Photo 10-10' : `Photo${p.by ? ` ${p.by},` : ''} ${p.from.includes('wikimedia') ? `Wikimedia Commons, ${p.licence}${/-(nuit|noir)$/.test(p.name) ? ', retouche 10-10' : ''}` : p.licence === 'Pexels' ? 'Pexels' : 'Unsplash'}`;
export const cover = (all: Pic[], brand: string) => all.find((p) => p.brand === brand);
/** Les photos dignes d'une vitrine : elles seules ouvrent la page d'une marque. Les autres marques y montrent leur logo. */
const NIGHT = /-nuit$/; // tirages noir et blanc assombris par 10-10, faits pour les en-têtes
const FINE = new Set('explorer speedmaster-noire presage g-shock-2100 nomos citizen timex trois-ponts grand-seiko patek zenith-squelette tag-carrera tissot-mouvement hublot-square-bang longines-master iwc-perpetuel oris-williams blancpain-villeret hamilton-open-heart reverso rado-true frederique-constant navitimer orient-main apple-watch fossil'.split(' '));
export const showcase = (all: Pic[], brand: string) => all.find((p) => p.brand === brand && (FINE.has(p.name) || NIGHT.test(p.name)));
export const pictured = (all: Pic[], brand: string, name: string, ref: string) => all.find((p) => p.brand === brand && p.fits?.test(`${name} ${ref}`.trim()));
