import { useSyncExternalStore } from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { db, get, type Who } from './db';
import { go } from './nav';

/* Les messages privés : la pastille, et le direct. Sans direct, les écrans redemandent plus souvent. */
export interface Talk { id: string; ok: boolean; asked: boolean; who: Who; since: string; last_at: string | null; here: boolean; seen: string | null; shut: boolean; fresh: number; last: { author: string; kind: string; body: string; gone: boolean } | null }
export interface Dm { id: string; author: string; kind: 'mot' | 'photo'; body: string; heart: boolean; gone: boolean; created_at: string }
let n = 0, on = false, who: string | null = null, wire: RealtimeChannel | undefined, timer = 0;
const eyes = new Set<() => void>(), ears = new Set<(chat: string) => void>();
const set = (x: number) => { if (x !== n) { n = x; eyes.forEach((f) => f()); } };
export const useMail = () => useSyncExternalStore((f) => { eyes.add(f); return () => eyes.delete(f); }, () => n);
export const direct = () => on;
export const tick = async () => { if (!who || document.hidden) return; const me = who, { data } = await db.rpc('dm_tick'); if (me === who && typeof data === 'number') set(data); };
/** Prévenu à chaque nouveauté d'une conversation ; chaîne vide au retour sur l'appli. */
export const listen = (f: (chat: string) => void) => { ears.add(f); return () => { ears.delete(f); }; };
const back = () => { if (!document.hidden) { tick(); ears.forEach((f) => f('')); } };
export function connect(me: string | null) {
  if (me === who) return; who = me; on = false; clearInterval(timer); if (wire) db.removeChannel(wire); wire = undefined; document.removeEventListener('visibilitychange', back); set(0); if (!me) return;
  tick(); timer = window.setInterval(tick, 60000); document.addEventListener('visibilitychange', back);
  db.realtime.setAuth().then(() => { if (who !== me) return;
    wire = db.channel(`dm:${me}`, { config: { private: true } }).on('broadcast', { event: 'dm' }, (m) => { const c = String(m.payload?.chat ?? ''); tick(); ears.forEach((f) => f(c)); }).subscribe((s) => { on = s === 'SUBSCRIBED'; if (on) back(); });
  }).catch(() => {});
}
/** « En train d'écrire », entre les deux écrans ouverts seulement : rien n'est gardé. */
export function typing(chat: string, me: string, hear: (on: boolean) => void) {
  let t = 0, sent = 0, up = false; const c = db.channel(`fil:${chat}`, { config: { private: true } }).on('broadcast', { event: 'ecrit' }, (m) => { if (m.payload?.who === me) return; clearTimeout(t); hear(!!m.payload?.on); if (m.payload?.on) t = window.setTimeout(() => hear(false), 5000); });
  db.realtime.setAuth().then(() => c.subscribe((s) => { up = s === 'SUBSCRIBED'; })).catch(() => {});
  return { say: (x: boolean) => { if (!up || (x && Date.now() - sent < 2500) || (!x && !sent)) return; sent = x ? Date.now() : 0; c.send({ type: 'broadcast', event: 'ecrit', payload: { who: me, on: x } }); }, stop: () => { clearTimeout(t); db.removeChannel(c); } };
}
/** La même demande, pour soi ou au nom d'un compte tenu par l'équipe. */
export const ask = (f: string, a: Record<string, unknown> = {}, as?: string) => (as ? db.rpc('dm_as', { who: as, f, a }) : db.rpc(f, a));
/** Ouvre la conversation avec ce membre, neuve ou non. */
export const write = async (who: string) => go(`/messages/${await get<string>(db.rpc('dm_open', { who }))}`);
