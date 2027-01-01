import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { A, go, useApp, useData } from './lib/app';
import { db, get } from './lib/db';
import { useGame, willPlay } from './lib/game';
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

/** Le temps qui reste au concours, seconde par seconde. */
function Left({ to }: { to: string }) {
  const [, tick] = useState(0), n = Math.max(0, Math.floor((Date.parse(to) - Date.now()) / 1000)), d = Math.floor(n / 86400), two = (x: number) => String(x).padStart(2, '0');
  useEffect(() => { const t = setInterval(() => tick((x) => x + 1), 1000); return () => clearInterval(t); }, []);
  return <time dateTime={to} role="timer" aria-live="off">{d > 0 && `${tr('{0} j', d)} `}{two(Math.floor(n / 3600) % 24)}:{two(Math.floor(n / 60) % 60)}:{two(n % 60)}</time>;
}
const SEEN = 'concours-vu', DAY = 864e5;
/** Le concours, sur l'accueil : une fenêtre au centre, une fois par jour au plus, puis un rappel en haut du fil. Qui participe garde le rappel, pour inviter ses amis. */
export function Win() {
  const { me } = useApp(), g = useGame().data, on = g?.state === 'ouvert', ref = useRef<HTMLDialogElement>(null), [open, setOpen] = useState(false);
  useEffect(() => {
    if (!on || g.mine) return;
    try { if (Date.now() - +(localStorage.getItem(SEEN) ?? 0) < DAY) return; } catch { return; }
    const t = setTimeout(() => { if (!document.querySelector('dialog[open]')) setOpen(true); }, 900); return () => clearTimeout(t);
  }, [on, !!g?.mine]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (open) { ref.current?.showModal(); ref.current?.focus(); try { localStorage.setItem(SEEN, String(Date.now())); } catch { /* navigation privée */ } } }, [open]);
  if (!on) return null;
  const play = () => { ref.current?.close(); if (me) return go('/concours'); willPlay(); go('/compte/inscription'); };
  return <><A className="win" href="/concours"><img src="/concours/casio-seule.webp" width={260} height={425} alt={tr('Casio à cadran vert et bracelet en acier')} /><b>{tr('Concours en cours')}</b>{g.ends && <Left to={g.ends} />}<Icon n="right" /></A>
    {open && createPortal(<dialog ref={ref} className="pop-g" tabIndex={-1} aria-labelledby="pop-t" onClose={() => setOpen(false)} onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}><button type="button" className="shut-x" onClick={() => ref.current?.close()} aria-label={tr('Fermer')}><Icon n="x" /></button>
      <img src="/concours/casio-3d.webp" width={900} height={900} alt={tr('Casio à cadran vert et bracelet en acier')} /><div><h2 id="pop-t">{tr('Gagnez cette montre')}</h2><p>{tr('Postez une photo de la vôtre et invitez vos amis : plus ils sont nombreux, plus vous avez de chances.')}</p><button type="button" className="btn" onClick={play}>{tr('Je participe')}</button><small>{g.posted > 1 ? tr('{0} comptes ont déjà posté leur montre', g.posted) : tr('Gratuit, en une minute.')}</small></div></dialog>, document.body)}</>;
}
