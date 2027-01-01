import { flushSync } from 'react-dom';
import { calm, launching } from '../motion';
import { lang } from './i18n';

/** Les pages qui existent dans chaque langue : /en, /de et /it devant l'adresse. Le reste (membres, photos, réglages) n'a qu'une adresse. */
const SHARED = new Set(['', 'salons', 'modele', 'journal', 'explorer', 'marketplace', 'fondateurs', 'le-10-10', 'concours', 'charte', 'confidentialite', 'credits', 'plan-du-site', 'calibres', 'tailles', 'pays', 'glossaire', 'collection-de-montres', 'reseau-social-montres', 'wrist-check', 'acheter-vendre-montre', 'comment-ca-marche']), PREFIX = /^\/(en|de|it)(?=\/|$)/;
export const bare = (p: string) => p.replace(PREFIX, '') || '/';
export const local = (href: string) => { if (href[0] !== '/') return href; const [, p, rest] = /^([^?#]*)(.*)$/.exec(href)!, b = bare(p); return lang() === 'fr' || !SHARED.has(b.split('/')[1]) ? b + rest : `/${lang()}${b === '/' ? '' : b}${rest}`; };
/** L'adresse suit la langue affichée. */
export const settle = () => { const p = local(location.pathname + location.search + location.hash); if (p !== location.pathname + location.search + location.hash) { history.replaceState(history.state, '', p); at = where(); } };

/* Navigation : vraies adresses, transitions entre les pages, et chaque page retrouve sa hauteur au retour. */
export const nav = { back: false }; let soon = 0;
const returned = () => { nav.back = true; clearTimeout(soon); soon = window.setTimeout(() => { nav.back = false; }, 3000); };
const load = (): [string, number][] => { try { return JSON.parse(sessionStorage.places ?? '[]'); } catch { return []; } };
const places = new Map(load()), id = () => crypto.randomUUID().slice(0, 8), where = () => location.pathname + location.search;
let cur = '', at = '';
const PHOTO = /^\/photo\/([0-9a-f-]{36})/;

/** Redessine la page ; la photo ouverte (ou refermée) glisse de sa vignette à sa grande taille. */
function turn(from: string, after: () => void, plain = false) {
  const tell = () => dispatchEvent(new Event('voie'));
  if (plain || !document.startViewTransition || calm() || launching() || document.hidden) { tell(); after(); return; }
  const photo = (PHOTO.exec(location.pathname) ?? PHOTO.exec(from))?.[1];
  const hero = () => (photo ? [...document.querySelectorAll<HTMLImageElement>(`[data-hero="${photo}"]`)].find((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.bottom > 60 && r.top < innerHeight - 40; }) : undefined);
  const a = hero(); let b: HTMLImageElement | undefined; if (a) a.style.viewTransitionName = 'hero';
  const t = document.startViewTransition(async () => {
    if (a) a.style.viewTransitionName = ''; flushSync(tell); after(); b = a && hero();
    if (b) { b.style.viewTransitionName = 'hero'; await Promise.race([b.decode().catch(() => {}), new Promise((r) => setTimeout(r, 250))]); b.dataset.in = ''; }
  });
  t.ready.catch(() => {}); t.updateCallbackDone.catch(() => {}); t.finished.catch(() => {}).then(() => { if (b) b.style.viewTransitionName = ''; });
}
/** Remonte à la hauteur quittée, en attendant s'il le faut que le contenu arrive. */
function restore(y: number) {
  let n = 0, stop = false; const quit = () => { stop = true; }; for (const k of ['wheel', 'touchstart', 'keydown']) addEventListener(k, quit, { once: true, passive: true });
  const f = () => { if (stop) return; scrollTo(0, y); if (scrollY < y - 2 && n++ < 120) requestAnimationFrame(f); }; f();
}
/** Le commentaire désigné par l'adresse (?mot=…) : on y arrive d'un coup, au milieu de l'écran, et il s'éclaire. */
export const aimed = () => (nav.back ? '' : new URLSearchParams(location.search).get('mot') ?? '');
export function land(id: string) {
  let stop = false, last = 0; const quit = () => { stop = true; }, from = Date.now(); for (const k of ['wheel', 'touchstart', 'keydown']) addEventListener(k, quit, { once: true, passive: true });
  const f = () => { // tant que les images au-dessus se chargent, il reste au milieu, même suivi d'un long fil
    const e = document.querySelector<HTMLElement>(`[data-note="${CSS.escape(id)}"]`); if (stop || !e || Date.now() - from > 1500) return;
    const r = e.getBoundingClientRect(), y = Math.max(0, Math.round(scrollY + r.top - Math.max(70, (innerHeight - Math.min(r.height, 160)) / 2))); if (y !== last) scrollTo(0, last = y); requestAnimationFrame(f); };
  f();
}
export function go(to: string, replace = false) {
  const path = local(to);
  if (path === where() && !replace) { if (scrollY > 40) scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' }); else dispatchEvent(new Event('encore')); return; } // déjà là : on remonte, puis on actualise
  const from = at; nav.back = false; if (!replace) cur = id();
  history[replace ? 'replaceState' : 'pushState']({ k: cur }, '', path); at = where(); turn(from, () => scrollTo(0, 0));
}
export function startNav() {
  history.scrollRestoration = 'manual'; at = where(); cur = history.state?.k ?? id(); const y = history.state?.k ? places.get(cur) ?? 0 : 0;
  history.replaceState({ k: cur }, '', location.href); if (y) restore(y);
  addEventListener('scroll', () => places.set(cur, Math.round(scrollY)), { passive: true });
  addEventListener('pagehide', () => { try { sessionStorage.places = JSON.stringify([...places].slice(-60)); } catch { /* navigation privée */ } });
  addEventListener('popstate', (e) => { if (where() === at) return; const from = at, y = places.get(e.state?.k) ?? 0; cur = e.state?.k ?? id(); at = where(); returned(); turn(from, () => restore(y), !!(e as PopStateEvent & { hasUAVisualTransition?: boolean }).hasUAVisualTransition); });
}
