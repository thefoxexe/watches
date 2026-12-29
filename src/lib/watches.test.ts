import { describe, expect, it } from 'vitest';
import depart from '../../supabase/migrations/0002_depart.sql?raw';
import marques from '../../supabase/migrations/0007_marques.sql?raw';
import niche from '../../supabase/migrations/0014_marques_de_niche.sql?raw';
import lignes from '../data/lignes.txt?raw';
import autres from '../data/autres.txt?raw';
import montres from '../data/montres.txt?raw';
import { find, made, parse, search, range } from './watches';
const all = parse(montres, lignes, autres), first = (q: string) => { const m = search(all, q)[0]; return m && `${m.brand} ${m.ref}`; };
describe('catalogue', () => {
  it('ne contient ni ligne cassée ni marque inconnue', () => {
    const sql = depart + marques + niche;
    for (const m of all) { expect(m.name, m.ref).toBeTruthy(); expect(m.mm).toMatch(/^(\d\d(\.\d)?)?$/); expect(m.years).toMatch(/^(\d{4}(-(\d{4})?)?)?$/); expect(sql, m.brand).toContain(`'${m.brand}'`); }
  });
  it('trouve par référence, surnom, ou marque et modèle', () => {
    expect(first('5711')).toBe('patek-philippe 5711/1A'); expect(first('hulk')).toBe('rolex 116610LV'); expect(first('126610 ln')).toBe('rolex 126610LN'); expect(first('moonwatch')).toMatch(/^omega 310/); expect(first('casioak')).toMatch(/^casio G/); expect(first('Rolex batman')).toMatch(/BLNR$/); expect(first('skx007')).toBe('seiko SKX007'); expect(search(all, 'zzzz')).toEqual([]);
  });
  it('connaît les petites marques autant que les grandes', () => {
    expect(new Set(all.map((m) => m.brand)).size).toBeGreaterThan(460); expect(first('tsuyosa')).toMatch(/^citizen/); expect(search(all, 'citizen promaster')[0].name).toBe('Promaster Diver'); expect(first('f91w')).toBe('casio F-91W'); expect(first('ga-400')).toBe('casio GA-400'); expect(search(all, 'venezianico nereide')[0].name).toBe('Nereide'); expect(search(all, 'himalaya')[0].brand).toBe('lip'); expect(search(all, 'favre leuba bivouac')[0].name).toBe('Bivouac'); expect(search(all, 'joker')[0].brand).toBe('konstantin-chaykin'); expect(search(all, 'amphibia')[0].brand).toBe('vostok');
  });
  it('reconnaît une référence avec suffixe, sans en confondre deux', () => { expect(find(all, 'rolex', '126334-0001')?.ref).toBe('126334'); expect(find(all, 'rolex', '116610LV')?.nick).toContain('Hulk'); expect(find(all, 'rolex', '10160')).toBeUndefined(); expect(find(all, 'rolex', '16610LN')?.ref).toBe('16610'); });
  it('ajoute des milliers de références sans en répéter une', () => {
    const more = parse('', '', autres); expect(more.length).toBeGreaterThan(9000); const seen = new Set<string>(); for (const m of all.filter((x) => x.key && x.brand !== 'casio')) { const id = `${m.brand} ${m.key}`; expect(seen.has(id), id).toBe(false); seen.add(id); }
    for (const m of more) { expect(m.ref, `${m.brand} ${m.name}`).toMatch(/^[A-Z0-9][A-Z0-9 ./-]{1,29}$/); expect(m.ref).toMatch(/\d/); }
    expect(first('W51008Q3')).toBe('cartier W51008Q3'); expect(first('SNK063')).toBe('seiko SNK063J5'); expect(first('L37814766')).toBe('longines L3.781.4.76.6');
  });
  it('dit la période', () => { expect(made('2010-2020')).toBe('2010 à 2020'); expect(made('2020-')).toBe('depuis 2020'); expect(made('')).toBe(''); });
});
it('les modèles d’une marque rangent leurs références', () => {
  const all = parse(montres, lignes, autres);
  const of = (b: string, n: string) => range(all, b).find((l) => l.name === n)!;
  expect(of('rolex', 'Submariner Date').refs.map((m) => m.ref)).toContain('126610LV'); expect(of('rolex', 'Submariner').refs.every((m) => m.name === 'Submariner')).toBe(true);
  expect(of('casio', 'G-Shock').refs.length).toBeGreaterThan(5); expect(of('casio', 'F-91W').refs.length).toBeGreaterThan(0);
  for (const b of new Set(all.map((m) => m.brand))) { const l = range(all, b); expect(l.reduce((n, x) => n + x.refs.length, 0)).toBe(all.filter((m) => m.brand === b && m.key).length); expect(new Set(l.map((x) => x.name)).size).toBe(l.length); }
});
it('la recherche pardonne les espaces et les fautes', () => {
  const all = parse(montres, lignes, autres), top = (q: string) => search(all, q).map((m) => `${m.brand} ${m.name}`);
  for (const [q, x] of [['date just', 'rolex Datejust'], ['datejust 126334', 'rolex Datejust'], ['126334', 'rolex Datejust'], ['rolex date', 'rolex'], ['submarinner', 'Submariner'], ['nautlus', 'patek-philippe Nautilus'], ['speed master', 'omega Speedmaster'], ['royaloak', 'audemars-piguet Royal Oak'], ['blackbay', 'tudor Black Bay']]) expect(top(q)[0], q).toContain(x);
});
