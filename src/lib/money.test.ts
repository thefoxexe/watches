import { expect, test } from 'vitest';
import { convert, fee, home, iban, localCur } from './money';
test('le pays et la monnaie viennent de l’appareil', () => {
  expect(home(['fr-CH', 'fr'])).toEqual({ land: 'CH', cur: 'CHF' }); expect(home(['fr'])).toEqual({ land: 'FR', cur: 'EUR' }); expect(home(['de'])).toEqual({ land: 'DE', cur: 'EUR' });
  expect(home(['en-US'])).toEqual({ land: 'US', cur: 'USD' }); expect(home(['en-GB'])).toEqual({ land: 'GB', cur: 'GBP' }); expect(home(['zh-Hans-SG'])).toEqual({ land: 'SG', cur: 'EUR' }); expect(home([])).toEqual({ land: 'FR', cur: 'EUR' });
});
test('l’IBAN est contrôlé', () => {
  expect(iban('fr14 2004 1010 0505 0001 3m02 606')).toBe('FR1420041010050500013M02606'); expect(iban('CH93 0076 2011 6238 5295 7')).toBe('CH9300762011623852957'); expect(iban('DE89370400440532013000')).toBeTruthy(); expect(iban('DE89370400440532013001')).toBe(''); expect(iban('bonjour')).toBe('');
});
test('les prix s’affichent dans la monnaie de l’endroit', () => {
  expect(localCur('Europe/Zurich')).toBe('CHF'); expect(localCur('Europe/Paris')).toBe('EUR'); expect(localCur('Europe/London')).toBe('GBP'); expect(localCur('America/New_York', ['en-US'])).toBe('USD'); expect(localCur('Asia/Tokyo')).toBe('JPY');
  expect(convert(230000, 'CHF', 'CHF')).toBe(230000); expect(convert(230000, 'CHF', 'EUR')).toBe(249000); expect(convert(8000, 'EUR', 'CHF')).toBe(7400);
});
test('les frais baissent par tranches, sans saut', () => {
  for (const [price, due] of [[1, .05], [400, 20], [2000, 100], [2001, 100.03], [10000, 340], [20000, 490], [50000, 940]]) expect(fee(price * 100)).toBe(Math.round(due * 100));
});
