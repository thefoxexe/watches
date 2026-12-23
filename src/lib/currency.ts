import { useSyncExternalStore } from 'react';
import fx from '../data/fx.json';

/** Combien vaut 1 CHF dans chaque devise. Taux embarqués, remplacés par ceux du jour si le réseau répond. */
let rates: Record<string, number> = fx.rates;
export const CURRENCIES = Object.keys(fx.rates);
const KEY = 'lacote.devise';
let cur = (() => { try { const c = localStorage.getItem(KEY); return c && CURRENCIES.includes(c) ? c : 'CHF'; } catch { return 'CHF'; } })();
let version = 0;
const subs = new Set<() => void>();
const emit = () => { version++; subs.forEach((f) => f()); };

export const currency = () => cur;
export const rate = () => rates[cur];
export function setCurrency(c: string) {
  if (!CURRENCIES.includes(c)) return;
  cur = c;
  try { localStorage.setItem(KEY, c); } catch { /* choix non mémorisé */ }
  emit();
}
export function useCurrency() {
  useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => version);
  return cur;
}
export async function refreshRates() {
  try {
    const r = await fetch('https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/chf.min.json');
    const day = (await r.json()).chf as Record<string, unknown>;
    const next = Object.fromEntries(CURRENCIES.map((c) => [c, Number(day[c.toLowerCase()])]));
    // On n'accepte que des taux complets et proches des taux embarqués.
    if (CURRENCIES.every((c) => next[c] > fx.rates[c as 'CHF'] / 3 && next[c] < fx.rates[c as 'CHF'] * 3)) { rates = next; emit(); }
  } catch { /* hors ligne : taux embarqués */ }
}
