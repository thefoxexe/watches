import { lic } from '../components/Photo';
import { PHOTOS } from '../data/photos';

export function Credits() {
  const list = Object.values(PHOTOS).sort((a, b) => a.title.localeCompare(b.title, 'fr'));
  return (
    <section className="band page">
      <h1>Crédits</h1>
      <p>Les {list.length} photographies viennent de Wikimedia Commons, sous licence libre. Certaines sont chargées directement depuis les serveurs de Wikimedia, qui reçoivent alors votre adresse IP. Elles sont recadrées ou réduites à l’affichage ; les versions sous licence CC BY-SA restent partageables sous la même licence. Merci à leurs auteurs.</p>
      <ul className="credits">{list.map((p) => <li key={p.page}><a href={p.page}>{p.title}</a><span>{p.by || 'Auteur indiqué sur Commons'}</span><span>{p.licurl ? <a href={p.licurl}>{lic(p)}</a> : lic(p)}</span></li>)}</ul>
      <h2>Prix</h2>
      <p>Prix Rolex relevés : <a href="https://github.com/timepiecehunter/used-rolex-prices">Timepiece Hunter</a>, CC BY 4.0. Taux de change : <a href="https://github.com/fawazahmed0/exchange-api">fawazahmed0/exchange-api</a>, CC0.</p>
    </section>
  );
}
