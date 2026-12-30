import { describe, expect, it } from 'vitest';
import { HANDLE, ago, columns, heat, slugify, tree, inApp, near } from './util';

const T = Date.parse('2026-12-23T12:00:00Z');
describe('outils', () => {
  it('transforme un nom en pseudo valable', () => { expect(slugify('  Léo & Zoé ')).toBe('leo-zoe'); expect(HANDLE.test('leo-zoe')).toBe(true); expect(HANDLE.test('-leo')).toBe(false); expect(HANDLE.test('Lé')).toBe(false); });
  it('dit le temps écoulé', () => { expect(ago('2026-12-23T11:59:30Z', T)).toBe('à l’instant'); expect(ago('2026-12-23T09:00:00Z', T)).toBe('il y a 3 h'); expect(ago('2026-12-20T12:00:00Z', T)).toBe('il y a 3 j'); });
  it('range les réponses en arbre, même si la parente a disparu', () => { const t = tree([{ id: 'b', parent: 'a' }, { id: 'a', parent: null }, { id: 'c', parent: 'x' }]); expect(t.map((n) => n.id)).toEqual(['a', 'c']); expect(t[0].kids[0].id).toBe('b'); });
  it('fait passer un sujet voté devant un sujet plus récent, mais pas pour toujours', () => { const t = (votes: number, h: number) => heat({ votes, replies: 0, created_at: new Date(T - h * 36e5).toISOString() }); expect(t(20, 5)).toBeGreaterThan(t(0, 0)); expect(t(20, 72)).toBeLessThan(t(0, 0)); expect(t(-5, 1)).toBeLessThan(t(0, 1)); });
  it('équilibre les colonnes sans bouger les photos déjà posées', () => {
    const p = Array.from({ length: 9 }, (_, i) => ({ w: 100, h: 80 + i * 10 })), a = columns(p.slice(0, 6), 3), b = columns(p, 3);
    expect(b.flat()).toHaveLength(9); a.forEach((col, i) => expect(b[i].slice(0, col.length)).toEqual(col));
  });
});
it('cache Google dans les navigateurs des applis, qui le refusent', () => {
  const ios = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)';
  expect(inApp(`${ios} Version/18.0 Mobile/15E148 Safari/604.1`)).toBe(false); expect(inApp(`${ios} Mobile/15E148`)).toBe(true); expect(inApp(`${ios} Mobile/15E148`, true)).toBe(false);
  expect(inApp('Mozilla/5.0 (Linux; Android 15; Pixel 9 Build/A; wv) AppleWebKit/537.36 Chrome/131 Mobile Safari/537.36 BytedanceWebview')).toBe(true); expect(inApp('Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 Chrome/131 Mobile Safari/537.36')).toBe(false);
});
it('une faute de frappe est pardonnée, un autre mot ne l’est pas', () => {
  for (const [a, b] of [['rolx', 'Rolex'], ['omgea', 'Omega'], ['tisot', 'Tissot'], ['cartir', 'Cartier'], ['breitlng', 'Breitling'], ['Zénit', 'Zenith']]) expect(near(a, b)).toBe(true);
  for (const [a, b] of [['skx', 'Seiko'], ['timex', 'Tissot'], ['oris', 'Orient'], ['iwc', 'IWA'], ['montre', 'Montblanc']]) expect(near(a, b)).toBe(false);
});
