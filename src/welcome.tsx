import { useState } from 'react';
import { A, useApp, useData } from './lib/app';
import { db, get } from './lib/db';
import { useGame } from './lib/game';
import { tr } from './lib/i18n';
import { Icon } from './ui';

/** En haut du fil, pour qui n'a pas de compte : ce qu'est le site et un seul geste. Les photos des membres suivent aussitôt. */
export function Welcome() {
  const left = useData(() => get<number>(db.rpc('places_left')), []).data;
  return <section className="welcome"><h2>{tr('Le réseau social des passionnés de montres.')}</h2><p>{tr('Montrez la vôtre et découvrez celles des autres.')}</p>
    <A className="btn" href="/compte/inscription">{tr('Rejoindre gratuitement')}</A>
    <p className="under-btn">{!!left && left > 1 && <A href="/fondateurs">{tr('Encore {0} numéros de fondateur', left)}</A>}<A href="/comment-ca-marche">{tr('Comment ça marche')}</A></p></section>;
}

const KEY = 'depart-vu';
/** Les trois premiers gestes d'un nouveau membre. La liste s'en va quand ils sont faits, ou quand on la ferme. */
export function Start({ people }: { people: () => void }) {
  const { me, list } = useApp(), [gone, setGone] = useState(() => { try { return !!localStorage.getItem(KEY); } catch { return false; } });
  const n = useData(async () => (me && !gone ? (await db.from('watches').select('id', { count: 'exact', head: true }).eq('owner', me.id)).count ?? 0 : 0), [me?.id]).data;
  if (!me || gone || n === undefined) return null;
  const steps = [{ ok: me.posts > 0, t: tr('Publiez une photo de votre montre'), href: '/publier' }, { ok: n > 0, t: tr('Ajoutez une montre à votre collection'), href: `/m/${me.handle}` }, { ok: list('follows').length > 1, t: tr('Suivez deux membres'), run: people }], left = steps.filter((s) => !s.ok).length;
  if (!left) return null;
  const shut = () => { setGone(true); try { localStorage.setItem(KEY, '1'); } catch { /* navigation privée */ } };
  return <section className="start"><header><h2>{tr('Pour commencer')}</h2><button type="button" className="shut-x" onClick={shut} aria-label={tr('Fermer')}><Icon n="x" /></button></header>
    <ol>{steps.map((s) => <li key={s.t} data-ok={s.ok}>{s.run && !s.ok ? <button type="button" onClick={s.run}><i /><span>{s.t}</span><Icon n="right" /></button> : <A href={s.href ?? '/'}><i>{s.ok && <Icon n="check" />}</i><span>{s.t}</span>{!s.ok && <Icon n="right" />}</A>}</li>)}</ol></section>;
}

/** En haut du fil, pendant le concours seulement, jusqu'à ce que la personne participe. */
export function Win() {
  const g = useGame().data; if (g?.state !== 'ouvert' || g.mine) return null;
  return <A className="win" href="/concours"><img src="/concours/casio-cuir.webp" width={830} height={630} alt="" /><span><b>{tr('Gagnez cette montre')}</b><small>{tr('Postez une photo de la vôtre. C’est gratuit.')}</small></span><Icon n="right" /></A>;
}
