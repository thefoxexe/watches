import { useState } from 'react';
import { LineChart } from '../components/LineChart';
import { OwnedDialog } from '../components/OwnedDialog';
import { WatchArt } from '../components/WatchArt';
import { FavButton, WatchCard, last } from '../components/WatchCard';
import { WATCHES, findWatch } from '../data/watches';
import { askLogin, go } from '../lib/nav';
import { useStore } from '../lib/store';
import { money, pct, tLabel } from '../lib/value';

export function Detail({ id }: { id: string }) {
  const s = useStore(), [open, setOpen] = useState(false), w = findWatch(id);
  if (!w) return <section className="band empty"><h1>Montre introuvable</h1><p>Cette référence n’est pas au catalogue.</p><a className="btn" href="#montres">Voir toutes les montres</a></section>;
  const first = w.points[0], end = w.points[w.points.length - 1];
  const near = WATCHES.filter((x) => x.brand === w.brand && x.id !== w.id).sort((a, b) => Math.abs(Math.log(last(a) / last(w))) - Math.abs(Math.log(last(b) / last(w)))).slice(0, 4);
  const real = w.points.some((p) => p.source);
  return (
    <>
      <section className="band detail">
        <div className="stage big"><WatchArt art={w.art} metal={w.metal} label={`Illustration schématique : ${w.brand} ${w.model}`} /></div>
        <div>
          <p><a className="link" href="#montres">Toutes les montres</a></p>
          <p className="brand">{w.brand}</p>
          <h1>{w.model}</h1>
          <p className="now"><strong>{money(end.v)}</strong><span>{real ? 'Relevé' : 'Estimation'}, {tLabel(end.t)}</span></p>
          <div className="row">
            <button type="button" className="btn" onClick={() => (s.session ? setOpen(true) : askLogin(`montre-${w.id}`))}>Je possède cette montre</button>
            <FavButton w={w} back={`montre-${w.id}`} text />
          </div>
          <dl className="specs">
            <div><dt>Référence</dt><dd>{w.ref}</dd></div>
            <div><dt>Production</dt><dd>{w.from === w.to ? w.from : w.to ? `${w.from} à ${w.to}` : `Depuis ${w.from}`}</dd></div>
            <div><dt>Boîtier</dt><dd>{w.metal}, {w.mm} mm</dd></div>
            <div><dt>Genre</dt><dd>{w.cat}</dd></div>
            {w.launch && <div><dt>Prix public au lancement, environ</dt><dd>{money(w.launch)}</dd></div>}
          </dl>
        </div>
      </section>
      <section className="band">
        <div className="head"><h2>{w.points.length > 1 ? `${pct(end.v / first.v - 1)} depuis ${tLabel(first.t)}` : 'Un seul relevé pour l’instant'}</h2></div>
        <LineChart points={w.points} dots label={`Valeur de la ${w.brand} ${w.model} ${w.ref}`} height={360} />
        <details><summary>Voir les chiffres</summary><table><thead><tr><th>Date</th><th>Valeur</th><th>Variation</th></tr></thead><tbody>{w.points.map((p, i) => <tr key={p.t}><td>{tLabel(p.t)}</td><td>{money(p.v)}</td><td>{i ? pct(p.v / w.points[i - 1].v - 1) : ''}</td></tr>)}</tbody></table></details>
        <p className="hint">{real ? `Source : ${[...new Set(w.points.map((p) => p.source))].join(', ')}.` : 'Ordres de grandeur du marché secondaire, reliés par des droites. Ce ne sont pas des transactions relevées.'} <a href="#methode">Comment lire ces valeurs</a></p>
      </section>
      {near.length > 0 && <section className="band"><div className="head"><h2>Aussi chez {w.brand}</h2></div><div className="grid">{near.map((x) => <WatchCard key={x.id} w={x} back={`montre-${w.id}`} />)}</div></section>}
      {open && <OwnedDialog watch={w} onClose={() => setOpen(false)} onSaved={() => go('coffre')} />}
    </>
  );
}
