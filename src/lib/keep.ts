import type { Post } from './db';

/** Les publications déjà vues : une page s'ouvre avec sa photo, et le fil revient tel qu'on l'a laissé. */
type Page = { posts: Post[]; state: 'more' | 'end' };
const seen = new Map<string, Post>(), feeds = new Map<string, Page>(), fixed = new Map<string, Partial<Post>>(), lost = new Set<string>();
const right = (posts: Post[]) => posts.filter((p) => !lost.has(p.id)).map((p) => ({ ...p, ...fixed.get(p.id) }));
/** Une publication modifiée à l'instant : le fil déjà affiché le sait aussi. */
export const amended = (id: string) => fixed.get(id);
export const amend = (id: string, x: Partial<Post>) => { fixed.set(id, x); each(id, (p) => { Object.assign(p, x); }); };
export const known = (id: string) => seen.get(id);
export const feedOf = (k: string) => feeds.get(k);
export const keepFeed = (k: string, posts: Post[], state: Page['state']) => { feeds.set(k, { posts: right(posts), state }); for (const p of right(posts)) seen.set(p.id, p); };
const each = (id: string, f: (p: Post) => void) => { for (const p of [seen.get(id), ...[...feeds.values()].flatMap((x) => x.posts.filter((y) => y.id === id))]) if (p) f(p); };
export const nudge = (id: string, k: string, d: number) => { if (k === 'likes' || k === 'reposts' || k === 'comments') each(id, (p) => { p[k] = Math.max(0, p[k] + d); }); };
/** Le fil a changé d'ordre : il sera relu à la prochaine ouverture. */
export const stale = () => feeds.clear();
export const clear = () => { seen.clear(); feeds.clear(); fixed.clear(); };
export const forget = (id: string) => { lost.add(id); seen.delete(id); for (const x of feeds.values()) x.posts = x.posts.filter((p) => p.id !== id); };
/** Après un commentaire, une réponse ou une photo : le bon moment pour proposer les notifications. */
export interface Hint { what: 'photo' | 'mot' | 'dix'; img?: string; name?: string }
export const offer = (what: Hint['what'], more: Omit<Hint, 'what'> = {}) => { dispatchEvent(new CustomEvent<Hint>('prevenir', { detail: { what, ...more } })); };
