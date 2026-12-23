import { describe, expect, it } from 'vitest';
import { WATCHES, dateToT } from '../data/watches';
import { currentValue, ownedPoints, portfolioSeries, valueAt, type Owned } from './value';

const base: Owned = { id: '1', watchId: null, brand: 'X', model: 'Y', ref: '', purchaseDate: '2020-01-01', purchasePrice: 1000, valuations: [], note: '' };

describe('catalogue', () => {
  it('a des identifiants uniques et des lignes complètes', () => {
    expect(new Set(WATCHES.map((w) => w.id)).size).toBe(WATCHES.length);
    for (const w of WATCHES) {
      expect(w.id, w.id).toMatch(/^[a-z0-9-]+$/);
      expect(w.points.length, w.id).toBeGreaterThan(0);
      expect(w.art.split(',').length, w.id).toBe(6);
      for (const p of w.points) { expect(p.v, w.id).toBeGreaterThan(0); expect(p.t, `${w.id} ${p.t}`).toBeGreaterThanOrEqual(w.from); }
      if (w.launch !== null) expect(w.launch, w.id).toBeGreaterThan(0);
      if (w.to) expect(w.to).toBeGreaterThanOrEqual(w.from);
    }
  });
});

describe('valorisation', () => {
  it('interpole et borne', () => {
    const p = [{ t: 2020, v: 100 }, { t: 2022, v: 200 }];
    expect(valueAt(p, 2021)).toBe(150);
    expect(valueAt(p, 2010)).toBe(100);
    expect(valueAt(p, 2030)).toBe(200);
    expect(valueAt([], 2020)).toBeNull();
  });
  it('vaut le prix payé sans autre information', () => expect(currentValue(base)).toBe(1000));
  it("fait primer l'estimation du propriétaire", () => {
    const o = { ...base, watchId: 'rolex-126610ln', purchaseDate: '2021-01-01', valuations: [{ date: '2024-01-01', value: 99000 }] };
    expect(currentValue(o)).toBe(99000);
    expect(ownedPoints(o).every((p) => p.t <= 2024)).toBe(true);
  });
  it("part du prix d'achat quand il précède le premier relevé", () => {
    const o = { ...base, watchId: 'rolex-16610', purchaseDate: '1995-01-01', purchasePrice: 3800 };
    expect(valueAt(ownedPoints(o), 1995)).toBe(3800);
  });
  it('ne compte une montre qu’à partir de son achat', () => {
    const s = portfolioSeries([base, { ...base, id: '2', purchaseDate: '2022-01-01', purchasePrice: 500 }], 2023);
    expect(s[0].v).toBe(1000);
    expect(s.find((p) => p.t === dateToT('2022-01-01'))!.v).toBe(1500);
    expect(s.filter((p) => p.t < 2022).every((p) => p.v === 1000)).toBe(true);
    expect(s.at(-1)).toEqual({ t: 2023, v: 1500, paid: 1500 });
  });
});
