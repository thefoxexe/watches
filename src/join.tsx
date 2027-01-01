import { useEffect, useState } from 'react';
import { A, useApp, usePath } from './lib/app';
import { tr } from './lib/i18n';
import { Icon } from './ui';

/** Dans la page, pour qui n'a pas de compte : une raison de venir, liée à ce qu'on vient de lire. */
export function Invite({ title, text }: { title?: string; text?: string }) {
  const { me, ready } = useApp(); if (me || !ready) return null;
  return <aside className="call"><b>{title ?? tr('Et vous, vous portez quoi ?')}</b><p>{text ?? tr('Montrez votre montre et trouvez ceux qui ont la même. C’est gratuit et ça prend une minute.')}</p><A className="btn" href="/compte/inscription">{tr('Rejoindre gratuitement')}</A></aside>;
}
const KEY = 'invite-fermee', shut = () => { try { return !!sessionStorage.getItem(KEY); } catch { return false; } };
const QUIET = /^\/(compte|comptes|publier|now|activite|moderation|statistiques|desabonner|charte|confidentialite|credits|fondateurs|concours|le-10-10|marketplace)(\/|$)/;
/** La petite barre du bas : sur l'accueil elle est là dès l'arrivée, ailleurs elle attend qu'on ait commencé à lire. Elle s'efface devant une autre invitation, et une fermeture vaut pour toute la visite. */
export function Stick() {
  const { me, ready, brandName } = useApp(), path = usePath(), [off, setOff] = useState(shut), [on, setOn] = useState(false), idle = off || !!me || !ready || QUIET.test(path);
  useEffect(() => {
    setOn(false); if (idle) return; let t = 0;
    const look = () => { t = 0; setOn((path === '/' || scrollY > 420) && ![...document.querySelectorAll('.call, .write')].some((e) => { const r = e.getBoundingClientRect(); return r.top < innerHeight - 60 && r.bottom > 60; })); };
    const f = () => { t ||= requestAnimationFrame(look); }; addEventListener('scroll', f, { passive: true }); const first = setTimeout(f, 700); return () => { clearTimeout(first); removeEventListener('scroll', f); cancelAnimationFrame(t); };
  }, [path, idle]);
  if (idle || !on) return null;
  const [, a, b] = path.split('/'), [title, text] = a === 'modele' || a === 'montre' ? [tr('Vous avez cette montre ?'), tr('Retrouvez ceux qui la portent.')] : a === 'salons' && b ? [tr('Vous portez une {0} ?', brandName(b)), tr('Montrez-la aux passionnés.')]
    : a === 'm' ? [tr('Suivez @{0}', b), tr('Et montrez vos montres.')] : a === 'photo' ? [tr('Elle vous plaît ?'), tr('Aimez, commentez, montrez la vôtre.')] : a === 'sujet' || a === 'salons' ? [tr('Vous avez un avis ?'), tr('Des passionnés vous lisent.')]
    : [tr('Vous portez quoi aujourd’hui ?'), tr('Entre passionnés de montres.')];
  return <aside className="stick" aria-label={tr('Rejoindre 10-10')}><img src="/marque/aiguilles.webp" width={44} height={18} alt="" /><p><b>{title}</b><small>{text}</small></p><A className="btn" href="/compte/inscription">{tr('Rejoindre')}</A><button type="button" aria-label={tr('Fermer')} onClick={() => { setOff(true); try { sessionStorage.setItem(KEY, '1'); } catch { /* navigation privée */ } }}><Icon n="x" /></button></aside>;
}
