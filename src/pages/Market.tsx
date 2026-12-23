import { useApp, useData } from '../lib/app';
import { db, get } from '../lib/db';
import { Icon } from '../ui';

// Décor : de fausses annonces, floutées et cachées aux lecteurs d'écran. Rien n'est en vente.
const ADS: [string, string, string][] = [['plongee', 'Plongeuse acier, lunette noire', '1 450'], ['saumon', 'Petite seconde, cadran saumon', '890'], ['verte', 'Cadran vert, bracelet acier', '2 100'], ['chronographe', 'Chronographe panda', '3 200'], ['bordeaux', 'Or rose, cadran bordeaux', '1 780'], ['habillee-or', 'Phase de lune, or jaune', '4 650'], ['pilote', 'Montre de pilote, cuir', '640'], ['romaine', 'Chiffres romains, 38 mm', '720'], ['macro-bleue', 'Cadran bleu soleillé', '1 120'], ['macro-or', 'Lunette cannelée, or', '5 900']];
export function Market() {
  const { me, gate, attempt } = useApp(), q = useData(async () => (me ? !!(await get(db.from('market_interest').select('member').maybeSingle())) : false), [me?.id]);
  const flip = () => gate('Créez un compte pour être prévenu') && attempt(async () => { if (q.data) await get(db.from('market_interest').delete().eq('member', me!.id)); else await get(db.from('market_interest').insert({ member: me!.id })); await q.load(); }, q.data ? 'Vous ne serez pas prévenu.' : 'C’est noté.');
  return <section className="market">
    <div className="ads" aria-hidden="true">{[...ADS, ...ADS.slice(4), ...ADS.slice(0, 4)].map(([p, t, n], i) => <div key={i}><img src={`/photos/site/v-${p}.jpg`} alt="" /><b>CHF {n}</b><span>{t}</span><small>Très bon état</small></div>)}</div>
    <div className="soon"><p>Marketplace</p><h1>Stay tuned</h1><h2>Bientôt disponible</h2><p>Acheter et vendre des montres entre passionnés, avec le profil et la collection du vendeur sous les yeux.</p><button type="button" className="btn" aria-pressed={!!q.data} onClick={flip}><Icon n="bell" />{q.data ? 'Vous serez prévenu' : 'Me prévenir à l’ouverture'}</button></div>
  </section>;
}
