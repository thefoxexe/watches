import { WATCHES, isReal } from '../data/watches';
import { money, pct, tLabel } from '../lib/value';
import { last, trend } from './WatchCard';

/** Bandeau de cotation : uniquement des prix relevés, jamais d'estimation. */
export function Ticker() {
  const list = WATCHES.filter((w) => isReal(w) && trend(w) !== null && w.from).slice(0, 26);
  if (!list.length) return null;
  const end = list[0].points.at(-1)!, prev = list[0].points.at(-2)!;
  const row = (hidden: boolean) => (
    <ul aria-hidden={hidden || undefined}>{list.map((w) => <li key={w.id}><a href={`#montre-${w.id}`} tabIndex={hidden ? -1 : undefined}><span>{w.model.replace(/ «.*/, '')} {w.ref}</span><b>{money(last(w)!)}</b><em>{pct(trend(w)!)}</em></a></li>)}</ul>
  );
  return (
    <section className="ticker" aria-label={`Prix relevés, ${tLabel(end.t)}`}>
      <p>Prix relevés {tLabel(end.t)}<small>variation depuis {tLabel(prev.t)}</small></p>
      <div className="track"><div className="belt">{row(false)}{row(true)}</div></div>
    </section>
  );
}
