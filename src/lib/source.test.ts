import { expect, test } from 'vitest';
import { sourceOf } from './source';
const at = (q: string, r = '', a = '') => sourceOf(q, r, a, 'www.10-10.watch');
test('le lien de la pub donne la source, sinon l’application ou le site', () => {
  expect(at('?pub=Quel côté')).toBe('quel-cote'); expect(at('?utm_source=tiktok&utm_campaign=Camp 1')).toBe('tiktok-camp-1'); expect(at('?ttclid=abc')).toBe('tiktok');
  expect(at('', '', 'x BytedanceWebview')).toBe('tiktok'); expect(at('', 'https://www.google.ch/')).toBe('google'); expect(at('', 'https://out.reddit.com/x')).toBe('reddit');
  expect(at('', 'https://www.10-10.watch/')).toBe('direct'); expect(at('')).toBe('direct'); expect(at('', 'https://blog.example.org/a')).toBe('blog.example.org'); expect(at(`?pub=${'a'.repeat(80)}`)).toHaveLength(40);
});
