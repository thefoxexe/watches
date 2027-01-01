import { expect, test } from 'vitest';
import { bits, dealing } from './wary';
const urls = (s: string) => bits(s).filter((b) => b.url).map((b) => [b.t, new URL(b.url!).hostname, !!b.own]);
test('les liens, et rien que les liens', () => {
  expect(urls('ici montres-promo.shop/omega, ok ?')).toEqual([['montres-promo.shop/omega', 'montres-promo.shop', false]]);
  expect(urls('voir https://www.10-10.watch/m/nino.')).toEqual([['https://www.10-10.watch/m/nino', 'www.10-10.watch', true]]);
  expect(urls('https://10-10.watch@evil.com/x')).toEqual([['https://10-10.watch@evil.com/x', 'evil.com', false]]);
  expect(urls('10-10.watch.evil.com')).toEqual([['10-10.watch.evil.com', '10-10.watch.evil.com', false]]);
  expect(urls('Calibre 11.20 et 2.5 mm, top.Merci a@b.com')).toEqual([]);
  expect(urls('(http://a.fr)')).toEqual([['http://a.fr', 'a.fr', false]]);
  expect(bits('a www.b.ch c').map((b) => b.t).join('')).toBe('a www.b.ch c');
});
test('une vente hors de la plateforme', () => {
  for (const s of ['1966. Je la vends si tu veux, 900 €, tu me fais un virement ?', 'Tu la vends ?', 'mon IBAN ?', 'CH93 0076 2011 6238 5295 7', 'paypal ok', 'je te la vends 1200 balles', 'I can sell it for $900', 'Ich verkaufe sie', 'la vendo a 500 euro', 'écris-moi au +41 79 123 45 67', 'on passe sur WhatsApp ?', 'ton prix ?']) expect(dealing(s), s).toBe(true);
  for (const s of ['Magnifique !', 'Je l’ai payée 900 € en 2010', 'Elle fait combien de diamètre ?', 'Réf. 116500LN, 40 mm, 1966', 'Lunette 24h, calibre 3135', 'J’ai adoré le vendeur de la boutique', '2 ans de garantie', 'Je viens de l’acheter !']) expect(dealing(s), s).toBe(false);
});
