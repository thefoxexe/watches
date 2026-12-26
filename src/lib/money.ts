import { locale } from './i18n';

/** Les monnaies acceptées, avec leur valeur approximative en euros : elle ne sert qu'à trier et à filtrer (comme private.market_rate). */
export const RATE: Record<string, number> = { EUR: 1, CHF: 1.07, GBP: 1.15, USD: .86 };
export const LANDS = ['AT', 'AU', 'BE', 'CA', 'CH', 'CZ', 'DE', 'DK', 'ES', 'FI', 'FR', 'GB', 'GR', 'HK', 'HU', 'IE', 'IT', 'JP', 'LI', 'LU', 'MC', 'NL', 'NO', 'NZ', 'PL', 'PT', 'RO', 'SE', 'SG', 'US'];
/** Un montant en centimes, sans décimales quand il tombe juste. */
export const money = (c: number, cur: string) => (c / 100).toLocaleString(locale(), { style: 'currency', currency: cur, currencyDisplay: 'narrowSymbol', minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2 });
export const land = (c: string) => new Intl.DisplayNames([locale()], { type: 'region' }).of(c) ?? c;
/** Les pays, dans l'ordre alphabétique de la langue affichée. */
export const lands = () => LANDS.map((c) => [c, land(c)] as const).sort((a, b) => a[1].localeCompare(b[1], locale()));
/** Le pays et la monnaie probables, d'après les réglages de l'appareil. */
export function home(tags: readonly string[] = navigator.languages) {
  const c = tags.map((t) => t.split('-').at(-1)!).find((r) => LANDS.includes(r)) ?? ({ de: 'DE', it: 'IT', es: 'ES', en: 'US' } as Record<string, string>)[tags[0]?.slice(0, 2)] ?? 'FR';
  return { land: c, cur: c === 'CH' || c === 'LI' ? 'CHF' : c === 'GB' ? 'GBP' : c === 'US' ? 'USD' : 'EUR' };
}
/** Un IBAN bien formé : la clé de contrôle évite les fautes de frappe. */
export function iban(raw: string) {
  const v = raw.replace(/\s/g, '').toUpperCase(); if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(v)) return '';
  let m = 0; for (const c of v.slice(4) + v.slice(0, 4)) m = Number(`${m}${parseInt(c, 36)}`) % 97;
  return m === 1 ? v : '';
}
