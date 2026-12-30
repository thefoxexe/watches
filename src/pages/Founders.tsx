import { A, useApp, useData } from '../lib/app';
import { db, get } from '../lib/db';
import { tr } from '../lib/i18n';

const pad = (n: number) => String(n).padStart(3, '0');
/** Les 100 premiers membres : leurs numéros, un par un, et ce que cela leur donne. Ce qui n'existe pas encore est écrit au futur, sans date. */
export function Founders() {
  const { me } = useApp(), left = useData(() => get<number>(db.rpc('places_left')), []).data, who = useData(() => get<{ num: number; handle: string }[]>(db.from('profiles').select('num,handle').not('num', 'is', null).lte('num', 100)), []).data ?? [];
  const by = new Map(who.map((w) => [w.num, w.handle])), mine = me?.num;
  return <div className="wrap page hundred"><header><h1>{tr('Les 100 fondateurs')}</h1><p>{tr('Les 100 premiers membres de 10-10 ont un numéro. Il est à eux pour toujours.')}</p>
    {mine ? <p className="own-h"><b>{pad(mine)}</b>{tr('C’est le vôtre.')}</p> : !!left && <p className="row"><A className="btn" href={me ? '/publier' : '/compte/inscription'}>{me ? tr('Publier ma première photo') : tr('Prendre mon numéro')}</A><span>{left > 1 ? tr('Il reste {0} places.', left) : tr('Il reste une place.')}</span></p>}</header>
    <ol aria-label={tr('Les numéros')}>{Array.from({ length: 100 }, (_, i) => i + 1).map((n) => { const h = by.get(n); return <li key={n} data-mine={n === mine || undefined}>{h ? <A href={`/m/${h}`}><b>{pad(n)}</b><span>@{h}</span></A> : <b aria-hidden="true">{pad(n)}</b>}</li>; })}</ol>
    <dl><div><dt>{tr('Un numéro à vie')}</dt><dd>{tr('Il s’affiche en doré à côté de votre nom. Il ne sera jamais redonné à quelqu’un d’autre.')}</dd></div><div><dt>{tr('Un groupe privé')}</dt><dd>{tr('Nous l’ouvrirons quand les fondateurs seront assez nombreux. Vos idées y décideront de la suite.')}</dd></div><div><dt>{tr('Comment l’avoir')}</dt><dd>{tr('Créez votre compte, puis publiez une photo de montre dans les 14 jours.')}</dd></div></dl></div>;
}
