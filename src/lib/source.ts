import { db } from './db';

/* D'où vient la visite, et où l'inscription s'arrête. Des compteurs sans rien sur la personne ; la source ne vit que le temps de l'onglet. */
const clean = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9.]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
/** Le lien l'emporte (?pub=…), puis ce que la régie ajoute, puis l'application ou le site d'où l'on arrive. */
export function sourceOf(search: string, referrer: string, agent: string, here: string) {
  const q = new URLSearchParams(search), named = clean(q.get('pub') ?? '') || clean([q.get('utm_source'), q.get('utm_campaign')].filter(Boolean).join('-'));
  if (named) return named;
  if (q.has('ttclid') || /musical_ly|BytedanceWebview|TikTok/i.test(agent)) return 'tiktok';
  if (/Instagram/i.test(agent)) return 'instagram'; if (/FBAN|FBAV/.test(agent)) return 'facebook'; if (q.has('gclid')) return 'google-ads';
  let h = ''; try { h = new URL(referrer).hostname.replace(/^(www|m|l|lm|out|old)\./, ''); } catch { /* aucune page avant celle-ci */ }
  if (!h || h === here.replace(/^www\./, '')) return 'direct';
  return h.match(/(?:^|\.)(google|bing|reddit|instagram|facebook|tiktok|duckduckgo)\./)?.[1] ?? (clean(h) || 'direct');
}
const read = (k: string) => { try { return sessionStorage.getItem(k); } catch { return null; } }, keep = (k: string, v: string) => { try { sessionStorage.setItem(k, v); } catch { /* navigation privée */ } };
let from = '';
const off = () => navigator.webdriver || /bot|crawl|spider|headless|lighthouse/i.test(navigator.userAgent);
export const source = () => from || 'direct';
const done = new Set<string>();
/** Compte une étape, une seule fois par visite. */
export function step(what: string) {
  if (off() || done.has(what) || read(`pas-${what}`)) return; done.add(what); keep(`pas-${what}`, '1');
  db.rpc('step', { source: source(), what }).then(() => {}, () => {});
}
export function startSource(guest: boolean) {
  from = read('source') ?? ''; if (!from) { from = sourceOf(location.search, document.referrer, navigator.userAgent, location.hostname); keep('source', from); }
  if (guest) step('visite');
}
