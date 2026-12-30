import { useEffect, useRef, useState } from 'react';
import { go, useApp, useHead } from '../lib/app';
import { db, get } from '../lib/db';
import { locale, mark, tr } from '../lib/i18n';
import { days, clock, soon } from '../lib/ten';
import { Dial, Week } from '../ritual';
import { Icon } from '../ui';

const WRISTS = ['orient', 'jaeger', 'seiko-5', 'datejust', 'panthere', 'seamaster-cuir'];
const STEPS = [
  [mark('10 h 10. L’alerte sonne.'), mark('Tout le monde la reçoit à 10 h 10, à l’heure de son pays.')],
  [mark('Cinq minutes pour la photo.'), mark('La montre que vous portez, prise sur le moment. Après 10 h 15, votre retard s’affiche.')],
  [mark('Vous découvrez celles des autres.'), mark('Sans votre photo du jour, elles restent floues.')],
  [mark('Une flamme de plus.'), mark('Une par jour de suite, affichée sur votre profil. Un joker par semaine couvre un oubli.')],
] as const;
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Un plan 3D joué une fois quand il arrive à l'écran, puis arrêté sur 10 h 10. */
function Shot({ n, w, h, className }: { n: string; w: number; h: number; className?: string }) {
  const v = useRef<HTMLVideoElement>(null), [still] = useState(calm);
  useEffect(() => { const el = v.current; if (!el) return; const o = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; o.disconnect(); el.play().catch(() => {}); }, { threshold: .35 }); o.observe(el); return () => o.disconnect(); }, []);
  return still ? <img className={className} src={`/film/${n}.webp`} width={w} height={h} alt="" /> : <video ref={v} className={className} src={`/film/${n}.mp4`} width={w} height={h} muted playsInline preload="auto" aria-hidden="true" tabIndex={-1} />;
}
/** Le téléphone, à l'échelle : l'écran verrouillé et sa notification, l'appareil photo, les autres, la flamme. */
function Phone({ at }: { at: number }) {
  const [left, setLeft] = useState(3e5);
  useEffect(() => { if (at !== 1) return; setLeft(3e5); const t = setInterval(() => setLeft((n) => n - 1000), 700); return () => clearInterval(t); }, [at]);
  return <div className="phone-t" data-at={at} aria-hidden="true"><div><p className="bar-t"><span>10:10</span><svg viewBox="0 0 60 14" width="60" height="14" fill="currentColor"><rect y="8" width="3" height="4" rx="1" /><rect x="4.500" y="6" width="3" height="6" rx="1" /><rect x="9" y="3.500" width="3" height="8.500" rx="1" /><rect x="13.500" y="1" width="3" height="11" rx="1" /><path d="M28 3c2.300 0 4.400.900 6 2.400l1.100-1.200A10.300 10.300 0 0 0 28 1.400c-2.700 0-5.200 1-7.100 2.800L22 5.400A8.700 8.700 0 0 1 28 3zm0 3.700c1.300 0 2.500.500 3.400 1.300l1.100-1.200a6.700 6.700 0 0 0-9 0L24.600 8c.900-.800 2.100-1.300 3.400-1.300zm0 3.500-1.900 1.500L28 13l1.900-1.300z" /><rect x="39.500" y="1.500" width="17" height="10" rx="3" fill="none" stroke="currentColor" opacity=".5" /><rect x="41" y="3" width="14" height="7" rx="1.700" /></svg></p>
    <section className="lock-t"><p>{new Date(2027, 0, 1).toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long' }).replace(/ 1 janvier/, ' 1er janvier')}</p><b>10:10</b><div><img src="/marque/appli-180.png" alt="" width={38} height={38} /><span><b>{tr('Il est 10 h 10')}<small>{tr('maintenant')}</small></b>{tr('Vous avez jusqu’à 10 h 15 pour montrer votre montre.')}</span></div><i className="torch"><svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M8 3h8v2.500H8zM8 7h8l-1.800 3.600V20a1 1 0 0 1-1 1h-2.400a1 1 0 0 1-1-1v-9.400z" /></svg></i><i className="snap"><Icon n="camera" /></i></section>
    <section className="cam-t"><img src="/photos/site/poignet-seiko-5.jpg" alt="" /><p><Dial left={left} size={38} />{clock(left)}</p><i /></section>
    <section className="grid-t">{WRISTS.map((w, i) => <figure key={w} style={{ transitionDelay: `${.9 + i * .07}s` }}><img src={`/photos/site/poignet-${w}.jpg`} alt="" loading="lazy" style={{ transitionDelay: `${.9 + i * .07}s` }} /><Icon n="lock" /></figure>)}</section>
    <section className="flame-t"><img src="/photos/site/poignet-seiko-5.jpg" alt="" /><img className="mark-t" src="/marque/10-10-or.png" alt="" /><b>10:12</b><span>{tr('À l’heure')}</span><Week n={7} /><em>{tr('{0} jours de suite', 7)}</em></section>
  </div></div>;
}
export function TenPage() {
  const { me, attempt, toast } = useApp(), [at, setAt] = useState(0), [hold, setHold] = useState(calm), wait = soon(), show = useRef<HTMLElement>(null);
  useHead(tr('Le 10-10 : chaque jour à 10 h 10, montrez votre montre | 10-10'), tr('Chaque jour à 10 h 10, cinq minutes pour montrer la montre que vous portez.'));
  useEffect(() => { if (hold) return; const t = setTimeout(() => { const r = show.current?.getBoundingClientRect(); if (r && r.top < innerHeight && r.bottom > 0) setAt((at + 1) % STEPS.length); else setAt(0); }, 3800); return () => clearTimeout(t); }, [at, hold]);
  // La vraie alerte, tout de suite, sur ses propres appareils.
  const send = () => attempt(async () => { if (await get<boolean>(db.rpc('push_ten'))) toast(tr('Envoyée. Elle arrive dans quelques secondes.')); else go('/compte/notifications'); });
  const act = <p className="row"><button type="button" className="btn" onClick={() => go(me ? wait ? '/compte/notifications' : '/now' : '/compte/inscription')}>{me ? wait ? tr('Activer l’alerte de 10 h 10') : tr('Faire mon 10-10') : tr('Rejoindre gratuitement')}</button>{me && <button type="button" className="btn line" onClick={send}>{tr('Voir l’alerte sur mon téléphone')}</button>}</p>;
  return <div className="page-t">
    <header ref={show}><div><h1>{tr('Il est 10 h 10.').replace('10 h 10', '10\u00a0h\u00a010')}</h1><p>{tr('Chaque jour, cinq minutes pour montrer la montre que vous portez.')}</p>
      <ol>{STEPS.map(([h, p], i) => <li key={h}><button type="button" aria-current={at === i ? 'step' : undefined} onClick={() => { setAt(i); setHold(true); }}><b>{tr(h)}</b><span>{tr(p)}</span></button></li>)}</ol>
      {wait && <p className="soon-t"><b>{days() ? tr('J-{0}', days()) : '10:10'}</b>{tr('What are you wearing?')}</p>}{act}</div>
      <div><Phone at={at} /><p className="dots-t">{STEPS.map(([h], i) => <button key={h} type="button" aria-label={tr(h)} aria-current={at === i ? 'step' : undefined} onClick={() => { setAt(i); setHold(true); }} />)}</p></div></header>
    <section className="wall-t"><div><h2>{tr('Pourquoi 10 h 10 ?')}</h2><p>{tr('Regardez les montres dans les vitrines et les publicités : presque toutes marquent 10 h 10. Les aiguilles sourient et encadrent le nom de la marque.')}</p><p>{tr('C’est l’heure des montres. C’est devenu la nôtre.')}</p></div><Shot n="mur" w={1080} h={1428} /></section>
    <section className="end-t"><Dial size={96} /><h2>{tr('Demain, tout recommence.')}</h2><p>{tr('Au 10 h 10 suivant, toutes les photos disparaissent et on recommence.')}</p>{act}</section>
  </div>;
}
