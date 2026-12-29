import { expect, it, vi } from 'vitest';
vi.mock('../lib/db', () => ({ db: {}, get: () => {}, explain: () => '' }));
it('cache Google dans les navigateurs des applis, qui le refusent', async () => {
  const { inApp } = await import('./Account'), ios = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)';
  expect(inApp(`${ios} Version/18.0 Mobile/15E148 Safari/604.1`)).toBe(false); expect(inApp(`${ios} Mobile/15E148`)).toBe(true); expect(inApp(`${ios} Mobile/15E148`, true)).toBe(false);
  expect(inApp('Mozilla/5.0 (Linux; Android 15; Pixel 9 Build/A; wv) AppleWebKit/537.36 Chrome/131 Mobile Safari/537.36 BytedanceWebview')).toBe(true); expect(inApp('Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 Chrome/131 Mobile Safari/537.36')).toBe(false);
});
