import { useEffect, useState } from 'react';

/** Navigation par ancre simple : #montres, #montre-<id>, #coffre, #connexion, #methode. */
export function useRoute() {
  const get = () => decodeURIComponent(location.hash.slice(1));
  const [route, setRoute] = useState(get);
  useEffect(() => {
    const on = () => setRoute(get());
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  }, []);
  return route;
}
export const go = (r: string) => { location.hash = r; };

/** Où revenir après l'ouverture du coffre. */
let next = 'coffre';
export const askLogin = (back: string) => { next = back; go('connexion'); };
export const takeNext = () => { const n = next; next = 'coffre'; return n; };

/** Filtre de maison transmis de l'accueil au catalogue. */
let brand = '';
export const goBrand = (b: string) => { brand = b; go('montres'); };
export const takeBrand = () => { const b = brand; brand = ''; return b; };
