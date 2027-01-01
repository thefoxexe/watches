import { createClient } from '@supabase/supabase-js';
import { mark, tr } from './i18n';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
export const configured = !!url;
export const db = createClient(url || 'http://localhost:1', (import.meta.env.VITE_SUPABASE_KEY as string) || 'absente');

export interface Who { id: string; handle: string; name: string; avatar: string | null }
/** Le compte officiel @10-10 : badge vérifié, publications sans montre. Son identifiant est réservé dans la base. */
/** Un compte animé par 10-10. */
export const house = (id: string) => id.startsWith('00000000-0000-4000-8000-10000000');
export const OFFICIAL = '00000000-0000-4000-8000-1000000000ff', official = (id?: string) => id === OFFICIAL; // ses annonces restent dans le fil et sur son profil, jamais dans les murs de photos
/** Une photo d'un carrousel : son adresse et sa taille. */
export interface Slide { p: string; w: number; h: number; /** Vidéo ; `p` est alors son image d'attente. */ v?: string }
/** Tous les fichiers d'une liste, vidéos comprises, pour les effacer ensemble. */
export const files = (l: Slide[]) => l.flatMap((x) => (x.v ? [x.p, x.v] : [x.p]));
/** L'ordre de la collection, choisi par son propriétaire. */
export type Shelf = 'prestige' | 'recent' | 'brand' | 'year' | 'mine';
export interface Profile extends Who { bio: string; city: string; closed: boolean; shelf?: Shelf; hidden: boolean; shop?: boolean; findable: boolean; num: number | null; flames?: number; flame_day?: string | null; flame_best?: number; joker_day?: string | null; lang: string | null; dream: string; since: number | null; followers: number; following: number; posts: number; created_at: string }
export interface Brand { slug: string; name: string; salon: boolean; followers: number; posts: number; threads: number }
export interface Post { id: string; photo: string; w: number; h: number; more: Slide[]; own: { id: string } | null; brand: string; model: string; caption: string; credit: string | null; likes: number; comments: number; reposts: number; created_at: string; author: Who; by?: Who; at?: string }
export interface Note { id: string; body: string; created_at: string; author: Who; parent?: string | null; likes?: number }
export interface Reply extends Note { parent: string | null; votes: number }
export interface Thread { id: string; brand: string; title: string; body: string; photo: string | null; w: number | null; h: number | null; votes: number; replies: number; last_at: string; created_at: string; week?: string | null; author: Who }
export interface Watch { id: string; brand: string; model: string; year: number | null; ref: string; note: string; photos: Slide[]; rank?: number; secret?: boolean }

export const WHO = 'id,handle,name,avatar';
export const POST = `id,photo,w,h,more,own:watches!watch(id),brand,model,caption,credit,likes,comments,reposts,created_at,author:profiles!author(${WHO})`;
export const THREAD = `id,brand,title,body,photo,w,h,votes,replies,last_at,created_at,week,author:profiles!author(${WHO})`;

/** Adresse d'une photo : « site/… » et « montres/… » viennent du site, le reste du stockage des membres. */
export const photoUrl = (p: string) => (/^(site|montres)\//.test(p) ? `/photos/${p}` : db.storage.from('photos').getPublicUrl(p).data.publicUrl);

/** Toutes les photos d'une publication, la première en tête. */
export const slides = (p: Post): Slide[] => [{ p: p.photo, w: p.w, h: p.h }, ...p.more];

/** Déroule une réponse Supabase : données, ou erreur lisible. */
export async function get<T>(q: PromiseLike<{ data: unknown; error: { message: string; code?: string } | null }>): Promise<T> {
  const { data, error } = await q;
  if (error) throw new Error(explain(error));
  return data as T;
}
/** Demande à notre fonction de paiement. Elle répond par un code d'erreur que « explain » traduit. */
export async function stripe<T = unknown>(act: string, more: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await db.functions.invoke('stripe', { body: { act, ...more } });
  if (error) { const r = await (error as { context?: Response }).context?.json?.().catch(() => null); throw new Error(r?.detail ?? explain({ message: r?.error ?? error.message ?? '' }), { cause: r }); }
  return data as T;
}
const SHOP: Record<string, string> = { dm_ferme: mark('Ce membre ne reçoit pas vos messages.'), dm_long: mark('Ce message est trop long.'), dm_photo: mark('Vous pourrez envoyer des photos quand votre demande sera acceptée.'), dm_attente: mark('Attendez la réponse avant d’écrire à nouveau.'), marche_ferme: mark('La marketplace n’est pas encore ouverte.'), marche_trouve: mark('Cette recherche est terminée.'), marche_dix: mark('Vous avez déjà dix recherches en ligne. Terminez-en une d’abord.'), marche_date: mark('Choisissez une date dans les 90 jours.'), marche_pris: mark('Cette montre n’est plus disponible.'), marche_bloque: mark('Vous ne pouvez pas écrire à ce membre.'), marche_adresse: mark('Vérifiez l’adresse de livraison.'), marche_suivi: mark('Collez le lien de suivi ou ajoutez la photo de la quittance.'), marche_motif: mark('Expliquez le problème en une phrase au moins.'), marche_banque: mark('Activez d’abord vos paiements.'), marche_main: mark('Cette montre se remet en main propre. Écrivez au vendeur.'), marche_carte: mark('Cette montre ne peut pas encore être payée par carte. Écrivez au vendeur.'), marche_pays: mark('Les paiements ne sont pas encore possibles dans ce pays.'), marche_conteste: mark('Le paiement est contesté auprès de la banque. La commande est en pause.'), marche_panne: mark('Le service de paiement ne répond pas. Rien n’a été débité, réessayez dans un instant.'), marche_cle: mark('Le service de paiement ne répond pas. Rien n’a été débité, réessayez dans un instant.'), marche_etat: mark('Cette étape est déjà passée. Rechargez la page.'), marche_inconnu: mark('Aucun membre ne porte ce pseudo.'), marche_stripe: mark('Reliez d’abord Stripe.'), marche_en_cours: mark('Une vente est en cours. Terminez-la avant de supprimer votre compte.') };
export function explain(e: { message: string; code?: string }): string {
  const m = e.message;
  if (m.includes('trop_rapide')) return tr('Vous allez un peu vite. Réessayez dans une heure.');
  const shop = Object.keys(SHOP).find((k) => m.includes(k)); if (shop) return tr(SHOP[shop]);
  if (/Invalid login/i.test(m)) return tr('E-mail ou mot de passe incorrect.');
  if (/not confirmed/i.test(m)) return tr('Confirmez d’abord votre adresse avec le lien reçu par e-mail.');
  if (/already registered/i.test(m)) return tr('Un compte existe déjà avec cet e-mail.');
  if (/rate limit/i.test(m)) return tr('Trop de demandes. Réessayez dans quelques minutes.');
  if (/Database error saving/i.test(m)) return tr('Ce pseudo vient d’être pris. Choisissez-en un autre.');
  if (e.code === '23505') return tr('C’est déjà fait.');
  if (e.code === '42501') return tr('Cette action n’est pas autorisée.');
  if (/fetch|network|load failed/i.test(m)) return tr('Connexion impossible. Vérifiez votre réseau et réessayez.');
  return tr('Une erreur est survenue. Réessayez.');
}
