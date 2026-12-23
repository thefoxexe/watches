import { describe, expect, it } from 'vitest';
import { HANDLE, ago, columns, left, phase, slugify } from './util';

const T = Date.parse('2026-12-23T12:00:00Z');
describe('outils', () => {
  it('transforme un nom en pseudo valable', () => { expect(slugify('  Léo & Zoé ')).toBe('leo-zoe'); expect(HANDLE.test('leo-zoe')).toBe(true); expect(HANDLE.test('-leo')).toBe(false); expect(HANDLE.test('Lé')).toBe(false); });
  it('dit le temps écoulé', () => { expect(ago('2026-12-23T11:59:30Z', T)).toBe('à l’instant'); expect(ago('2026-12-23T09:00:00Z', T)).toBe('il y a 3 h'); expect(ago('2026-12-20T12:00:00Z', T)).toBe('il y a 3 j'); });
  it('connaît la phase et le temps restant d’un concours', () => {
    const c = { starts_at: '2026-12-20T00:00:00Z', ends_at: '2026-12-25T15:00:00Z' };
    expect(phase(c, T)).toBe('ouvert'); expect(phase(c, T - 1e9)).toBe('avant'); expect(phase(c, T + 1e9)).toBe('fini'); expect(left(c.ends_at, T)).toBe('2 jours et 3 h');
  });
  it('équilibre les colonnes sans bouger les photos déjà posées', () => {
    const p = Array.from({ length: 9 }, (_, i) => ({ w: 100, h: 80 + i * 10 })), a = columns(p.slice(0, 6), 3), b = columns(p, 3);
    expect(b.flat()).toHaveLength(9); a.forEach((col, i) => expect(b[i].slice(0, col.length)).toEqual(col));
  });
});
