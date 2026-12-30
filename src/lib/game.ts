import { useEffect } from 'react';
import { useApp, useData } from './app';
import { db, get } from './db';

/** Le concours en cours. Tant qu'il n'est pas lancé, la base ne répond qu'à l'équipe. */
export const GAME = 'casio-verte';
export interface Game { state: 'cache' | 'ouvert' | 'fini' | 'tire'; starts: string | null; ends: string | null; players: number; mine: { post: string; friends: number; tag: boolean } | null; came: number; faces: { id: string; handle: string; photo: string }[]; winner: { handle: string } | null; among: number | null; tickets: number | null; boss: boolean }
export const useGame = () => { const { me, ready } = useApp(); return useData(() => (ready ? get<Game | null>(db.rpc('game', { g: GAME })) : new Promise<never>(() => {})), [me?.id, ready]); };

const KEY = 'ami', AFTER = 'vers-concours', read = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
/** Le lien d'un ami (?ami=pseudo) est gardé le temps de créer son compte. */
export function keepFriend() { const h = new URLSearchParams(location.search).get('ami'); if (h && /^[a-z0-9-]{2,30}$/i.test(h)) try { localStorage.setItem(KEY, h.toLowerCase()); } catch { /* navigation privée */ } }
/** Qui l'a invité, tant que le compte n'est pas créé. */
export const friend = () => read(KEY);
/** Ce que vaut une participation : la photo, trois par ami venu qui a posté, un pour le tag. */
export const chances = (m: { friends: number; tag: boolean }) => 1 + 3 * m.friends + +m.tag;
/** Le compte existe : on dit une fois de la part de qui il vient. La base refuse un compte ancien. */
export function useFriend() {
  const { me } = useApp();
  useEffect(() => { const h = me && read(KEY); if (h) db.rpc('came_from', { h }).then(({ error }) => { if (!error) try { localStorage.removeItem(KEY); } catch { /* rien à garder */ } }); }, [me?.id]);
}
/** Qui s'inscrit depuis le concours y revient, un quart d'heure au plus. */
export const willPlay = () => { try { localStorage.setItem(AFTER, String(Date.now())); } catch { /* navigation privée */ } };
export const playing = () => { const t = +(read(AFTER) ?? 0); try { localStorage.removeItem(AFTER); } catch { /* navigation privée */ } return Date.now() - t < 9e5; };
