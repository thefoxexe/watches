import { useMemo, useState } from 'react';
import { HeroWatch } from '../components/HeroWatch';
import { LineChart } from '../components/LineChart';
import { Credit, Img, WatchImage } from '../components/Photo';
import { Ticker } from '../components/Ticker';
import { OTHER_BRANDS } from '../data/brands';
import { example } from '../data/example';
import { brandPhoto, photoOf, scene } from '../data/photos';
import { BRANDS, REAL_COUNT, WATCHES, findWatch, isReal } from '../data/watches';
import { goBrand } from '../lib/nav';
import { money, pct, portfolioSeries, tLabel } from '../lib/value';

const plainN = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, '\u202f');
const ICONS = ['rolex-116500ln', 'patek-philippe-5711-1a-010', 'audemars-piguet-15202st', 'omega-145-022', 'cartier-wssa0018', 'rolex-126710blro'];

export function Home() {
  const [id, setId] = useState(ICONS[0]);
  const [house, setHouse] = useState(BRANDS[0]);
  const w = findWatch(id)!, shot = photoOf(w);
  const peak = w.points.reduce((a, b) => (b.v > a.v ? b : a)), end = w.points[w.points.length - 1];
  const demo = useMemo(() => example().map((o, i) => ({ ...o, id: String(i) })), []);
  const series = useMemo(() => portfolioSeries(demo), [demo]);
  const now = series[series.length - 1];
  const hero = scene('hero'), vault = scene('vault'), hp = brandPhoto(house);
  return (
    <>
      <section className={hero ? 'cover' : 'cover plain'}>
        {hero ? <Img p={hero} eager className="bg" /> : <HeroWatch />}
        <div className="copy">
          <h1>Ce que vaut le temps</h1>
          <p>La valeur de vos montres, relevée, tracée et suivie dans votre devise.</p>
          <div className="row"><a className="btn light" href="#coffre">Ouvrir mon coffre</a><a className="btn glass" href="#montres">Parcourir les montres</a></div>
        </div>
        {hero && <Credit p={hero} />}
      </section>
      <Ticker />

      <section className="band">
        <div className="head"><h2>Le marché a culminé début 2022. Toutes les montres n’ont pas suivi le même chemin.</h2></div>
        <div className="feature">
          <figure>
            <a href={`#montre-${id}`} aria-label={`Fiche ${w.brand} ${w.model}`}><WatchImage key={id} w={w} /></a>
            {shot && <figcaption><Credit p={shot.p} lead={shot.exact ? 'Photo' : 'Même modèle, autre référence'} /></figcaption>}
          </figure>
          <div className="story">
            <div><p className="brand">{w.brand}</p><h3>{w.model}</h3><p className="ref">{w.ref}</p></div>
            <dl>
              <div><dt>{isReal(w) ? 'Prix relevé' : 'Estimation'}, {tLabel(end.t)}</dt><dd>{money(end.v)}</dd></div>
              <div><dt>Au plus haut, estimation</dt><dd>{money(peak.v)}</dd></div>
              <div><dt>Écart</dt><dd>{peak === end ? 'Au sommet' : pct(end.v / peak.v - 1)}</dd></div>
            </dl>
            <LineChart points={w.points} dots label={`Valeur, ${w.brand} ${w.model}`} height={280} />
          </div>
        </div>
        <div className="picker" role="group" aria-label="Choisir une montre">
          {ICONS.map((i) => { const x = findWatch(i)!; return <button type="button" key={i} aria-pressed={i === id} onClick={() => setId(i)}><span className="thumb"><WatchImage w={x} /></span><span>{x.brand}<b>{x.model.replace(/ «.*/, '')}</b></span></button>; })}
        </div>
      </section>

      <section className="band houses">
        <div className="head"><h2>{plainN(WATCHES.length)} montres, {BRANDS.length + OTHER_BRANDS.length} maisons</h2><p>{REAL_COUNT} références suivent les prix réels demandés par les marchands, relevés chaque mois. D’autres ont une estimation, le reste attend un prix. Votre montre manque ? Ajoutez-la avec sa photo.</p></div>
        <div className="index">
          <ul>{BRANDS.map((b) => <li key={b}><button type="button" onMouseEnter={() => setHouse(b)} onFocus={() => setHouse(b)} onClick={() => goBrand(b)}>{b}<span>{WATCHES.filter((x) => x.brand === b).length}</span></button></li>)}</ul>
          <div className="look" aria-hidden="true">{hp ? <Img key={house} p={hp} /> : <WatchImage key={house} w={WATCHES.find((x) => x.brand === house)!} />}<p>{house}</p></div>
        </div>
        <details className="others"><summary>Voir les {OTHER_BRANDS.length} autres maisons</summary><p>Leurs montres n’ont pas encore de prix : la courbe se construit avec vos estimations.</p><ul>{OTHER_BRANDS.map((b) => <li key={b}><button type="button" className="link" onClick={() => goBrand(b)}>{b} <small>{WATCHES.filter((x) => x.brand === b).length}</small></button></li>)}</ul></details>
      </section>

      <section className="vault showcase">
        {vault && <Img p={vault} className="bg" />}
        <div className="band">
          <div className="head"><h2>Votre collection, comme un patrimoine</h2><p>Chaque montre entre dans la courbe le jour de son achat. Vous voyez ce que vous avez payé, ce que l’ensemble vaut, et l’écart entre les deux.</p></div>
          <div className="demo">
            <div className="total"><p>Collection d’exemple</p><strong>{money(now.v)}</strong><p>{pct(now.v / now.paid - 1)} pour {money(now.paid)} payés</p>
              <ul className="strip">{demo.map((o) => <li key={o.id}><WatchImage w={findWatch(o.watchId)!} /></li>)}</ul>
              <a className="btn light" href="#coffre">Commencer ma collection</a>
            </div>
            <LineChart points={series} zero label="Valeur de la collection d’exemple" height={360} />
          </div>
          {vault && <Credit p={vault} lead="Photo de fond" />}
        </div>
      </section>
    </>
  );
}
