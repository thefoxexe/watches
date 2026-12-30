import { expect, it } from 'vitest';
import { clock, done, lit, saved, soon, step, ten } from './ten';
const t = (d: number, h: number, m: number, s = 0) => new Date(2027, 0, d, h, m, s).getTime();
it('laisse cinq minutes à partir de 10 h 10', () => {
  expect(ten(t(5, 10, 10))).toMatchObject({ day: '2027-01-05', left: 300000, late: 0 });
  expect(ten(t(5, 10, 14, 59)).left).toBe(1000); expect(ten(t(5, 10, 15)).left).toBe(0); expect(ten(t(5, 10, 15, 59)).late).toBe(0); expect(ten(t(5, 10, 30)).late).toBe(20);
});
it('affiche le retard par paliers', () => {
  const at = (h: number, m: number) => step(ten(t(5, h, m)).late);
  expect([at(10, 15), at(10, 16), at(10, 20), at(10, 21), at(10, 25), at(10, 26), at(10, 39), at(10, 40), at(10, 54), at(10, 55), at(11, 9)]).toEqual([0, 5, 5, 10, 10, 15, 15, 30, 30, 45, 45]);
  expect([at(11, 10), at(12, 9), at(12, 10), at(18, 10)]).toEqual([60, 60, 120, 480]);
});
it('laisse un joker par semaine', () => {
  const p = { flames: 5, flame_day: '2027-01-04' }, now = t(6, 10, 12);
  expect(saved(p, now)).toBe(true); expect(lit({ ...p, joker_day: '2026-12-30' }, now)).toBe(0); expect(lit({ ...p, joker_day: '2026-12-29' }, now)).toBe(5); expect(lit(p, t(7, 10, 10))).toBe(0);
});
it('compte la journée d’un 10 h 10 au suivant', () => {
  expect(ten(t(5, 10, 9, 59))).toMatchObject({ day: '2027-01-04', before: '2027-01-03', left: 0, next: 1000 }); expect(ten(t(1, 9, 0)).day).toBe('2026-12-31');
});
it('garde les flammes jusqu’à la fin de la journée suivante', () => {
  const p = { flames: 5, flame_day: '2027-01-04' };
  expect(lit(p, t(5, 10, 9))).toBe(5); expect(lit(p, t(6, 10, 9))).toBe(5);  expect(done(p, t(5, 10, 9))).toBe(true); expect(done(p, t(5, 10, 10))).toBe(false); expect(lit({ flames: 0, flame_day: null })).toBe(0);
});
it('commence le 1er janvier 2027 à 10 h 10', () => { expect(soon(t(1, 10, 9, 59))).toBe(true); expect(soon(t(1, 10, 10))).toBe(false); });
it('écrit le compte à rebours', () => { expect(clock(300000)).toBe('5:00'); expect(clock(61000)).toBe('1:01'); expect(clock(9000)).toBe('0:09'); });
