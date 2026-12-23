import type { ReactNode } from 'react';
import { useApp, useData, useHead } from '../lib/app';
import { db, get } from '../lib/db';
import { calm } from '../motion';
import { Icon } from '../ui';

// Décor : de fausses annonces, floutées et cachées aux lecteurs d'écran. Rien n'est en vente.
const ADS: [string, string, string][] = [['submariner', 'Plongeuse, lunette noire', '9 400'], ['tissot', 'Chronographe, or rose', '390'], ['speedmaster', 'Chronographe sur cuir', '4 900'], ['datejust-chocolat', 'Cadran chocolat, Jubilé', '11 200'], ['nomos', 'Petite seconde, cadran bleu', '1 650'], ['superocean', 'Chronographe bicolore', '5 300'], ['presage-style60s', 'Trois aiguilles, acier', '420'], ['submariner-or', 'Lunette bleue, acier et or', '13 800'], ['planet-ocean-chrono', 'Chronographe de plongée', '3 600'], ['g-shock-2100', 'Octogonale, tout en noir', '80']];
const Watch = ({ children }: { children: ReactNode }) => <div className="with"><img src="/photos/montres/seiko-skx-v.jpg" alt="" /><div>{children}</div></div>;
/** Le parcours prévu. Les petites vues à droite sont des exemples, pas de vraies annonces. */
const STEPS: [string, string, ReactNode][] = [
  ['On discute', 'Chaque annonce a son chat. L’acheteur pose ses questions, demande une photo du fond ou du bracelet, et voit le profil et la collection du vendeur.', <><span className="said">Bonjour, elle a été révisée quand ?</span><span className="said mine">En mars, j’ai la facture. Je vous l’envoie.</span><span className="said">Parfait. Vous la feriez à 380 ?</span></>],
  ['On se met d’accord', 'L’acheteur prend la montre au prix affiché, ou le vendeur lui crée une offre dans le chat avec le montant convenu. Elle arrive aussitôt chez l’autre.', <><Watch><b>Plongeuse acier</b><br /><small>Offre du vendeur</small></Watch><p className="line-m"><small>Prix convenu</small><b>CHF 380</b></p><span className="fake">Accepter et payer</span></>],
  ['L’acheteur paie', 'Le paiement par carte bancaire s’ouvre au montant exact, frais compris. Dès que c’est réglé, les deux voient que le paiement est validé.', <><p className="line-m"><small>Prix convenu</small><span>CHF 380</span></p><p className="line-m"><small>Paiement sécurisé, 5 %</small><span>CHF 19</span></p><p className="line-m"><small>Total</small><b>CHF 399</b></p><p className="ok"><Icon n="check" />Paiement validé</p></>],
  ['L’argent attend, la montre part', 'Le vendeur voit la somme en attente, l’adresse de livraison et le nombre de jours qu’il lui reste pour envoyer le colis avec un suivi. Passé ce délai, l’acheteur est remboursé.', <><p className="line-m"><small>En attente</small><b>CHF 380</b></p><p className="line-m"><span>À envoyer</span><small>Encore 4 jours</small></p><p className="way"><i data-on="true" /><i data-on="true" /><i /><i /></p></>],
  ['La montre arrive', 'L’acheteur ouvre le colis, compare avec l’annonce et valide la réception. S’il oublie, elle est validée d’office quelques jours après la livraison.', <><Watch><b>Colis livré</b><br /><small>Tout est conforme à l’annonce ?</small></Watch><span className="fake">Valider la réception</span><p className="way"><i data-on="true" /><i data-on="true" /><i data-on="true" /><i /></p></>],
  ['Le vendeur est payé', 'Le virement part tout seul vers son compte bancaire. Pas de portefeuille à vider, pas de demande à faire : il suit simplement son arrivée.', <><p className="ok"><Icon n="check" />Vente terminée</p><p className="line-m"><small>En route vers votre compte</small><b>CHF 380</b></p><small>Moins les frais de paiement</small><p className="way"><i data-on="true" /><i data-on="true" /><i data-on="true" /><i data-on="true" /></p></>],
];
export function Market() {
  const { me, gate, attempt } = useApp(), q = useData(async () => (me ? !!(await get(db.from('market_interest').select('member').maybeSingle())) : false), [me?.id]);
  const flip = () => gate('Créez un compte pour être prévenu') && attempt(async () => { if (q.data) await get(db.from('market_interest').delete().eq('member', me!.id)); else await get(db.from('market_interest').insert({ member: me!.id })); await q.load(); }, q.data ? 'Vous ne serez pas prévenu.' : 'C’est noté.');
  const bell = <button type="button" className="btn" aria-pressed={!!q.data} onClick={flip}><Icon n="bell" />{q.data ? 'Vous serez prévenu' : 'Me prévenir à l’ouverture'}</button>;
  useHead('Marketplace de montres entre passionnés | 10-10', 'Bientôt sur 10-10 : acheter et vendre des montres entre passionnés, avec un chat, des offres et un paiement gardé jusqu’à la réception.');
  return <><section className="market">
    <div className="ads" aria-hidden="true">{[...ADS, ...ADS.slice(4), ...ADS.slice(0, 4)].map(([p, t, n], i) => <div key={i}><img src={`/photos/montres/${p}-v.jpg`} alt="" /><b>CHF {n}</b><span>{t}</span><small>Très bon état</small></div>)}</div>
    <div className="soon"><p>Marketplace</p><h1>Stay tuned</h1><h2>Bientôt disponible</h2><p>Acheter et vendre des montres entre passionnés, avec le profil et la collection du vendeur sous les yeux.</p><p className="row">{bell}<button type="button" className="btn line" onClick={() => document.getElementById('plan')?.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth' })}><Icon n="down" />En voir plus</button></p></div>
  </section>
  <section id="plan" className="wrap plan"><h2>Payé quand la montre est là.</h2><p className="lede">Voici ce que nous préparons. L’acheteur paie tout de suite, le vendeur touche l’argent une fois la montre reçue et vérifiée. Personne n’a à faire confiance à l’aveugle.</p>
    <ol>{STEPS.map(([h, t, view], i) => <li key={h}><div><span className="when">{i + 1}</span><h3>{h}</h3><p>{t}</p></div><div className="mini" aria-hidden="true">{view}</div></li>)}</ol>
    <aside><div><h3>Les frais</h3><p>L’acheteur paie 5 % en plus du prix : c’est ce qui garde l’argent à l’abri jusqu’à la réception. Les frais de paiement par carte sont déduits du virement au vendeur. Mettre une annonce en ligne ne coûte rien.</p></div>
      <div><h3>Les membres réguliers</h3><p>Après 10 transactions réussies, achats et ventes confondus, vous payez 2 % au lieu de 5 % sur vos achats. Elles comptent à partir de CHF 100, avec des membres différents et sans litige.</p></div>
      <div><h3>Un problème</h3><p>Colis perdu, montre différente de l’annonce : l’acheteur le signale au lieu de valider, et l’argent reste bloqué le temps de régler la situation.</p></div>
      <div><h3>Et maintenant ?</h3><p>Rien n’est encore en vente. Les délais exacts seront publiés à l’ouverture, et certains détails peuvent changer d’ici là.</p></div></aside>
    <p className="row">{bell}</p></section></>;
}
