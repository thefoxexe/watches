import { parse, type Model } from './watches';

let once: Promise<Model[]> | undefined;
export const catalog = () => (once ??= Promise.all([import('../data/montres.txt?raw'), import('../data/lignes.txt?raw'), import('../data/autres.txt?raw')]).then(([a, b, c]) => parse(a.default, b.default, c.default), (e) => { once = undefined; throw e; }));
