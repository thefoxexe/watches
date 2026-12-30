import { useEffect, useRef, useState, type ReactNode } from 'react';
import { calm } from './motion';
import { tr } from './lib/i18n';

/** L'écrin 10-10 en 3D : fermé pendant la vente, il s'ouvre quand la montre est arrivée. */
export function Case({ open }: { open: boolean }) {
  const v = useRef<HTMLVideoElement>(null), [still] = useState(() => calm() || !!(navigator as { connection?: { saveData?: boolean } }).connection?.saveData), [on, setOn] = useState(false);
  useEffect(() => {
    const el = v.current; if (!el) return; if (!open) { setOn(false); el.pause(); const t = setTimeout(() => { el.currentTime = 0; }, 400); return () => clearTimeout(t); }
    const o = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; o.disconnect(); el.currentTime = 0; setOn(true); el.play().catch(() => setOn(false)); }, { threshold: .4 }); o.observe(el); return () => o.disconnect();
  }, [open]);
  return <div className="case" data-open={open && (still || on)} aria-hidden="true"><img src="/film/ecrin-ferme.webp" alt="" width={960} height={768} />{still ? <img src="/film/ecrin-ouvert.webp" alt="" width={960} height={768} loading="lazy" /> : <video ref={v} src="/film/ecrin.mp4" width={960} height={768} muted playsInline preload={open ? 'auto' : 'metadata'} tabIndex={-1} />}</div>;
}

/** Où est la montre : chez le vendeur, en route, chez l'acheteur. */
export function Journey({ status, sent, photo, hand }: { status: string; sent?: boolean; photo: string; hand?: boolean }) {
  const at = status === 'terminee' || status === 'litige' ? 2 : status === 'envoyee' ? 1 : 0, says = [tr('Chez le vendeur'), hand ? tr('Main propre') : tr('En route'), tr('Chez l’acheteur')];
  if (status === 'remboursee' && sent) return null; // on ne sait plus où elle est
  return <div className="xch"><div className="line-x" aria-hidden="true" style={{ '--p': at } as React.CSSProperties}><i /><i /><i /><em><img src={photo} alt="" /></em></div><ol className="ends-x">{says.map((t, k) => <li key={t} aria-current={k === at ? 'step' : undefined}>{t}</li>)}</ol></div>;
}

const TURN = ['a_payer', 'payee', 'envoyee', 'terminee'];
/** Le parcours complet, qui se déroule tout seul. On touche une étape pour s'y arrêter. */
export function How() {
  const [i, setI] = useState(0), [auto, setAuto] = useState(() => !calm()), [seen, setSeen] = useState(false), box = useRef<HTMLDivElement>(null);
  useEffect(() => { const o = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: .3 }); o.observe(box.current!); return () => o.disconnect(); }, []);
  useEffect(() => { if (!auto || !seen) return; const t = setTimeout(() => setI((i + 1) % 4), i === 3 ? 5200 : 3200); return () => clearTimeout(t); }, [i, auto, seen]);
  const list = [[tr('L’acheteur paie'), tr('Par carte, au prix affiché ou à celui convenu dans le chat.')], [tr('Le vendeur prépare le colis'), tr('Il l’envoie avec un numéro de suivi.')], [tr('La montre voyage'), tr('Chacun suit le colis depuis sa commande.')], [tr('L’acheteur ouvre et valide'), tr('Un problème ? Il le signale ici et 10-10 s’en occupe.')]];
  return <div className="how" ref={box}><Case open={i === 3} /><div className="how-x"><Journey status={TURN[i]} photo="/photos/montres/seiko-skx-v.jpg" />
    <ol>{list.map(([t, d], k) => <li key={k}><button type="button" aria-current={k === i ? 'step' : undefined} data-auto={auto && seen} onClick={() => { setAuto(false); setI(k); }}><b>{t}</b><span>{d}</span></button></li>)}</ol></div></div>;
}
/** La carte du portefeuille : un cadran noir « soleil », la lumière le balaie une fois. Rendu dans Blender. */
export function Plate({ children }: { children: ReactNode }) {
  return <div className="cash-card">{calm() ? <img src="/film/carte.webp" alt="" /> : <video src="/film/carte.mp4" poster="/film/carte.webp" muted playsInline autoPlay aria-hidden="true" />}<img className="hands" src="/marque/aiguilles.webp" alt="" />{children}</div>;
}
