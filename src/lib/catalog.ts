import { parse, type Model } from './watches';

let once: Promise<Model[]> | undefined;
/** Une adresse qui ne change jamais : une appli restée ouverte pendant une mise à jour du site garde son catalogue. */
const load = async (left = 3): Promise<string> => {
  try { const r = await fetch('/catalogue.txt'), t = await r.text(); if (!r.ok || !t.includes('\f')) throw new Error(`catalogue ${r.status}`); return t; }
  catch (e) { if (left < 2) throw e; await new Promise((ok) => setTimeout(ok, 700)); return load(left - 1); }
};
export const catalog = () => (once ??= load().then((t) => { const [refs, lines, more] = t.split('\f'); return parse(refs, lines, more); }).catch((e) => { once = undefined; throw e; }));
