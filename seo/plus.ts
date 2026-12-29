import type { Lang } from '../src/lib/i18n';
/** Ce que nos fiches permettent de dire d'une marque ou d'une référence : comparaisons de tailles, mouvements, lectures. */
type More = { read: string; others: (b: string) => string; rest: (n: number) => string; call: [string, string]; cal: (b: string, c: string, n: number, all: number) => string; common: (b: string, mm: string, n: number) => string; rank: (b: string, n: number, less: number, more: number) => string };
export const PLUS: Record<Lang, More> = {
  fr: { read: 'À lire dans le Journal', call: ['Et vous, vous portez quoi ?', 'Montrez votre montre et trouvez ceux qui ont la même. C’est gratuit et ça prend une minute.'], cal: (b, c, n, all) => `Le mouvement le plus fréquent est ${c === 'quartz' ? 'à quartz' : `le calibre ${c}`} (${n} références ${b} sur ${all} avec fiche).`, common: (_b, mm, n) => `La taille la plus courante est ${mm} mm, avec ${n} références.`,
    rest: (n) => `Et ${n} autres modèles`, others: (b) => `Plus de références ${b}`,
    rank: (b, n, less, more) => `Parmi les ${n} références ${b} dont nous avons la fiche, ${less ? `${less} ${less > 1 ? 'sont plus petites' : 'est plus petite'}` : 'aucune n’est plus petite'} et ${more ? `${more} ${more > 1 ? 'sont plus grandes' : 'est plus grande'}` : 'aucune n’est plus grande'}.` },
  en: { read: 'Read in the Journal', call: ['What are you wearing?', 'Show your watch and find people who own the same one. It’s free and takes a minute.'], cal: (b, c, n, all) => `The most common movement is ${c === 'quartz' ? 'quartz' : `calibre ${c}`} (${n} of the ${all} ${b} references with a page).`, common: (_b, mm, n) => `The most common size is ${mm} mm, with ${n} references.`,
    rest: (n) => `And ${n} more models`, others: (b) => `More ${b} references`,
    rank: (b, n, less, more) => `Of the ${n} ${b} references we have a page for, ${less || 'none'} ${less > 1 ? 'are' : 'is'} smaller and ${more || 'none'} ${more > 1 ? 'are' : 'is'} larger.` },
  de: { read: 'Zum Lesen im Journal', call: ['Und was trägst du?', 'Zeig deine Uhr und finde Leute, die dieselbe haben. Kostenlos und in einer Minute.'], cal: (b, c, n, all) => `Am häufigsten ist ${c === 'quartz' ? 'ein Quarzwerk' : `das Kaliber ${c}`} (${n} von ${all} Referenzen von ${b} mit Datenblatt).`, common: (_b, mm, n) => `Die häufigste Größe ist ${mm} mm, mit ${n} Referenzen.`,
    rest: (n) => `Und ${n} weitere Modelle`, others: (b) => `Weitere Referenzen von ${b}`,
    rank: (b, n, less, more) => `Von den ${n} Referenzen von ${b} mit Datenblatt ${less > 1 ? 'sind' : 'ist'} ${less || 'keine'} kleiner und ${more || 'keine'} größer.` },
  it: { read: 'Da leggere nel Journal', call: ['E tu, cosa porti al polso?', 'Mostra il tuo orologio e trova chi ha lo stesso. È gratis e ci vuole un minuto.'], cal: (b, c, n, all) => `Il movimento più frequente è ${c === 'quartz' ? 'al quarzo' : `il calibro ${c}`} (${n} referenze ${b} su ${all} con scheda).`, common: (_b, mm, n) => `La misura più comune è ${mm} mm, con ${n} referenze.`,
    rest: (n) => `E altri ${n} modelli`, others: (b) => `Altre referenze ${b}`,
    rank: (b, n, less, more) => `Tra le ${n} referenze ${b} di cui abbiamo la scheda, ${less ? `${less} ${less > 1 ? 'sono più piccole' : 'è più piccola'}` : 'nessuna è più piccola'} e ${more ? `${more} ${more > 1 ? 'sono più grandi' : 'è più grande'}` : 'nessuna è più grande'}.` },
};
