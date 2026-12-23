import { useEffect, useRef } from 'react';

const C = 300;
const at = (a: number, r: number, cx = C, cy = C) => {
  const q = ((a - 90) * Math.PI) / 180;
  return `${(cx + r * Math.cos(q)).toFixed(2)} ${(cy + r * Math.sin(q)).toFixed(2)}`;
};
const range = (n: number) => Array.from({ length: n }, (_, i) => i);

/** Grande montre à cadran saumon : elle indique l'heure réelle du visiteur. */
export function HeroWatch() {
  const h = useRef<SVGGElement>(null), m = useRef<SVGGElement>(null), s = useRef<SVGGElement>(null);
  useEffect(() => {
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    let raf = 0, timer = 0;
    const draw = () => {
      const d = new Date();
      // 8 battements par seconde, comme un mouvement à 28'800 alternances.
      const sec = d.getSeconds() + (calm.matches ? 0 : Math.floor(d.getMilliseconds() / 125) / 8);
      const min = d.getMinutes() + sec / 60;
      h.current?.setAttribute('transform', `rotate(${((d.getHours() % 12) + min / 60) * 30} ${C} ${C})`);
      m.current?.setAttribute('transform', `rotate(${min * 6} ${C} ${C})`);
      s.current?.setAttribute('transform', `rotate(${sec * 6} ${C} 400)`);
      if (calm.matches) timer = window.setTimeout(draw, 1000);
      else timer = window.setTimeout(() => { raf = requestAnimationFrame(draw); }, 60);
    };
    draw();
    return () => { cancelAnimationFrame(raf); clearTimeout(timer); };
  }, []);

  const hand = (l: number, w: number, tail: number) => (
    <g>
      <path d={`M${C} ${C - l}L${C + w} ${C - 26}L${C} ${C + tail}L${C - w} ${C - 26}Z`} fill="#1c3a8a" />
      <path d={`M${C} ${C - l}L${C + w} ${C - 26}L${C} ${C + tail}Z`} fill="#3f63c4" />
    </g>
  );
  return (
    <svg className="herowatch" viewBox="-20 -90 660 780" role="img" aria-label="Montre à cadran saumon et aiguilles bleuies, qui indique l'heure actuelle">
      <defs>
        <linearGradient id="hc" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" /><stop offset=".35" stopColor="#c4c8cd" /><stop offset=".55" stopColor="#f6f7f8" /><stop offset="1" stopColor="#70767e" /></linearGradient>
        <linearGradient id="hb" x1="1" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#fafbfb" /><stop offset=".4" stopColor="#b4b9bf" /><stop offset=".7" stopColor="#eceef0" /><stop offset="1" stopColor="#7e848c" /></linearGradient>
        <linearGradient id="hl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#6f757d" /><stop offset=".4" stopColor="#f3f4f5" /><stop offset="1" stopColor="#868c94" /></linearGradient>
        <radialGradient id="hd" cx=".34" cy=".26" r=".9"><stop offset="0" stopColor="#f8d3c0" /><stop offset=".5" stopColor="#e6ad94" /><stop offset="1" stopColor="#c98568" /></radialGradient>
        <linearGradient id="hs" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#17181c" /><stop offset=".45" stopColor="#3a3c43" /><stop offset="1" stopColor="#131417" /></linearGradient>
        <radialGradient id="hsub" cx=".5" cy=".3" r=".8"><stop offset="0" stopColor="#d1957b" /><stop offset="1" stopColor="#edbca6" /></radialGradient>
      </defs>
      {[0, 180].map((r) => (
        <g key={r} transform={`rotate(${r} ${C} ${C})`}>
          <path d="M194 100L206 -90H394L406 100Z" fill="url(#hs)" />
          <path d="M208 60L217 -90M392 60L383 -90" stroke="#c9bfb8" strokeWidth="2.500" strokeDasharray="10 7" opacity=".7" />
          <path d="M112 116L150 2Q154 -8 166 -8H192V74ZM488 116L450 2Q446 -8 434 -8H408V74Z" fill="url(#hl)" />
        </g>
      ))}
      <rect x="586" y="272" width="38" height="56" rx="7" fill="url(#hl)" />
      {range(8).map((i) => <path key={i} d={`M588 ${278 + i * 6.300}H623`} stroke="#5f656d" strokeWidth="2" />)}
      <circle cx={C} cy={C} r="288" fill="url(#hc)" />
      <circle cx={C} cy={C} r="268" fill="url(#hb)" />
      <circle cx={C} cy={C} r="250" fill="#8e5a44" />
      <circle cx={C} cy={C} r="247" fill="url(#hd)" />
      {/* Chemin de fer */}
      <circle cx={C} cy={C} r="236" fill="none" stroke="#1a1a1e" strokeWidth="1.300" />
      <circle cx={C} cy={C} r="226" fill="none" stroke="#1a1a1e" strokeWidth="1.300" />
      {range(60).map((i) => <path key={i} d={`M${at(i * 6, 226)}L${at(i * 6, 236)}`} stroke="#1a1a1e" strokeWidth={i % 5 ? 1.3 : 5} />)}
      <circle cx={C} cy={C} r="138" fill="none" stroke="#1a1a1e" strokeOpacity=".28" />
      {/* Index appliqués, biseautés */}
      {range(12).map((i) => i === 6 ? null : (
        <g key={i} transform={`rotate(${i * 30} ${C} ${C})`}>
          {(i ? [0] : [-9, 9]).map((x) => (
            <g key={x}>
              <path d={`M${C + x + 3} 94h9v${i % 3 ? 52 : 66}h-9z`} fill="#8d543c" opacity=".45" />
              <path d={`M${C + x - 6} 90h6v${i % 3 ? 52 : 66}h-6z`} fill="#fdfdfd" /><path d={`M${C + x} 90h6v${i % 3 ? 52 : 66}h-6z`} fill="#83888f" />
            </g>
          ))}
        </g>
      ))}
      {/* Petite seconde azurée */}
      <circle cx={C} cy="400" r="66" fill="url(#hsub)" stroke="#a8674c" strokeWidth="1.500" />
      {range(12).map((i) => <circle key={i} cx={C} cy="400" r={5 + i * 3.7} fill="none" stroke="#a8674c" strokeWidth=".8" opacity=".6" />)}
      {range(60).map((i) => <path key={i} d={`M${at(i * 6, i % 5 ? 59 : 53, C, 400)}L${at(i * 6, 64, C, 400)}`} stroke="#1a1a1e" strokeWidth={i % 5 ? 0.9 : 2} />)}
      <g ref={s}><path d={`M${C - 1.300} 422V344h2.600V422Z`} fill="#1c3a8a" /><circle cx={C} cy="400" r="5" fill="#1c3a8a" /></g>
      <text x={C} y="212" textAnchor="middle" fontSize="25" fontWeight="500" fill="#1a1a1e">La Cote</text>
      <g ref={h}><g transform="translate(5 7)" opacity=".22"><path d={`M${C} 168L${C + 13} 274L${C} 336L${C - 13} 274Z`} /></g>{hand(136, 13, 34)}</g>
      <g ref={m}><g transform="translate(6 8)" opacity=".2"><path d={`M${C} 76L${C + 10} 274L${C} 344L${C - 10} 274Z`} /></g>{hand(222, 10, 42)}</g>
      <circle cx={C} cy={C} r="9" fill="url(#hc)" /><circle cx={C} cy={C} r="3.500" fill="#70767e" />
      {/* Reflet du verre */}
      <path d="M92 210A228 228 0 0 1 238 82L176 330A150 150 0 0 1 92 210Z" fill="#fff" opacity=".09" />
    </svg>
  );
}
