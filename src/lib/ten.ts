/* Le 10-10 : chaque jour à 10 h 10, heure de l'appareil, cinq minutes pour être à l'heure. La journée va d'un 10 h 10 au suivant (comme private.beat). */
/** Le premier 10-10 (la base a la même date, dans private.beat). */
const START = (import.meta.env.VITE_DIX as string | undefined) ?? '2027-01-01';
export const soon = (now = Date.now()) => ten(now).day < START;
/** Jours restants avant le premier 10-10 (0 : c'est aujourd'hui). */
export const days = (d = new Date()) => { const [y, m, j] = START.split('-').map(Number); return Math.max(0, Math.round((new Date(y, m - 1, j).getTime() - new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()) / 864e5)); };
const LONG = 5 * 6e4;
const at = (d: Date, days = 0) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + days, 10, 10).getTime();
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export interface Ten { day: string; before: string; eve: string; left: number; late: number; next: number }
/** `left` : temps restant pour être à l'heure (0 sinon). `late` : minutes depuis 10 h 10, 0 jusqu'à 10 h 15 compris. `next` : temps jusqu'au prochain. */
export function ten(now = Date.now()): Ten {
  const d = new Date(now), past = now >= at(d), start = at(d, past ? 0 : -1), day = new Date(start), ago = (n: number) => iso(new Date(day.getFullYear(), day.getMonth(), day.getDate() - n)), m = Math.floor((now - start) / 6e4);
  return { day: iso(day), before: ago(1), eve: ago(2), left: Math.max(0, start + LONG - now), late: m < 6 ? 0 : m, next: at(d, past ? 1 : 0) - now };
}
interface Fire { flames?: number; flame_day?: string | null; joker_day?: string | null }
/** Le joker : un jour manqué par semaine n'éteint rien (comme private.lit). */
export const saved = (p: Fire, now = Date.now()) => { const t = ten(now); return !!p.flames && p.flame_day === t.eve && (!p.joker_day || (Date.parse(t.day) - Date.parse(p.joker_day)) / 864e5 >= 8); };
/** Le retard affiché : 5, 10, 15, 30, 45 minutes, puis des heures entières. */
export const step = (m: number) => m < 6 ? 0 : m < 11 ? 5 : m < 16 ? 10 : m < 60 ? Math.floor(m / 15) * 15 : Math.floor(m / 60) * 60;
/** Les flammes encore allumées : la dernière photo date de cette journée ou de la précédente, ou le joker couvre hier. */
export const lit = (p: Fire, now = Date.now()) => { const t = ten(now); return p.flame_day && (p.flame_day >= t.before || saved(p, now)) ? p.flames ?? 0 : 0; };
export const done = (p: Fire, now = Date.now()) => !!p.flame_day && p.flame_day >= ten(now).day;
export const clock = (ms: number) => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
