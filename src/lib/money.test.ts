import { expect, test } from 'vitest';
import { home } from './money';
test('le pays et la monnaie viennent de l’appareil', () => {
  expect(home(['fr-CH', 'fr'])).toEqual({ land: 'CH', cur: 'CHF' }); expect(home(['fr'])).toEqual({ land: 'FR', cur: 'EUR' }); expect(home(['de'])).toEqual({ land: 'DE', cur: 'EUR' });
  expect(home(['en-US'])).toEqual({ land: 'US', cur: 'USD' }); expect(home(['en-GB'])).toEqual({ land: 'GB', cur: 'GBP' }); expect(home(['zh-Hans-SG'])).toEqual({ land: 'SG', cur: 'EUR' }); expect(home([])).toEqual({ land: 'FR', cur: 'EUR' });
});
