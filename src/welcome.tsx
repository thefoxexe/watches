import { useEffect, useState } from 'react';
import { A, useApp, useData } from './lib/app';
import { db } from './lib/db';
import { useGame } from './lib/game';
import { tr } from './lib/i18n';
import { Icon } from './ui';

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

/** Le temps qui reste au concours, seconde par seconde. */
function Left({ to }: { to: string }) {
  const [, tick] = useState(0), n = Math.max(0, Math.floor((Date.parse(to) - Date.now()) / 1000)), d = Math.floor(n / 86400), two = (x: number) => String(x).padStart(2, '0');
  useEffect(() => { const t = setInterval(() => tick((x) => x + 1), 1000); return () => clearInterval(t); }, []);
  return <time dateTime={to} role="timer" aria-live="off">{d > 0 && `${tr('{0} j', d)} `}{two(Math.floor(n / 3600) % 24)}:{two(Math.floor(n / 60) % 60)}:{two(n % 60)}</time>;
}
/** Le concours : une ligne en haut du fil, avec le temps qui reste. */
export function Win() {
  const g = useGame().data; if (g?.state !== 'ouvert') return null;
  return <A className="win" href="/concours"><img src="/concours/casio-seule.webp" width={260} height={425} alt={tr('Casio à cadran vert et bracelet en acier')} /><b>{tr('Concours en cours')}</b>{g.ends && <Left to={g.ends} />}<Icon n="right" /></A>;
}
