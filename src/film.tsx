import { useEffect, useRef, useState } from 'react';

type Name = 'viseur' | 'jour' | 'eclate' | 'fond';
/** La montre 10-10 en 3D, en boucle et sans son. Elle ne tourne que si on la voit ; sinon, ou si on préfère moins de mouvement, reste l'image. */
export function Film({ n, className = '' }: { n: Name; className?: string }) {
  const v = useRef<HTMLVideoElement>(null), [still] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches || !!(navigator as { connection?: { saveData?: boolean } }).connection?.saveData), img = `/film/${n}.webp`;
  useEffect(() => { const el = v.current; if (!el) return; const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) el.play().catch(() => {}); else el.pause(); }); o.observe(el); return () => o.disconnect(); }, []);
  return still ? <img className={`film ${className}`} src={img} alt="" width={640} height={640} /> : <video ref={v} className={`film ${className}`} src={`/film/${n}.mp4`} poster={img} width={640} height={640} muted loop playsInline preload="metadata" aria-hidden="true" tabIndex={-1} />;
}
