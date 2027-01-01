import { locale } from './i18n';

/** Les monnaies acceptées, avec leur valeur approximative en euros : elle ne sert qu'à trier et à filtrer (comme private.market_rate). */
export const RATE: Record<string, number> = { EUR: 1, CHF: 1.07, GBP: 1.15, USD: .86 };
export const LANDS = ['AT', 'AU', 'BE', 'CA', 'CH', 'CZ', 'DE', 'DK', 'ES', 'FI', 'FR', 'GB', 'GR', 'HK', 'HU', 'IE', 'IT', 'JP', 'LI', 'LU', 'MC', 'NL', 'NO', 'NZ', 'PL', 'PT', 'RO', 'SE', 'SG', 'US'];
/** Là où Stripe peut virer l'argent d'un vendeur (comme PAYS dans la fonction « stripe »). */
export const PAID_IN = LANDS.filter((c) => !['HK', 'JP', 'MC', 'NZ'].includes(c));
/** Les pays où un compte en banque ordinaire est en euros. */
export const inEuro = (c: string) => ['AT', 'BE', 'DE', 'ES', 'FI', 'FR', 'GR', 'IE', 'IT', 'LU', 'MC', 'NL', 'PT'].includes(c);
/** Un montant en centimes, sans décimales quand il tombe juste. */
export const money = (c: number, cur: string) => (c / 100).toLocaleString(locale(), { style: 'currency', currency: cur, currencyDisplay: 'narrowSymbol', minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2 });
export const land = (c: string) => new Intl.DisplayNames([locale()], { type: 'region' }).of(c) ?? c;
/** Les pays, dans l'ordre alphabétique de la langue affichée. */
export const lands = (of = LANDS) => of.map((c) => [c, land(c)] as const).sort((a, b) => a[1].localeCompare(b[1], locale()));
/** Le pays et la monnaie probables, d'après les réglages de l'appareil. */
export function home(tags: readonly string[] = navigator.languages) {
  const c = tags.map((t) => t.split('-').at(-1)!).find((r) => LANDS.includes(r)) ?? ({ de: 'DE', it: 'IT', es: 'ES', en: 'US' } as Record<string, string>)[tags[0]?.slice(0, 2)] ?? 'FR';
  return { land: c, cur: c === 'CH' || c === 'LI' ? 'CHF' : c === 'GB' ? 'GBP' : c === 'US' ? 'USD' : 'EUR' };
}
/** Ce que vaut un euro dans chaque monnaie : une base du 30 décembre 2026, remplacée par les taux du jour dès qu'ils arrivent. */
let FX: Record<string, number> = { EUR: 1, CHF: .9242, GBP: .8342, USD: 1.0662, AUD: 1.6385, CAD: 1.5336, CZK: 24.544, DKK: 7.4758, HKD: 8.3566, HUF: 365.35, JPY: 173.57, NOK: 10.6435, NZD: 1.9868, PLN: 4.435, RON: 5.3496, SEK: 11.238, SGD: 1.3864 };
export const CURS = Object.keys(FX);
const OF: Record<string, string> = { CH: 'CHF', LI: 'CHF', GB: 'GBP', US: 'USD', AU: 'AUD', CA: 'CAD', CZ: 'CZK', DK: 'DKK', HK: 'HKD', HU: 'HUF', JP: 'JPY', NO: 'NOK', NZ: 'NZD', PL: 'PLN', RO: 'RON', SE: 'SEK', SG: 'SGD' };
const ZONE: Record<string, string> = { 'Europe/Zurich': 'CH', 'Europe/Vaduz': 'CH', 'Europe/London': 'GB', 'Europe/Prague': 'CZ', 'Europe/Copenhagen': 'DK', 'Europe/Budapest': 'HU', 'Europe/Oslo': 'NO', 'Europe/Warsaw': 'PL', 'Europe/Bucharest': 'RO', 'Europe/Stockholm': 'SE', 'Asia/Tokyo': 'JP', 'Asia/Singapore': 'SG', 'Asia/Hong_Kong': 'HK', 'Pacific/Auckland': 'NZ', 'America/Toronto': 'CA', 'America/Vancouver': 'CA', 'America/Edmonton': 'CA', 'America/Winnipeg': 'CA', 'America/Halifax': 'CA' };
/** La monnaie de l'endroit où l'on est : l'heure de l'appareil le dit mieux que sa langue. */
export function localCur(zone = Intl.DateTimeFormat().resolvedOptions().timeZone, tags?: readonly string[]) {
  if (ZONE[zone]) return OF[ZONE[zone]]; if (zone?.startsWith('Australia/')) return 'AUD'; if (zone?.startsWith('Europe/')) return 'EUR'; return OF[home(tags).land] ?? 'EUR';
}
/** Un prix converti, arrondi comme on le dirait. */
export const convert = (c: number, from: string, to: string) => { if (from === to) return c; const v = (c / 100 / FX[from]) * FX[to], s = v >= 1e4 ? 50 : v >= 1e3 ? 10 : v >= 100 ? 5 : 1; return Math.round(v / s) * s * 100; };
/** Le prix dans la monnaie de la personne, avec « env. » s'il est converti. */
export const local = (c: number, from: string, to: string) => `${from === to ? '' : '≈ '}${money(convert(c, from, to), to)}`;
const subs = new Set<() => void>(); let rev = 0, picked = '', asked = false;
/** La monnaie d'affichage : devinée, puis choisie. */
export const curStore = {
  sub: (f: () => void) => { subs.add(f); if (!asked) { asked = true; fetch('/api/taux').then((r) => (r.ok ? r.json() : null)).then((x) => { if (x?.CHF > 0) { FX = { ...FX, ...x }; rev++; subs.forEach((g) => g()); } }).catch(() => {}); } return () => { subs.delete(f); }; },
  get: () => { if (!picked) { let v = ''; try { v = localStorage.getItem('monnaie') ?? ''; } catch { /* navigation privée */ } picked = CURS.includes(v) ? v : localCur(); } return `${picked} ${rev}`; },
  set: (c: string) => { picked = c; try { localStorage.setItem('monnaie', c); } catch { /* navigation privée */ } subs.forEach((g) => g()); },
};
/** Un IBAN bien formé : la clé de contrôle évite les fautes de frappe. */
export function iban(raw: string) {
  const v = raw.replace(/\s/g, '').toUpperCase(); if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(v)) return '';
  let m = 0; for (const c of v.slice(4) + v.slice(0, 4)) m = Number(`${m}${parseInt(c, 36)}`) % 97;
  return m === 1 ? v : '';
}
/** Les frais de service, en centimes : 5 % jusqu'à 2'000, 3 % de 2'000 à 10'000, 1,5 % au-dessus (même calcul que private.market_cut). */
export const fee = (c: number) => Math.round((Math.min(c, 2e5) * 500 + Math.max(Math.min(c, 1e6) - 2e5, 0) * 300 + Math.max(c - 1e6, 0) * 150) / 1e4);
