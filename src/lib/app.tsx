import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type AnchorHTMLAttributes, type ReactNode } from 'react';
import { Launch } from '../motion';
import { configured, db, explain, get, type Brand, type Profile } from './db';
import { clear, nudge } from './keep';
import { bare, go, local, settle } from './nav';
import { isLang, lang as spoken, speak, tr, type Lang } from './i18n';

export { go };
declare const __SITE__: string;
/** La page telle que le serveur l'a envoyée : son titre et son texte, écrits pour elle, restent les siens. */
const served = document.querySelector('link[rel=canonical]') && document.querySelector('#root main') ? { path: location.pathname, title: document.title, text: document.querySelector('meta[name=description]')?.getAttribute('content') ?? '', html: document.querySelector('#root main')!.innerHTML } : null;
export const first = () => (served?.path === location.pathname ? served : null);
/** Titre, description et adresse officielle de la page. Sans titre : rien (les données arrivent). */
export function useHead(title?: string, text?: string, hide = false) {
  useEffect(() => {
    if (!title) return; const s = hide ? null : first(); if (s) { title = s.title; text = s.text; } document.title = title;
    const tag = (q: string, make: string, k: string, v: string) => { let e = document.head.querySelector(q); if (!e) { document.head.insertAdjacentHTML('beforeend', make); e = document.head.querySelector(q)!; } e.setAttribute(k, v); };
    if (text) tag('meta[name=description]', '<meta name="description">', 'content', text);
    tag('link[rel=canonical]', '<link rel="canonical">', 'href', __SITE__ + (location.pathname.replace(/\/$/, '') || '/'));
    if (hide) tag('meta[name=robots]', '<meta name="robots">', 'content', 'noindex'); else document.head.querySelector('meta[name=robots]')?.remove();
  }, [title, text, hide]);
}
export function usePath() {
  const [p, set] = useState(() => bare(location.pathname));
  useEffect(() => { const f = () => set(bare(location.pathname)); addEventListener('voie', f); return () => removeEventListener('voie', f); }, []);
  return p;
}
/** La marque choisie dans Discussions (« ?marque=omega »). */
export function useMark() {
  const read = () => new URLSearchParams(location.search).get('marque') ?? '', [m, set] = useState(read);
  useEffect(() => { const f = () => set(read()); addEventListener('voie', f); return () => removeEventListener('voie', f); }, []);
  return m;
}
export function A({ href = '/', onClick, ...p }: AnchorHTMLAttributes<HTMLAnchorElement>) {
  return <a href={local(href)} {...p} onClick={(e) => { onClick?.(e); if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); go(href); }} />;
}

