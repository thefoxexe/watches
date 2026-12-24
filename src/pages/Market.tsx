import type { ReactNode } from 'react';
import { useApp, useData, useHead } from '../lib/app';
import { db, get } from '../lib/db';
import { calm } from '../motion';
import { Icon } from '../ui';
import { tr, mark } from '../lib/i18n';

// Décor : de fausses annonces, floutées et cachées aux lecteurs d'écran. Rien n'est en vente.
const ADS: [string, string, string][] = [['submariner', mark('Plongeuse, lunette noire'), '9 400'], ['tissot', mark('Chronographe, or rose'), '390'], ['speedmaster', mark('Chronographe sur cuir'), '4 900'], ['datejust-chocolat', mark('Cadran chocolat, Jubilé'), '11 200'], ['nomos', mark('Petite seconde, cadran bleu'), '1 650'], ['superocean', mark('Chronographe bicolore'), '5 300'], ['presage-style60s', mark('Trois aiguilles, acier'), '420'], ['submariner-or', mark('Lunette bleue, acier et or'), '13 800'], ['planet-ocean-chrono', mark('Chronographe de plongée'), '3 600'], ['g-shock-2100', mark('Octogonale, tout en noir'), '80']];
const Watch = ({ children }: { children: ReactNode }) => <div className="with"><img src="/photos/montres/seiko-skx-v.jpg" alt="" /><div>{children}</div></div>;
/** Le parcours prévu. Les petites vues à droite sont des exemples, pas de vraies annonces. */
const steps = (): [string, string, ReactNode][] => [
  [tr('On discute'), tr('Chaque annonce a son chat. L’acheteur pose ses questions, demande une photo du fond ou du bracelet, et voit le profil et la collection du vendeur.'), <><span className="said">{tr('Bonjour, elle a été révisée quand ?')}</span><span className="said mine">{tr('En mars, j’ai la facture. Je vous l’envoie.')}</span><span className="said">{tr('Parfait. Vous la feriez à 380 ?')}</span></>],
  [tr('On se met d’accord'), tr('L’acheteur prend la montre au prix affiché, ou le vendeur lui crée une offre dans le chat avec le montant convenu. Elle arrive aussitôt chez l’autre.'), <><Watch><b>{tr('Plongeuse acier')}</b><br /><small>{tr('Offre du vendeur')}</small></Watch><p className="line-m"><small>{tr('Prix convenu')}</small><b>{tr('CHF 380')}</b></p><span className="fake">{tr('Accepter et payer')}</span></>],
  [tr('L’acheteur paie'), tr('Le paiement par carte bancaire s’ouvre au montant exact, frais compris. Dès que c’est réglé, les deux voient que le paiement est validé.'), <><p className="line-m"><small>{tr('Prix convenu')}</small><span>{tr('CHF 380')}</span></p><p className="line-m"><small>{tr('Paiement sécurisé, 5 %')}</small><span>{tr('CHF 19')}</span></p><p className="line-m"><small>{tr('Total')}</small><b>{tr('CHF 399')}</b></p><p className="ok"><Icon n="check" />{tr('Paiement validé')}</p></>],
  [tr('L’argent attend, la montre part'), tr('Le vendeur voit la somme en attente, l’adresse de livraison et le nombre de jours qu’il lui reste pour envoyer le colis avec un suivi. Passé ce délai, l’acheteur est remboursé.'), <><p className="line-m"><small>{tr('En attente')}</small><b>{tr('CHF 380')}</b></p><p className="line-m"><span>{tr('À envoyer')}</span><small>{tr('Encore 4 jours')}</small></p><p className="way"><i data-on="true" /><i data-on="true" /><i /><i /></p></>],
  [tr('La montre arrive'), tr('L’acheteur ouvre le colis, compare avec l’annonce et valide la réception. S’il oublie, elle est validée d’office quelques jours après la livraison.'), <><Watch><b>{tr('Colis livré')}</b><br /><small>{tr('Tout est conforme à l’annonce ?')}</small></Watch><span className="fake">{tr('Valider la réception')}</span><p className="way"><i data-on="true" /><i data-on="true" /><i data-on="true" /><i /></p></>],
  [tr('Le vendeur est payé'), tr('Le virement part tout seul vers son compte bancaire. Pas de portefeuille à vider, pas de demande à faire : il suit simplement son arrivée.'), <><p className="ok"><Icon n="check" />{tr('Vente terminée')}</p><p className="line-m"><small>{tr('En route vers votre compte')}</small><b>{tr('CHF 380')}</b></p><small>{tr('Moins les frais de paiement')}</small><p className="way"><i data-on="true" /><i data-on="true" /><i data-on="true" /><i data-on="true" /></p></>],
];
export function Market() {
  const { me, gate, attempt } = useApp(), q = useData(async () => (me ? !!(await get(db.from('market_interest').select('member').maybeSingle())) : false), [me?.id]);
  const flip = () => gate(tr('Créez un compte pour être prévenu')) && attempt(async () => { if (q.data) await get(db.from('market_interest').delete().eq('member', me!.id)); else await get(db.from('market_interest').insert({ member: me!.id })); await q.load(); }, q.data ? tr('Vous ne serez pas prévenu.') : tr('C’est noté.'));
  const bell = <button type="button" className="btn" aria-pressed={!!q.data} onClick={flip}><Icon n="bell" />{q.data ? tr('Vous serez prévenu') : tr('Me prévenir à l’ouverture')}</button>;
  useHead(tr('Marketplace de montres entre passionnés | 10-10'), tr('Bientôt sur 10-10 : acheter et vendre des montres entre passionnés, avec un chat, des offres et un paiement gardé jusqu’à la réception.'));
  return <><section className="market">
    <div className="ads" aria-hidden="true">{[...ADS, ...ADS.slice(4), ...ADS.slice(0, 4)].map(([p, t, n], i) => <div key={i}><img src={`/photos/montres/${p}-v.jpg`} alt="" /><b>{tr('CHF {0}', n)}</b><span>{tr(t)}</span><small>{tr('Très bon état')}</small></div>)}</div>
    <div className="soon"><p>{tr('Marketplace')}</p><h1>{tr('Stay tuned')}</h1><h2>{tr('Bientôt disponible')}</h2><p>{tr('Acheter et vendre des montres entre passionnés, avec le profil et la collection du vendeur sous les yeux.')}</p><p className="row">{bell}<button type="button" className="btn line" onClick={() => document.getElementById('plan')?.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth' })}><Icon n="down" />{tr('En voir plus')}</button></p></div>
  </section>
  <section id="plan" className="wrap plan"><h2>{tr('Payé quand la montre est là.')}</h2><p className="lede">{tr('Voici ce que nous préparons. L’acheteur paie tout de suite, le vendeur touche l’argent une fois la montre reçue et vérifiée. Personne n’a à faire confiance à l’aveugle.')}</p>
    <ol>{steps().map(([h, t, view], i) => <li key={h}><div><span className="when">{i + 1}</span><h3>{h}</h3><p>{t}</p></div><div className="mini" aria-hidden="true">{view}</div></li>)}</ol>
    <aside><div><h3>{tr('Les frais')}</h3><p>{tr('L’acheteur paie 5 % en plus du prix : c’est ce qui garde l’argent à l’abri jusqu’à la réception. Les frais de paiement par carte sont déduits du virement au vendeur. Mettre une annonce en ligne ne coûte rien.')}</p></div>
      <div><h3>{tr('Les membres réguliers')}</h3><p>{tr('Après 10 transactions réussies, achats et ventes confondus, vous payez 2 % au lieu de 5 % sur vos achats. Elles comptent à partir de CHF 100, avec des membres différents et sans litige.')}</p></div>
      <div><h3>{tr('Les membres fondateurs')}</h3><p>{tr('Les 100 premiers membres de 10-10 y entreront avant tout le monde, le jour de l’ouverture.')}</p></div>
      <div><h3>{tr('Un problème')}</h3><p>{tr('Colis perdu, montre différente de l’annonce : l’acheteur le signale au lieu de valider, et l’argent reste bloqué le temps de régler la situation.')}</p></div>
      <div><h3>{tr('Et maintenant ?')}</h3><p>{tr('Rien n’est encore en vente. Les délais exacts seront publiés à l’ouverture, et certains détails peuvent changer d’ici là.')}</p></div></aside>
    <p className="row">{bell}</p></section></>;
}
