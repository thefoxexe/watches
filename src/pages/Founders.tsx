import { A, useApp, useData } from '../lib/app';
import { db, get } from '../lib/db';
import { Film } from '../film';
import { tr } from '../lib/i18n';

/** Ce que reçoivent les 100 premiers membres. Ce qui n'existe pas encore est écrit au futur, sans date. */
export function Founders() {
  const { me } = useApp(), left = useData(() => get<number>(db.rpc('places_left')), []).data;
  // En haut et en bas : qui arrive d'une publicité doit voir le bouton sans faire défiler.
  const go = <>{left !== undefined && <p><b>{left > 1 ? tr('Il reste {0} places.', left) : left === 1 ? tr('Il reste une place.') : tr('Les 100 places sont prises.')}</b></p>}
    {!me?.num && !!left && <p className="row"><A className="btn" href={me ? '/publier' : '/compte/inscription'}>{me ? tr('Publier ma première photo') : tr('Prendre mon numéro')}</A></p>}</>;
  return <div className="wrap page narrow prose airy"><Film n="fond" className="short" /><h1>{tr('Les 100 fondateurs')}</h1><p>{tr('Les 100 premiers membres lancent 10-10 avec nous. Voici ce qu’ils y gagnent.')}</p>{go}
    <h2>{tr('Un numéro à vie')}</h2><p>{tr('Il s’affiche en doré à côté de votre nom. Il ne change plus et ne sera jamais redonné à quelqu’un d’autre.')}</p>
    <h2>{tr('La marketplace avant les autres')}</h2><p>{tr('Le jour de l’ouverture, les fondateurs entrent en premier, pour acheter comme pour vendre.')}</p>
    <h2>{tr('Un groupe rien que pour eux')}</h2><p>{tr('Quand les fondateurs seront assez nombreux, nous ouvrirons un groupe privé. On s’y entraidera entre passionnés, et vos idées y décideront de la suite de 10-10.')}</p>
    <h2>{tr('Comment en faire partie')}</h2><p>{tr('Créez votre compte : votre numéro est réservé. Publiez une photo de montre dans les 14 jours, et il est à vous. Sinon, la place revient à quelqu’un d’autre.')}</p>
    {go}</div>;
}
