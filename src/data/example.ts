import type { Owned } from '../lib/value';
import { findWatch } from './watches';

const mk = (watchId: string, purchaseDate: string, purchasePrice: number): Omit<Owned, 'id'> => {
  const w = findWatch(watchId)!;
  return { watchId, brand: w.brand, model: w.model, ref: w.ref, purchaseDate, purchasePrice, paid: null, photo: null, valuations: [], note: 'Exemple' };
};
/** Collection fictive, pour montrer le coffre rempli. */
export const example = () => [
  mk('omega-311-30-42-30-01-005', '2015-06-12', 3600),
  mk('rolex-116610ln', '2016-11-04', 7900),
  mk('cartier-wgta0011', '2019-03-22', 8600),
  mk('audemars-piguet-15400st', '2018-09-15', 20500),
  mk('rolex-126710blnr', '2021-05-20', 16800),
];
