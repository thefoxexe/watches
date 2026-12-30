import { useState } from 'react';
import { go, useApp, useHead } from '../lib/app';
import { db, get } from '../lib/db';
import { fame } from '../lib/shelf';
import { Logo } from '../logo';
import { landing } from '../sale';
import { Icon } from '../ui';
import { tr } from '../lib/i18n';

const FIRST = 'rolex omega seiko tudor casio cartier tissot citizen patek-philippe tag-heuer longines breitling audemars-piguet hamilton iwc jaeger-lecoultre grand-seiko oris orient swatch'.split(' ');
const LEAST = 2, HORS = ['horlogerie', 'vintage', 'autres'];
/** Juste après l'inscription : au moins deux marques à suivre, pour un premier fil qui ressemble à la personne. */
export function Brands() {
  const { me, brands, list, attempt, reloadMe } = useApp(), [q, setQ] = useState(''), [on, setOn] = useState<string[]>([]), [busy, setBusy] = useState(false);
  useHead(`${tr('Vos marques')} | 10-10`);
  const s = q.trim().toLowerCase(), all = brands.filter((b) => b.salon && !HORS.includes(b.slug)), top = [...FIRST, ...on].filter((x, i, l) => l.indexOf(x) === i);
  const shown = s ? all.filter((b) => b.name.toLowerCase().includes(s)).sort((a, b) => fame(a.slug) - fame(b.slug)).slice(0, 18) : top.flatMap((x) => all.find((b) => b.slug === x) ?? []), left = LEAST - on.length;
  const flip = (x: string) => setOn((l) => (l.includes(x) ? l.filter((y) => y !== x) : [...l, x]));
  const save = async () => { if (busy) return; setBusy(true); const had = list('brand_follows'), add = on.filter((b) => !had.includes(b)); if (await attempt(async () => { if (add.length) await get(db.from('brand_follows').insert(add.map((brand) => ({ brand })))); await reloadMe(); })) go(landing(me!.handle), true); setBusy(false); };
  return <div className="wrap page pick-b"><h1>{tr('Quelles marques vous plaisent ?')}</h1><p className="lede">{tr('Choisissez-en au moins deux. Vous verrez leurs photos dans votre fil.')}</p>
    <input id="m-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr('Trouver une marque')} aria-label={tr('Trouver une marque')} />
    <ul>{shown.map((b) => <li key={b.slug}><button type="button" aria-pressed={on.includes(b.slug)} onClick={() => flip(b.slug)}><i className="spot"><Logo brand={b.slug} /></i><b>{b.name}</b>{on.includes(b.slug) && <Icon n="check" />}</button></li>)}</ul>
    {!shown.length && <p className="mut">{tr('Aucune marque à ce nom.')}</p>}
    <p className="go-b"><button type="button" className="btn" disabled={left > 0 || busy} onClick={save}>{left > 1 ? tr('Choisissez deux marques') : left === 1 ? tr('Encore une') : tr('Continuer')}</button></p></div>;
}