/* Données : recharge à la demande, ignore les réponses dépassées. */
export function useData<T>(fn: () => Promise<T>, deps: unknown[]) {
  const [s, set] = useState<{ data?: T; error?: string }>({}), turn = useRef(0);
  const load = useCallback(() => {
    const n = ++turn.current;
    return fn().then((data) => { if (n === turn.current) set({ data }); }, (e: Error) => { if (n === turn.current) set((o) => ({ ...o, error: e.message })); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useEffect(() => { set({}); load(); return () => { turn.current++; }; }, [load]);
  return { ...s, load, set: (f: (d: T) => T) => set((o) => (o.data === undefined ? o : { data: f(o.data) })) };
}

type Kind = 'likes' | 'reposts' | 'saves' | 'follows' | 'brand_follows' | 'blocks' | 'follow_requests' | 'comment_likes';
const KEY: Record<Kind, string> = { likes: 'post', reposts: 'post', saves: 'post', follows: 'target', brand_follows: 'brand', blocks: 'target', follow_requests: 'target', comment_likes: 'comment' };
const NONE = () => Object.fromEntries(Object.keys(KEY).map((k) => [k, new Set<string>()])) as Record<Kind, Set<string>>;
export type Ballot = 'thread_votes' | 'reply_votes';
interface Ctx {
  vote: (k: Ballot, id: string) => number; cast: (k: Ballot, id: string, v: 1 | -1) => Promise<void>;
  ready: boolean; me: Me | null; reloadMe: () => Promise<void>; brands: Brand[]; reloadBrands: () => Promise<void>; brandName: (s: string) => string;
  has: (k: Kind, id: string) => boolean; list: (k: Kind) => string[]; toggle: (k: Kind, id: string) => Promise<number>;
  gate: (why: string) => boolean; toast: (m: string) => void; attempt: (f: () => Promise<unknown>, ok?: string) => Promise<boolean>; unseen: number; setUnseen: (n: number) => void; lang: Lang; setLang: (l: Lang) => Promise<void>;
}
export type Me = Profile & { team: boolean };
const C = createContext<Ctx>(null!);
export const useApp = () => useContext(C);

export function AppProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Me | null>(null), [ready, setReady] = useState(false), [raw, setBrands] = useState<Brand[]>([]), [lang, tell] = useState(spoken);
  const brands = useMemo(() => raw.map((b) => (['horlogerie', 'vintage', 'autres'].includes(b.slug) ? { ...b, name: tr(b.name) } : b)), [raw, lang]); // eslint-disable-line
  const [mine, setMine] = useState(NONE), [ballots, setBallots] = useState<Record<string, number>>({}), [msg, setMsg] = useState(''), [why, setWhy] = useState(''), [unseen, setUnseen] = useState(0);
  const busy = useRef(new Set<string>()), uid = useRef<string | null>(null), dlg = useRef<HTMLDialogElement>(null);

  const loadUser = useCallback(async (id: string | null) => {
    if (!id) { setMe(null); setMine(NONE()); setBallots({}); setUnseen(0); setReady(true); return; }
    try {
      const [p, team, n, v, ...sets] = await Promise.all([
        get<Profile | null>(db.from('profiles').select('*').eq('id', id).maybeSingle()),
        db.rpc('is_team').then((r) => r.data === true), // connu de la personne seule, jamais affiché
        db.from('notifications').select('id', { count: 'exact', head: true }).eq('seen', false),
        Promise.all((['thread_votes', 'reply_votes'] as Ballot[]).map((k) => get<{ target: string; value: number }[]>(db.from(k).select('target,value').limit(5000)).then((r) => r.map((x) => [k + x.target, x.value] as const)))),
        ...(Object.keys(KEY) as Kind[]).map((k) => get<Record<string, string>[]>(db.from(k).select(KEY[k]).eq('member', id).limit(5000)).then((r) => [k, new Set(r.map((x) => x[KEY[k]]))] as const)),
      ]);
      if (uid.current !== id) return;
      // La langue du compte l'emporte ; un compte qui n'en a pas garde celle de l'écran.
      if (p && isLang(p.lang)) { if (p.lang !== spoken()) { await speak(p.lang); settle(); tell(p.lang); } } else if (p) db.from('profiles').update({ lang: spoken() }).eq('id', id).then(() => {});
      setMe(p && { ...p, team }); setUnseen(n.count ?? 0); setBallots(Object.fromEntries(v.flat())); setMine({ ...NONE(), ...Object.fromEntries(sets) });
    } catch (e) { setMsg((e as Error).message); }
    setReady(true);
  }, []);
  const reloadBrands = useCallback(() => get<Brand[]>(db.from('brands').select('*').order('name')).then(setBrands, () => {}), []);
  useEffect(() => {
    if (!configured) { setReady(true); return; }
    reloadBrands();
    const { data } = db.auth.onAuthStateChange((ev, s) => {
      const id = s?.user.id ?? null;
      if (ev === 'PASSWORD_RECOVERY') setTimeout(() => go('/compte/mot-de-passe'));
      if (id === uid.current && ev !== 'INITIAL_SESSION') return;
      // Arrivé par Google sans avoir choisi son pseudo : une seule question, avant tout le reste.
      if (s && !s.user.user_metadata?.handle && location.pathname !== '/compte/pseudo') setTimeout(() => go('/compte/pseudo', true));
      uid.current = id; clear(); if (id) setReady(false); setTimeout(() => loadUser(id)); // hors du verrou d'authentification
    });
    return () => data.subscription.unsubscribe();
  }, [loadUser, reloadBrands]);
  useEffect(() => { // l'heure du membre : le 10-10 et ses rappels suivent son fuseau
    if (!me) return; const id = me.id, tz = Intl.DateTimeFormat().resolvedOptions().timeZone, key = `${id} ${tz}`; if (!tz) return;
    try { if (localStorage.getItem('fuseau') === key) return; } catch { return; }
    (async () => { if ((await db.from('push_prefs').insert({ tz })).error && (await db.from('push_prefs').update({ tz }).eq('member', id)).error) return; localStorage.setItem('fuseau', key); })().catch(() => {});
  }, [me?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { // nouvelles activités au retour sur l'onglet
    const f = () => { if (!document.hidden && uid.current) db.from('notifications').select('id', { count: 'exact', head: true }).eq('seen', false).then((r) => setUnseen(r.count ?? 0)); };
    document.addEventListener('visibilitychange', f); const t = setInterval(f, 90000);
    return () => { document.removeEventListener('visibilitychange', f); clearInterval(t); };
  }, []);
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(''), Math.max(4500, msg.length * 70)); return () => clearTimeout(t); }, [msg]);
  useEffect(() => { if (why) dlg.current?.showModal(); }, [why]);

  const v: Ctx = {
    ready, me, lang, brands, reloadBrands, unseen, setUnseen, toast: setMsg,
    brandName: (s) => brands.find((b) => b.slug === s)?.name ?? s,
    setLang: async (l) => { try { await speak(l); settle(); tell(l); if (me) { setMe({ ...me, lang: l }); await db.from('profiles').update({ lang: l }).eq('id', me.id); } } catch { setMsg(tr('Connexion impossible. Vérifiez votre réseau et réessayez.')); } },
    reloadMe: () => loadUser(uid.current),
    has: (k, id) => mine[k].has(id), list: (k) => [...mine[k]],
    gate: (w) => { if (me) return true; if (uid.current) setMsg(tr('Un instant, votre profil se charge.')); else setWhy(w); return false; },
    attempt: async (f, ok) => { try { await f(); if (ok) setMsg(ok); return true; } catch (e) { setMsg((e as Error).message); return false; } },
    vote: (k, id) => ballots[k + id] ?? 0,
    /** Vote pour ou contre un sujet ou une réponse ; revoter pareil retire le vote. */
    cast: async (k, id, x) => {
      const key = k + id, was = ballots[key] ?? 0, now = was === x ? 0 : x; if (busy.current.has(key)) return; busy.current.add(key);
      setBallots((b) => ({ ...b, [key]: now }));
      const row = () => db.from(k), { error } = !now ? await row().delete().eq('member', me!.id).eq('target', id) : was ? await row().update({ value: now }).eq('member', me!.id).eq('target', id) : await row().insert({ target: id, value: now });
      busy.current.delete(key); if (error) { setBallots((b) => ({ ...b, [key]: was })); setMsg(explain(error)); }
    },
    /** Bascule immédiatement à l'écran, puis enregistre ; revient en arrière si l'envoi échoue. Rend +1, -1 ou 0. */
    toggle: async (k, id) => {
      const lock = k + id; if (busy.current.has(lock)) return 0; busy.current.add(lock);
      const on = mine[k].has(id), flip = (add: boolean) => setMine((m) => { const s = new Set(m[k]); if (add) s.add(id); else s.delete(id); return { ...m, [k]: s }; }), step = (add: boolean) => { flip(add); nudge(id, k, add ? 1 : -1); };
      step(!on); let asked = false;
      const ask = async () => { // un compte privé ne rend aucune ligne : l'abonnement est devenu une demande
        if (k !== 'follows') return db.from(k).insert({ [KEY[k]]: id } as never);
        const r = await db.from('follows').insert({ target: id }).select('target'); asked = !r.error && !r.data.length; return r;
      };
      const { error } = on ? await db.from(k).delete().eq('member', me!.id).eq(KEY[k], id) : await ask();
      busy.current.delete(lock);
      if (error && error.code !== '23505') { step(on); setMsg(explain(error)); return 0; }
      if (asked) { step(false); setMine((m) => ({ ...m, follow_requests: new Set([...m.follow_requests, id]) })); setMsg(tr('Demande envoyée.')); return 0; }
      return on ? -1 : 1;
    },
  };
  return (
    <C.Provider value={v}>
      {children}
      <div className="toast" role="status" data-on={!!msg}>{msg}</div>
      <Launch />
      <dialog ref={dlg} className="gate" onClose={() => setWhy('')} aria-labelledby="gate-t">
        <h2 id="gate-t">{why}</h2>
        <p>{tr('Regarder est libre. Pour participer, il faut un compte : c’est gratuit et ça prend une minute.')}</p>
        <button type="button" className="btn" onClick={() => { dlg.current?.close(); go('/compte/inscription'); }}>{tr('Créer un compte')}</button>
        <button type="button" className="btn line" onClick={() => { dlg.current?.close(); go('/compte'); }}>{tr('J’ai déjà un compte')}</button>
        <button type="button" className="text" onClick={() => dlg.current?.close()}>{tr('Continuer à regarder')}</button>
      </dialog>
    </C.Provider>
  );
}
