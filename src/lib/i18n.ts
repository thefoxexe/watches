/** Langues du site. Il est écrit en français : chaque phrase française sert de clé dans src/lang. */
export const LANGS = { fr: 'Français', en: 'English', de: 'Deutsch', it: 'Italiano' } as const;
export type Lang = keyof typeof LANGS;
const TAG: Record<Lang, string> = { fr: 'fr-FR', en: 'en-GB', de: 'de-DE', it: 'it-IT' };
const LOAD: Record<Exclude<Lang, 'fr'>, () => Promise<{ default: Record<string, string> }>> = { en: () => import('../lang/en.json'), de: () => import('../lang/de.json'), it: () => import('../lang/it.json') };
let now: Lang = 'fr', dict: Record<string, string> = {};
export const isLang = (x: unknown): x is Lang => typeof x === 'string' && Object.hasOwn(LANGS, x);
export const lang = () => now;
/** Pour les dates et les nombres. */
/** Dates et nombres : comme dans le pays réglé sur l'appareil, s'il parle la langue affichée. */
export const locale = () => (typeof navigator === 'undefined' ? undefined : navigator.languages?.find((l) => l.startsWith(`${now}-`))) ?? TAG[now];

/** La phrase dans la langue de la personne ; {0}, {1}… sont remplacés par les valeurs. */
export const tr = (key: string, ...args: (string | number)[]) => { const s = dict[key] ?? key; return args.length ? s.replace(/\{(\d)\}/g, (_, i) => String(args[+i] ?? '')) : s; };
/** Repère une phrase écrite hors d'un composant : elle est traduite plus tard, à l'affichage. */
export const mark = (key: string) => key;
/** Le mot accordé au nombre. En français, zéro et un sont au singulier. */
export const word = (n: number, one: string, many = one + 's') => { const [a, b] = tr(`${one}|${many}`).split('|'); return (now === 'fr' ? n < 2 : n === 1) ? a : b; };

/** Première visite : la première langue du navigateur que l'on parle, sinon l'anglais. Un robot d'indexation lit la version française. */
export const prefer = (list: readonly string[], agent = ''): Lang => (/bot|crawl|spider|slurp|facebookexternalhit|preview/i.test(agent) ? 'fr' : list.map((l) => l.slice(0, 2).toLowerCase()).find(isLang) ?? 'en');
const kept = () => { try { const l = localStorage.getItem('langue'); return isLang(l) ? l : null; } catch { return null; } };
export async function speak(l: Lang, keep = true) {
  dict = l === 'fr' ? {} : (await LOAD[l]()).default; now = l; document.documentElement.lang = l;
  if (keep) try { localStorage.setItem('langue', l); } catch { /* navigation privée */ }
}
/** L'adresse décide d'abord (/en, /de, /it), puis le choix gardé, puis le navigateur. */
const asked = () => { const l = location.pathname.split('/')[1]; return l !== 'fr' && isLang(l) ? l : null; };
export const startLang = () => speak(asked() ?? kept() ?? prefer(navigator.languages ?? [navigator.language], navigator.userAgent), !asked()).catch(() => {});
