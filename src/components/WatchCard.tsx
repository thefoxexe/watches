import { WatchImage } from './Photo';
import { photoOf } from '../data/photos';
import { isReal, type Watch } from '../data/watches';
import { useStore } from '../lib/store';
import { askLogin } from '../lib/nav';
import { money, pct } from '../lib/value';

export const last = (w: Watch): number | null => w.points[w.points.length - 1]?.v ?? null;
/** Évolution entre les deux derniers points de même nature (deux relevés ou deux estimations). */
export const trend = (w: Watch) => {
  const [a, b] = w.points.slice(-2);
  return b && !a.source === !b.source ? b.v / a.v - 1 : null;
};

export function FavButton({ w, back, text = false }: { w: Watch; back: string; text?: boolean }) {
  const s = useStore(), on = s.data.favs.includes(w.id) && !!s.session;
  return (
    <button type="button" className={text ? 'btn ghost' : 'fav'} aria-pressed={on} aria-label={text ? undefined : `${on ? 'Retirer des' : 'Ajouter aux'} favoris : ${w.brand} ${w.model} ${w.ref}`.trim()}
      onClick={() => (s.session ? s.toggleFav(w.id) : askLogin(back))}>
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 20S4 15 4 9.300A4.300 4.300 0 0 1 12 7a4.300 4.300 0 0 1 8 2.300C20 15 12 20 12 20Z" fill={on ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.600" strokeLinejoin="round" /></svg>
      {text && (on ? 'Dans vos favoris' : 'Ajouter aux favoris')}
    </button>
  );
}

export function WatchCard({ w, back }: { w: Watch; back: string }) {
  const t = trend(w), v = last(w);
  return (
    <article className="card">
      <a href={`#montre-${w.id}`}>
        <div className={photoOf(w) ? 'stage photo-on' : 'stage'}><WatchImage w={w} />{w.ref && photoOf(w)?.exact === false && <small>Même modèle, autre référence</small>}</div>
        <p className="brand">{w.brand}</p>
        <h3>{w.model}</h3>
        <p className="ref">{w.ref || w.cat}</p>
        <p className="price"><b>{v === null ? 'Valeur à renseigner' : money(v)}</b>{t !== null && <span>{pct(t)}</span>}</p>
        {v !== null && <p className={isReal(w) ? 'tag real' : 'tag'}>{isReal(w) ? 'Prix relevé' : 'Estimation'}</p>}
      </a>
      <FavButton w={w} back={back} />
    </article>
  );
}
