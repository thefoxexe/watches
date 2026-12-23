import { expect, test } from 'vitest';
import { area, settle } from './crop';

test('le cadrage garde le format et reste dans la photo', () => {
  expect(area(4000, 3000, 1, { x: .5, y: .5, z: 1 })).toEqual({ x: 500, y: 0, w: 3000, h: 3000 });
  expect(area(4000, 3000, 0, { x: .5, y: .5, z: 2 })).toEqual({ x: 1000, y: 750, w: 2000, h: 1500 });
  for (const a of [{ x: -3, y: 9, z: 1 }, { x: 1, y: 0, z: 99 }, { x: .1, y: .9, z: 0 }]) for (const r of [0, .8, 1, 16 / 9]) {
    const k = area(1200, 1600, r, a); expect(k.x).toBeGreaterThanOrEqual(0); expect(k.y).toBeGreaterThanOrEqual(0); expect(k.x + k.w).toBeLessThanOrEqual(1200.001); expect(k.y + k.h).toBeLessThanOrEqual(1600.001); expect(k.w / k.h).toBeCloseTo(r || .75);
  }
  expect(settle(1000, 1000, 1, { x: 5, y: .5, z: 2 })).toEqual({ x: .75, y: .5, z: 2 });
});
