import { useMemo, useState } from 'react';
import { HeroWatch } from '../components/HeroWatch';
import { LineChart } from '../components/LineChart';
import { WatchArt } from '../components/WatchArt';
import { BRANDS, REAL_COUNT, WATCHES, findWatch } from '../data/watches';
import { OTHER_BRANDS } from '../data/brands';
import { example } from '../data/example';
import { goBrand } from '../lib/nav';
import { money, pct, portfolioSeries, tLabel } from '../lib/value';

const ICONS = ['rolex-116500ln', 'patek-philippe-5711-1a-010', 'audemars-piguet-15202st', 'omega-145-022', 'cartier-wgta0011', 'f-p-journe-cb'];

export function Home() {
  const [id, setId] = useState(ICONS[1]);
  const w = findWatch(id)!;
  const peak = w.points.reduce((a, b) => (b.v > a.v ? b : a)), end = w.points[w.points.length - 1];
  const demo = useMemo(() => example().map((o, i) => ({ ...o, id: String(i) })), []);
  const series = useMemo(() => portfolioSeries(demo), [demo]);
  const now = series[series.length - 1];
  return (
    <>
      <section className="hero band">
        <div className="copy">
          <h1>La valeur de vos montres, année après année</h1>
          <p>Retrouvez vos références, inscrivez ce que vous les avez payées et suivez l’évolution de votre collection, dans votre devise.</p>
          <div className="row"><a className="btn" href="#coffre">Ouvrir mon coffre</a><a className="btn ghost" href="#montres">Parcourir les montres</a></div>
        </div>
        <HeroWatch />
      </section>

      <section className="band">
        <div className="head"><h2>Le marché a culminé début 2022. Toutes les montres n’ont pas suivi le même chemin.</h2></div>
        <div className="picker" role="group" aria-label="Choisir une montre">
          {ICONS.map((i) => { const x = findWatch(i)!; return <button type="button" key={i} aria-pressed={i === id} onClick={() => setId(i)}><WatchArt art={x.art} metal={x.metal} /><span>{x.brand}<b>{x.model.replace(/ «.*/, '')}</b></span></button>; })}
        </div>
        <div className="story">
          <dl>
            <div><dt>{tLabel(end.t)}</dt><dd>{money(end.v)}</dd></div>
            <div><dt>Au plus haut</dt><dd>{money(peak.v)}</dd></div>
            <div><dt>Écart depuis le sommet</dt><dd>{peak === end ? 'Au sommet' : pct(end.v / peak.v - 1)}</dd></div>
            <a className="link" href={`#montre-${id}`}>Fiche de la {w.ref}</a>
          </dl>
          <div><LineChart points={w.points} dots label={`Valeur estimée, ${w.brand} ${w.model}`} /><p className="hint">Ordres de grandeur du marché secondaire, pas des transactions relevées. <a href="#methode">Comment lire ces valeurs</a></p></div>
        </div>
      </section>

      <section className="band houses">
        <div className="head"><h2>{WATCHES.length} références, {BRANDS.length} maisons</h2><p>{REAL_COUNT} références suivent les prix réels demandés par les marchands, relevés chaque mois. Une montre manque ? Ajoutez-la vous-même, avec sa photo.</p></div>
        <ul>{BRANDS.map((b) => <li key={b}><button type="button" onClick={() => goBrand(b)}>{b}<span>{WATCHES.filter((x) => x.brand === b).length}</span></button></li>)}</ul>
        <p className="others"><b>Et aussi, pour vos propres ajouts :</b> {OTHER_BRANDS.join(', ')}.</p>
      </section>

      <section className="band vault">
        <div className="head"><h2>Votre collection, comme un patrimoine</h2><p>Chaque montre entre dans la courbe le jour de son achat. Vous voyez ce que vous avez payé, ce que l’ensemble vaut, et l’écart entre les deux.</p></div>
        <div className="demo">
          <div className="total"><p>Collection d’exemple</p><strong>{money(now.v)}</strong><p>{pct(now.v / now.paid - 1)} pour {money(now.paid)} payés</p>
            <div className="strip">{demo.map((o) => { const x = findWatch(o.watchId)!; return <WatchArt key={o.id} art={x.art} metal={x.metal} />; })}</div>
          </div>
          <LineChart points={series} zero label="Valeur de la collection d’exemple" height={340} />
        </div>
        <a className="btn light" href="#coffre">Commencer ma collection</a>
      </section>
    </>
  );
}
