import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { applyRemotePrices } from '../data/watches';
import type { Owned } from './value';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;
/** Sans configuration, le site fonctionne en « coffre local » : données dans ce navigateur, pas de compte. */
export const supabase: SupabaseClient | null = url && key ? createClient(url, key, { auth: { flowType: 'pkce' } }) : null;

type Data = { owned: Owned[]; favs: string[] };
type Session = { id: string; label: string };
const EMPTY: Data = { owned: [], favs: [] };
const KEY = 'lacote.v1';

const read = (): { open: boolean; data: Data } => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (s && Array.isArray(s.data?.owned) && Array.isArray(s.data?.favs)) {
      // Coffres enregistrés avant l'ajout des devises et des photos.
      s.data.owned = s.data.owned.map((o: Owned) => ({ ...o, paid: o.paid ?? null, photo: o.photo ?? null }));
      return s;
    }
  } catch { /* stockage absent ou illisible */ }
  return { open: false, data: EMPTY };
};
/** Renvoie false si le navigateur refuse d'enregistrer. */
const write = (open: boolean, data: Data) => {
  try { localStorage.setItem(KEY, JSON.stringify({ open, data })); return true; } catch { return false; }
};

type Row = {
  id: string; watch_id: string | null; brand: string; model: string; ref: string;
  purchase_date: string; purchase_price: number; valuations: Owned['valuations']; note: string; paid: Owned['paid']; photo: string | null;
};
const toRow = (o: Owned): Row => ({
  id: o.id, watch_id: o.watchId, brand: o.brand, model: o.model, ref: o.ref,
  purchase_date: o.purchaseDate, purchase_price: o.purchasePrice, valuations: o.valuations, note: o.note, paid: o.paid, photo: o.photo,
});
const fromRow = (r: Row): Owned => ({
  id: r.id, watchId: r.watch_id, brand: r.brand, model: r.model, ref: r.ref,
  purchaseDate: r.purchase_date, purchasePrice: Number(r.purchase_price), valuations: r.valuations ?? [], note: r.note ?? '', paid: r.paid ?? null, photo: r.photo ?? null,
});

function useStoreValue() {
  const local = useMemo(read, []);
  const [session, setSession] = useState<Session | null>(!supabase && local.open ? { id: 'local', label: 'Coffre local' } : null);
  const [ready, setReady] = useState(!supabase);
  const [recovering, setRecovering] = useState(false);
  const [data, setData] = useState<Data>(supabase ? EMPTY : local.data);
  const [error, setError] = useState('');
  const [, bump] = useState(0);
  const uid = session?.id;

  useEffect(() => {
    if (!supabase) return;
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      if (event === 'PASSWORD_RECOVERY') setRecovering(true);
      setSession((old) => (s ? (old?.id === s.user.id ? old : { id: s.user.id, label: s.user.email ?? 'Mon compte' }) : null));
      if (!s) { setData(EMPTY); setReady(true); }
    });
    // Relevés de prix, par pages de 1000.
    (async () => {
      const rows: Parameters<typeof applyRemotePrices>[0] = [];
      for (let from = 0; ; from += 1000) {
        const { data: page, error: e } = await supabase
          .from('watch_prices').select('watch_id,date,value,source').order('watch_id').order('date').range(from, from + 999);
        if (e) return; // le catalogue garde ses estimations
        rows.push(...page);
        if (page.length < 1000) break;
      }
      if (rows.length) { applyRemotePrices(rows); bump((n) => n + 1); }
    })();
    return () => sub.subscription.unsubscribe();
  }, []);

  const load = useCallback(async () => {
    if (!supabase || !uid) return;
    const [o, f] = await Promise.all([
      supabase.from('owned_watches').select('*').order('created_at'),
      supabase.from('favourites').select('watch_id').order('created_at'),
    ]);
    if (o.error || f.error) setError('Impossible de charger votre coffre. Vérifiez votre connexion puis rechargez la page.');
    else setData({ owned: o.data.map(fromRow), favs: f.data.map((x) => x.watch_id) });
    setReady(true);
  }, [uid]);
  useEffect(() => { void load(); }, [load]);

  /** Applique tout de suite, puis enregistre. En cas d'échec, on recharge l'état réel. */
  const commit = useCallback((next: Data, remote: (db: SupabaseClient, uid: string) => PromiseLike<{ error: unknown }>) => {
    setData(next); setError('');
    if (!supabase) {
      if (!write(true, next)) setError('Ce navigateur refuse l’enregistrement (stockage plein ou bloqué) : ce changement sera perdu en quittant la page.');
    } else if (uid) {
      void Promise.resolve(remote(supabase, uid)).then(async ({ error: e }) => {
        if (e) { await load(); setError('La modification n’a pas pu être enregistrée. Réessayez.'); }
      });
    }
  }, [uid, load]);

  return {
    session, ready, data, error, recovering,
    clearError: () => setError(''),
    openLocal: () => { setSession({ id: 'local', label: 'Coffre local' }); write(true, data); },
    signIn: async (email: string, password: string) => (await supabase!.auth.signInWithPassword({ email, password })).error,
    signUp: async (email: string, password: string) => {
      const r = await supabase!.auth.signUp({ email, password, options: { emailRedirectTo: location.origin + location.pathname } });
      return { error: r.error, confirm: !r.error && !r.data.session };
    },
    sendReset: async (email: string) => (await supabase!.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname })).error,
    setPassword: async (password: string) => {
      const { error: e } = await supabase!.auth.updateUser({ password });
      if (!e) setRecovering(false);
      return e;
    },
    signOut: async () => {
      if (supabase) await supabase.auth.signOut();
      else { write(false, data); setSession(null); }
    },
    saveOwned: (o: Owned) => {
      const exists = data.owned.some((x) => x.id === o.id);
      commit({ ...data, owned: exists ? data.owned.map((x) => (x.id === o.id ? o : x)) : [...data.owned, o] },
        (db, u) => db.from('owned_watches').upsert({ ...toRow(o), user_id: u }));
    },
    addMany: (list: Owned[]) =>
      commit({ ...data, owned: [...data.owned, ...list] },
        (db, u) => db.from('owned_watches').insert(list.map((o) => ({ ...toRow(o), user_id: u })))),
    removeOwned: (id: string) =>
      commit({ ...data, owned: data.owned.filter((x) => x.id !== id) }, (db) => db.from('owned_watches').delete().eq('id', id)),
    toggleFav: (watchId: string) => {
      const on = data.favs.includes(watchId);
      commit({ ...data, favs: on ? data.favs.filter((x) => x !== watchId) : [...data.favs, watchId] },
        (db, u) => on ? db.from('favourites').delete().eq('watch_id', watchId) : db.from('favourites').insert({ user_id: u, watch_id: watchId }));
    },
  };
}

const Ctx = createContext<ReturnType<typeof useStoreValue> | null>(null);
export const StoreProvider = ({ children }: { children: ReactNode }) => <Ctx.Provider value={useStoreValue()}>{children}</Ctx.Provider>;
export const useStore = () => useContext(Ctx)!;

export const newId = () => {
  if (crypto.randomUUID) return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
};
