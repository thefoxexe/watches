import { useState } from 'react';
import { A, go, useApp, useHead } from '../lib/app';
import { mark, tr } from '../lib/i18n';
import { soon, ten } from '../lib/ten';
import { Dial, Week } from '../ritual';
import { Icon } from '../ui';

const WRISTS = ['orient', 'jaeger', 'seiko-5', 'datejust', 'panthere', 'seamaster-cuir'];
const RULES = [
  [mark('10 h 10'), mark('L’alerte'), mark('Tout le monde la reçoit à 10 h 10, à l’heure de son pays.')],
  [mark('5 min'), mark('La photo'), mark('Vous photographiez la montre que vous portez, sur le moment. Pas d’import depuis la galerie.')],
  [mark('10 h 16'), mark('Le retard'), mark('Après 10 h 15, ça compte encore, mais votre retard s’affiche sur la photo.')],
  [mark('+1'), mark('La flamme'), mark('Une par jour de suite, affichée sur votre profil. Un joker par semaine couvre un oubli.')],
  [mark('Demain'), mark('La remise à zéro'), mark('Au 10 h 10 suivant, toutes les photos disparaissent et on recommence.')],
] as const;
/** Le concept, à toucher : tant qu'on n'a pas montré la sienne, les autres restent floues. */
export function TenPage() {
  const { me } = useApp(), [mine, setMine] = useState(false), wait = soon(), t = ten();
  useHead(tr('Le 10-10 : chaque jour à 10 h 10, montrez votre montre | 10-10'), tr('Chaque jour à 10 h 10, cinq minutes pour montrer la montre que vous portez.'));
  const act = <button type="button" className="btn" onClick={() => go(me ? wait ? '/compte/notifications' : '/now' : '/compte/inscription')}>{me ? wait ? tr('Activer l’alerte de 10 h 10') : tr('Faire mon 10-10') : tr('Rejoindre gratuitement')}</button>;
  return <div className="wrap page ten-p">
    <header><Dial size={260} left={!wait && t.left ? t.left : undefined} /><div><h1>{tr('Le 10-10')}</h1><p className="lede">{tr('Chaque jour à 10 h 10, cinq minutes pour montrer la montre que vous portez.')}</p>{wait && <p className="gold">{tr('Le premier a lieu le 1er janvier.')}</p>}<p className="row">{act}</p></div></header>
    <section className="try-t"><div><h2>{mine ? tr('Et voilà celles des autres.') : tr('Montrez la vôtre, voyez celles des autres.')}</h2><p>{mine ? tr('Elles restent visibles jusqu’au prochain 10 h 10.') : tr('Sans votre photo du jour, celles des autres restent floues.')}</p><button type="button" className="btn line" aria-pressed={mine} onClick={() => setMine(!mine)}>{mine ? tr('Recommencer') : tr('Essayer')}</button></div>
      <ul data-open={mine}>{WRISTS.map((w, i) => <li key={w} style={{ transitionDelay: `${i * 45}ms` }}><img src={`/photos/site/poignet-${w}.jpg`} alt="" loading="lazy" /><Icon n="lock" /></li>)}</ul></section>
    <section><h2>{tr('Comment ça se passe')}</h2><ol className="rules-t">{RULES.map(([k, h, p]) => <li key={h}><b>{tr(k)}</b><div><h3>{tr(h)}</h3><p>{tr(p)}</p>{k === '+1' && <Week n={5} />}</div></li>)}</ol></section>
    <section className="why-t"><h2>{tr('Pourquoi 10 h 10 ?')}</h2><p>{tr('Regardez les photos de montres dans les vitrines et les publicités : presque toutes marquent 10 h 10. Les aiguilles forment un sourire et encadrent le nom de la marque. C’est l’heure des montres, c’est devenu notre rendez-vous.')}</p><p className="row">{act}{!me && <A className="btn line" href="/comment-ca-marche">{tr('Découvrir le site')}</A>}</p></section>
  </div>;
}
