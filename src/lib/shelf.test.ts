import { expect, test } from 'vitest';
import { arrange } from './shelf';
const w = (brand: string, model: string, year: number | null = null, rank = 0) => ({ brand, model, year, rank }), L = [w('fossil', 'Timeless Chronograph', 2015, 3), w('citizen', 'Tsuki-yomi A-T', null, 1), w('rolex', 'Datejust 41', 2020, 2), w('rolex', 'Cosmograph Daytona', 1999, 4), w('omega', 'Speedmaster')];
const names = (how?: Parameters<typeof arrange>[1]) => arrange(L, how, (b) => b).map((x) => x.model.split(' ')[0]);
test('une collection se range par prestige, sauf choix contraire', () => {
  expect(names()).toEqual(['Cosmograph', 'Datejust', 'Speedmaster', 'Tsuki-yomi', 'Timeless']);
  expect(names('year')[0]).toBe('Datejust');
  expect(names('brand')[0]).toBe('Tsuki-yomi');
  expect(names('mine')).toEqual(['Speedmaster', 'Tsuki-yomi', 'Datejust', 'Timeless', 'Cosmograph']);
  expect(names('recent')[0]).toBe('Timeless');
});
