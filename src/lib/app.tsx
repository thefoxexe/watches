import { createContext, useCallback, useContext, useEffect, useRef, useState, type AnchorHTMLAttributes, type ReactNode } from 'react';
import { configured, db, explain, get, type Brand, type Profile } from './db';

/* Navigation : vraies adresses, partageables. */
export function go(path: string, replace = false) {
  history[replace ? 'replaceState' : 'pushState'](null, '', path);
  dispatchEvent(new Event('popstate')); scrollTo(0, 0);
}
export function usePath() {
  const [p, set] = useState(location.pathname);
  useEffect(() => { const f = () => set(location.pathname); addEventListener('popstate', f); return () => removeEventListener('popstate', f); }, []);
  return p;
}
export function A({ href = '/', onClick, ...p }: AnchorHTMLAttributes<HTMLAnchorElement>) {
  return <a href={href} {...p} onClick={(e) => { onClick?.(e); if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); go(href); }} />;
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

type Kind = 'likes' | 'reposts' | 'saves' | 'follows' | 'brand_follows' | 'blocks' | 'useful';
const KEY: Record<Kind, string> = { likes: 'post', reposts: 'post', saves: 'post', follows: 'target', brand_follows: 'brand', blocks: 'target', useful: 'reply' };
const NONE = () => Object.fromEntries(Object.keys(KEY).map((k) => [k, new Set<string>()])) as Record<Kind, Set<string>>;
interface Ctx {
  ready: boolean; me: Profile | null; reloadMe: () => Promise<void>; brands: Brand[]; reloadBrands: () => Promise<void>; brandName: (s: string) => string;
  has: (k: Kind, id: string) => boolean; list: (k: Kind) => string[]; toggle: (k: Kind, id: string) => Promise<number>;
  gate: (why: string) => boolean; toast: (m: string) => void; attempt: (f: () => Promise<unknown>, ok?: string) => Promise<boolean>; unseen: number; setUnseen: (n: number) => void;
}
const C = createContext<Ctx>(null!);
export const useApp = () => useContext(C);

export function AppProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Profile | null>(null), [ready, setReady] = useState(false), [brands, setBrands] = useState<Brand[]>([]);
  const [mine, setMine] = useState(NONE), [msg, setMsg] = useState(''), [why, setWhy] = useState(''), [unseen, setUnseen] = useState(0);
  const busy = useRef(new Set<string>()), uid = useRef<string | null>(null), dlg = useRef<HTMLDialogElement>(null);

  const loadUser = useCallback(async (id: string | null) => {
    if (!id) { setMe(null); setMine(NONE()); setUnseen(0); setReady(true); return; }
    try {
      const [p, n, ...sets] = await Promise.all([
        get<Profile | null>(db.from('profiles').select('*').eq('id', id).maybeSingle()),
        db.from('notifications').select('id', { count: 'exact', head: true }).eq('seen', false),
        ...(Object.keys(KEY) as Kind[]).map((k) => get<Record<string, string>[]>(db.from(k).select(KEY[k]).eq('member', id).limit(5000)).then((r) => [k, new Set(r.map((x) => x[KEY[k]]))] as const)),
      ]);
      if (uid.current !== id) return;
      setMe(p); setUnseen(n.count ?? 0); setMine({ ...NONE(), ...Object.fromEntries(sets) });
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
      uid.current = id; if (id) setReady(false); setTimeout(() => loadUser(id)); // hors du verrou d'authentification
    });
    return () => data.subscription.unsubscribe();
  }, [loadUser, reloadBrands]);
  useEffect(() => { // nouvelles activités au retour sur l'onglet
    const f = () => { if (!document.hidden && uid.current) db.from('notifications').select('id', { count: 'exact', head: true }).eq('seen', false).then((r) => setUnseen(r.count ?? 0)); };
    document.addEventListener('visibilitychange', f); const t = setInterval(f, 90000);
    return () => { document.removeEventListener('visibilitychange', f); clearInterval(t); };
  }, []);
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(''), 4500); return () => clearTimeout(t); }, [msg]);
  useEffect(() => { if (why) dlg.current?.showModal(); }, [why]);

  const v: Ctx = {
    ready, me, brands, reloadBrands, unseen, setUnseen, toast: setMsg,
    brandName: (s) => brands.find((b) => b.slug === s)?.name ?? s,
    reloadMe: () => loadUser(uid.current),
    has: (k, id) => mine[k].has(id), list: (k) => [...mine[k]],
    gate: (w) => { if (me) return true; if (uid.current) setMsg('Un instant, votre profil se charge.'); else setWhy(w); return false; },
    attempt: async (f, ok) => { try { await f(); if (ok) setMsg(ok); return true; } catch (e) { setMsg((e as Error).message); return false; } },
    /** Bascule immédiatement à l'écran, puis enregistre ; revient en arrière si l'envoi échoue. Rend +1, -1 ou 0. */
    toggle: async (k, id) => {
      const lock = k + id; if (busy.current.has(lock)) return 0; busy.current.add(lock);
      const on = mine[k].has(id), flip = (add: boolean) => setMine((m) => { const s = new Set(m[k]); if (add) s.add(id); else s.delete(id); return { ...m, [k]: s }; });
      flip(!on);
      const { error } = on ? await db.from(k).delete().eq('member', me!.id).eq(KEY[k], id) : await db.from(k).insert({ [KEY[k]]: id } as never);
      busy.current.delete(lock);
      if (error && error.code !== '23505') { flip(on); setMsg(explain(error)); return 0; }
      return on ? -1 : 1;
    },
  };
  return (
    <C.Provider value={v}>
      {children}
      <div className="toast" role="status" data-on={!!msg}>{msg}</div>
      <dialog ref={dlg} className="gate" onClose={() => setWhy('')} aria-labelledby="gate-t">
        <h2 id="gate-t">{why}</h2>
        <p>Regarder est libre. Pour participer, il faut un compte : c’est gratuit et ça prend une minute.</p>
        <button type="button" className="btn" onClick={() => { dlg.current?.close(); go('/compte/inscription'); }}>Créer un compte</button>
        <button type="button" className="btn line" onClick={() => { dlg.current?.close(); go('/compte'); }}>J’ai déjà un compte</button>
        <button type="button" className="text" onClick={() => dlg.current?.close()}>Continuer à regarder</button>
      </dialog>
    </C.Provider>
  );
}
