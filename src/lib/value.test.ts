import { describe, expect, it } from 'vitest';
import { ALL_BRANDS } from '../data/brands';
import photos from '../data/photos.json';
import { WATCHES, dateToT } from '../data/watches';
import { currentValue, ownedPoints, portfolioSeries, valueAt, type Owned } from './value';

const base: Owned = { id: '1', watchId: null, brand: 'X', model: 'Y', ref: '', purchaseDate: '2020-01-01', purchasePrice: 1000, paid: null, photo: null, valuations: [], note: '' };

describe('catalogue', () => {
  it('donne au moins une montre à chaque maison, et chaque photo à une montre existante', () => {
    const brands = new Set(WATCHES.map((w) => w.brand)), ids = new Set(WATCHES.map((w) => w.id));
    expect(ALL_BRANDS.filter((b) => !brands.has(b))).toEqual([]);
    expect([...brands].filter((b) => !ALL_BRANDS.includes(b))).toEqual([]);
    expect(Object.keys(photos.watch).filter((i) => !ids.has(i))).toEqual([]);
  });
  it('a des identifiants uniques et des lignes complètes', () => {
    expect(new Set(WATCHES.map((w) => w.id)).size).toBe(WATCHES.length);
    for (const w of WATCHES) {
      expect(w.id, w.id).toMatch(/^[a-z0-9-]+$/);
      expect(w.art.split(',').length, w.id).toBe(6);
      for (const p of w.points) { expect(p.v, w.id).toBeGreaterThan(0); expect(p.t, `${w.id} ${p.t}`).toBeGreaterThanOrEqual(w.from ?? 0); }
      if (w.launch !== null) expect(w.launch, w.id).toBeGreaterThan(0);
      if (w.to) expect(w.to).toBeGreaterThanOrEqual(w.from!);
    }
  });
});

describe('relevés', () => {
  const get = (ref: string) => WATCHES.find((w) => w.brand === 'Rolex' && w.ref === ref)!;
  it('terminent la courbe, triés, après les estimations', () => {
    for (const w of WATCHES) {
      expect(w.points.every((p, i) => !i || p.t > w.points[i - 1].t), w.id).toBe(true);
      const i = w.points.findIndex((p) => p.source);
      if (i >= 0) expect(w.points.slice(i).every((p) => p.source), w.id).toBe(true);
    }
    expect(get('126610LN').points.some((p) => !p.source)).toBe(true);
  });
  it('écartent les estimations qu’ils contredisent', () => expect(get('126508').points.every((p) => p.source)).toBe(true));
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
