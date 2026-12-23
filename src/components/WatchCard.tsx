import { WatchArt } from './WatchArt';
import type { Watch } from '../data/watches';
import { useStore } from '../lib/store';
import { askLogin } from '../lib/nav';
import { money, pct } from '../lib/value';

export const last = (w: Watch) => w.points[w.points.length - 1].v;
/** Évolution entre les deux derniers relevés. */
export const trend = (w: Watch) => (w.points.length > 1 ? last(w) / w.points[w.points.length - 2].v - 1 : null);

export function FavButton({ w, back, text = false }: { w: Watch; back: string; text?: boolean }) {
  const s = useStore(), on = s.data.favs.includes(w.id) && !!s.session;
  return (
    <button type="button" className={text ? 'btn ghost' : 'fav'} aria-pressed={on} aria-label={text ? undefined : `${on ? 'Retirer des' : 'Ajouter aux'} favoris : ${w.brand} ${w.model} ${w.ref}`}
      onClick={() => (s.session ? s.toggleFav(w.id) : askLogin(back))}>
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 20S4 15 4 9.300A4.300 4.300 0 0 1 12 7a4.300 4.300 0 0 1 8 2.300C20 15 12 20 12 20Z" fill={on ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.600" strokeLinejoin="round" /></svg>
      {text && (on ? 'Dans vos favoris' : 'Ajouter aux favoris')}
    </button>
  );
}

export function WatchCard({ w, back }: { w: Watch; back: string }) {
  const t = trend(w);
  return (
    <article className="card">
      <a href={`#montre-${w.id}`}>
        <div className="stage"><WatchArt art={w.art} metal={w.metal} /></div>
        <p className="brand">{w.brand}</p>
        <h3>{w.model}</h3>
        <p className="ref">{w.ref}</p>
        <p className="price"><b>{money(last(w))}</b>{t !== null && <span>{pct(t)}</span>}</p>
      </a>
      <FavButton w={w} back={back} />
    </article>
  );
}
