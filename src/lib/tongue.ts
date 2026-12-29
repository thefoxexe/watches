/** Devine la langue d'un texte à ses petits mots. Vide si on ne sait pas. Sert seulement à proposer « Traduire » au bon endroit. */
const WORDS: Record<string, string> = {
  fr: 'de en à a combien faut autre après avant même fait elles ça le la les un une des du et est que qui pour pas avec sur dans je tu il elle on vous nous ce cette au aux mais ou où très plus sa son ses mon ma c’est c’était j’ai n’est d’un d’une l’ai être sont quand comme tout belle montre merci beau superbe magnifique propre jolie joli sublime préférée préféré magique j’adore beaucoup bravo félicitations trop classe',
  en: 'the a an and is are was that this of to in for with it its you i my on not have has at be what how do does but from your very nice watch thanks love it’s i’ve don’t beautiful great gorgeous stunning amazing congrats congratulations lovely awesome favorite favourite wear wearing clean',
  de: 'der die das und ist ein eine einen nicht ich du sie es mit auf für von zu den dem im was wie aber auch sehr schöne schön uhr meine habe hat sind bei oder danke wenn noch wunderschön toll klasse glückwunsch geil',
  it: 'il lo la gli e è un una che di per non con sono del della nel ma anche questo questa mio mia molto più bello bella orologio come ho hai grazie dei delle al bellissimo bellissima stupendo splendido complimenti bravissimo',
  es: 'el la los las y es un una que de por no con del para pero muy más este esta mi reloj como tengo gracias bonito hermoso qué',
  pt: 'o os as e é um uma que de não com para do da no na mas muito mais este esta meu relógio como tenho obrigado bonito',
  nl: 'de het een en is van dat niet ik je met op voor zijn mooi horloge heb maar ook wat hoe deze mijn',
};
const SETS = Object.entries(WORDS).map(([l, w]) => [l, new Set(w.split(' '))] as const);
export function guess(text: string): string {
  if (/[\p{Script=Cyrillic}\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Arabic}\p{Script=Greek}\p{Script=Hebrew}\p{Script=Thai}]{2}/u.test(text)) return '?';
  const words = text.toLowerCase().replace(/wrist ?(check|shot|roll)s?|watch ?fam/g, ' ').replace(/'/g, '’').match(/[\p{L}’]+/gu) ?? [], score = SETS.map(([l, s]) => [l, words.reduce((n, w) => n + (s.has(w) || (l === 'fr' && /^(l|d|qu|n|s|j|c)’\p{L}/u.test(w)) ? 1 : l === 'it' && /^(l|dell|un|all|nell)’\p{L}/u.test(w) ? .9 : 0), 0)] as const).sort((a, b) => b[1] - a[1]);
  const [a, b] = score; return a[1] > b[1] ? a[0] : '';
}
/** Faut-il proposer une traduction ? Dans le doute, seulement si le texte est assez long pour en avoir besoin. */
export const foreign = (text: string, mine: string) => { const l = guess(text); return l ? l !== mine : text.trim().length > 60; };
