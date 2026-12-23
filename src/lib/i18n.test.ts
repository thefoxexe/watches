import { readdirSync, readFileSync, statSync } from 'node:fs';
import { expect, it } from 'vitest';
import de from '../lang/de.json';
import en from '../lang/en.json';
import itl from '../lang/it.json';
import { prefer } from './i18n';

/* Une phrase ajoutée sans traduction, ou traduite sans ses emplacements, fait échouer ce test. */
const files = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(`${d}/${f}`).isDirectory() ? files(`${d}/${f}`) : /\.tsx?$/.test(f) && !f.includes('.test.') ? [`${d}/${f}`] : []));
const code = files('src').map((f) => readFileSync(f, 'utf8')).join('\n'), keys = new Set<string>(['Horlogerie en général', 'Vintage', 'Autres marques']);
for (const m of code.matchAll(/\b(?:tr|mark)\('((?:[^'\\]|\\.)+)'/g)) keys.add(m[1].replace(/\\'/g, "'").replace(/\\u00a0/g, '\u00a0'));
for (const m of code.matchAll(/\bplural\([^,()]+(?:\([^()]*\))?, '([^']+)'(?:, '([^']+)')?/g)) keys.add(`${m[1]}|${m[2] ?? `${m[1]}s`}`);
for (const m of code.matchAll(/\bone="([^"]+)"(?: many="([^"]+)")?/g)) keys.add(`${m[1]}|${m[2] ?? `${m[1]}s`}`);
it.each(Object.entries({ en, de, it: itl } as Record<string, Record<string, string>>))('tout est traduit : %s', (_, d) => {
  expect(keys.size).toBeGreaterThan(450); expect([...keys].filter((k) => !d[k])).toEqual([]);
  const holes = (s: string) => (s.match(/\{\d\}/g) ?? []).sort().join(), bad = Object.entries(d).filter(([k, v]) => holes(k) !== holes(v) || k.split('|').length !== v.split('|').length);
  expect(bad).toEqual([]);
});
it('choisit la langue du navigateur', () => {
  expect(prefer(['de-CH', 'fr'], 'Safari')).toBe('de'); expect(prefer(['ja', 'it-IT'], 'Safari')).toBe('it'); expect(prefer(['ja'], 'Safari')).toBe('en'); expect(prefer(['en-US'], 'Googlebot/2.1')).toBe('fr');
});
