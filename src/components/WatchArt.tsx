import { memo, useId, type ReactNode } from 'react';

/*
 * Dessin schématique d'une montre à partir de six codes : forme,lunette,cadran,index,complication,bracelet
 *  forme        r ronde · o octogone · n octogone arrondi · c coussin · s carrée · t rectangle · v rectangle à godrons · b tonneau
 *  lunette      p polie · f cannelée · k guillochée · x sertie · d:# plongée · y:# tachymètre · g:#/# deux tons
 *  index        b bâtons · d pastilles · r romains · a arabes
 *  complication 0 aucune · D date · C trois compteurs · 2 bicompax · V compteurs 12h/6h · S petite seconde · M lune · P perpétuel
 *               G second fuseau · Y jour-date · O décentré · W guichets · K squelette · T tourbillon
 *  bracelet     b métal · l:# cuir · u:# caoutchouc
 */
const METAL: Record<string, [string, string, string]> = {
  Acier: ['#f4f5f6', '#bfc3c8', '#7d838b'], 'Or jaune': ['#fbe9b4', '#d9b45c', '#94702a'], 'Or rose': ['#fbdcca', '#d79c7c', '#935a40'],
  'Or gris': ['#f6f5f2', '#c9c8c5', '#85847f'], Platine: ['#fafbfc', '#cfd4d9', '#8a9199'], Titane: ['#d5d6d6', '#9b9d9f', '#616467'],
  Céramique: ['#5a5d62', '#2e3033', '#131416'], Bicolore: ['#f4f5f6', '#bfc3c8', '#7d838b'], Bronze: ['#e6c493', '#ab7f4a', '#66461f'],
  Carbone: ['#5f6266', '#36393c', '#17181a'], Tantale: ['#a9b0ba', '#6e7682', '#3f4651'], Biocéramique: ['#8a8d92', '#606369', '#3c3f44'],
};
const ROMAN = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
const f = (n: number) => +n.toFixed(2);
const at = (a: number, r: number, cx = 100, cy = 130) => {
  const q = ((a - 90) * Math.PI) / 180;
  return [f(cx + r * Math.cos(q)), f(cy + r * Math.sin(q))] as const;
};
const poly = (n: number, r: number, off: number) => Array.from({ length: n }, (_, i) => at((360 / n) * i + off, r).join(',')).join(' ');
const lum = (h: string) => [1, 3, 5].reduce((s, i, j) => s + parseInt(h.slice(i, i + 2), 16) * [0.3, 0.59, 0.11][j], 0);
const range = (n: number) => Array.from({ length: n }, (_, i) => i);

type Box = { w: number; h: number; rx: number };
const boxAt = (a: number, b: Box, inset: number) => {
  const q = ((a - 90) * Math.PI) / 180, c = Math.cos(q), s = Math.sin(q);
  const k = Math.min((b.w / 2 - inset) / Math.max(Math.abs(c), 1e-6), (b.h / 2 - inset) / Math.max(Math.abs(s), 1e-6));
  return [f(100 + c * k), f(130 + s * k)] as const;
};
const Rect = ({ w, h, rx, ...p }: Box & Record<string, unknown>) => <rect x={100 - w / 2} y={130 - h / 2} width={w} height={h} rx={rx} {...p} />;
const TONNEAU = 'M62 78Q100 64 138 78Q152 130 138 182Q100 196 62 182Q48 130 62 78Z';

function Art({ art, metal = 'Acier', label }: { art: string; metal?: string; label?: string }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const u = (n: string) => `url(#${id}${n})`;
  const [shape, bezel, dial, marks, comp, strap] = art.split(',');
  const [hi, mid, lo] = METAL[metal] ?? METAL.Acier;
  const gold = metal === 'Bicolore' ? METAL['Or jaune'] : [hi, mid, lo];
  const dark = lum(dial) < 125;
  const ink = dark ? '#f3f2ee' : '#24262b';
  const [bk, bc] = bezel.split(':');
  const ringed = 'dyg'.includes(bk);
  const box: Box | null = shape === 't' || shape === 'v' ? { w: 62, h: shape === 'v' ? 80 : 88, rx: 2 } : shape === 's' ? { w: 82, h: 84, rx: 9 } : null;
  const R = ringed ? 45 : shape === 'r' ? 53 : shape === 'c' ? 47 : 45;
  const rad = shape === 'b' ? 38 : R;

  // Bracelet
  const [sk, sc] = strap.split(':');
  const bw = shape === 't' || shape === 'v' ? 27 : shape === 's' ? 32 : shape === 'b' ? 33 : 30;
  const top = `M${100 - bw} 92L${100 - bw + 5} 0H${100 + bw - 5}L${100 + bw} 92Z`;
  const half = (
    <g>
      <path d={top} fill={sk === 'b' ? u('m') : sc} />
      {sk === 'b' ? (
        <g>
          {metal === 'Bicolore' && <path d={`M${100 - bw * 0.42} 92L${100 - bw * 0.36} 0H${100 + bw * 0.36}L${100 + bw * 0.42} 92Z`} fill={gold[1]} />}
          <path d={`M${100 - bw * 0.42} 92L${100 - bw * 0.36} 0M${100 + bw * 0.42} 92L${100 + bw * 0.36} 0`} stroke={lo} strokeWidth=".8" />
          {range(9).map((i) => <path key={i} d={`M${f(105 - bw - (i * 10 + 3) * 5 / 92)} ${i * 10 + 3}H${f(95 + bw + (i * 10 + 3) * 5 / 92)}`} stroke={lo} strokeWidth="1" opacity=".75" />)}
        </g>
      ) : sk === 'l' ? (
        <path d={`M${100 - bw + 4} 92L${100 - bw + 9} 0M${100 + bw - 4} 92L${100 + bw - 9} 0`} stroke="#fff" strokeOpacity=".45" strokeWidth=".8" strokeDasharray="3 2.4" />
      ) : (
        <path d="M94 0V92M106 0V92" stroke="#000" strokeOpacity=".3" strokeWidth="1.2" />
      )}
      <path d={top} fill={u('s')} />
    </g>
  );

  // Boîtier
  let body: ReactNode;
  if (shape === 'r' || shape === 'c') {
    body = (
      <g>
        <path d="M66 82L72 66H80L84 84ZM134 82L128 66H120L116 84ZM66 178L72 194H80L84 176ZM134 178L128 194H120L116 176Z" fill={u('m')} stroke={lo} strokeWidth=".6" />
        <rect x="160" y="123.500" width="8" height="13" rx="2" fill={gold[1]} stroke={gold[2]} strokeWidth=".6" />
        {'C2V'.includes(comp) && <path d="M152 97l6-4 5 7-6 4zM152 163l6 4 5-7-6-4z" fill={mid} stroke={lo} strokeWidth=".6" />}
        {shape === 'c' && <Rect w={122} h={116} rx={36} fill={u('m')} stroke={lo} strokeWidth=".7" />}
        <circle cx="100" cy="130" r={shape === 'c' ? 56 : 62} fill={u('g')} stroke={gold[2]} strokeWidth=".7" />
      </g>
    );
  } else if (shape === 'o') {
    body = (
      <g>
        <rect x="160" y="123" width="7" height="14" rx="2" fill={mid} stroke={lo} strokeWidth=".6" />
        <path d="M66 80L74 68H126L134 80L158 110V150L134 180L126 192H74L66 180L42 150V110Z" fill={u('m')} stroke={lo} strokeWidth=".7" strokeLinejoin="round" />
        <polygon points={poly(8, 61, 22.5)} fill={u('g')} stroke={gold[2]} strokeWidth=".8" strokeLinejoin="round" />
        <polygon points={poly(8, 58, 22.5)} fill="none" stroke={hi} strokeWidth=".8" />
      </g>
    );
  } else if (shape === 'n') {
    body = (
      <g>
        <rect x="32" y="112" width="136" height="36" rx="7" fill={u('m')} stroke={lo} strokeWidth=".7" />
        <Rect w={120} h={116} rx={42} fill={u('m')} stroke={lo} strokeWidth=".7" />
        <Rect w={112} h={108} rx={39} fill={u('g')} stroke={gold[2]} strokeWidth=".7" />
        <Rect w={107} h={103} rx={37} fill="none" stroke={hi} strokeWidth=".8" />
      </g>
    );
  } else if (shape === 's') {
    body = (
      <g>
        <path d="M60 78L70 66H130L140 78V182L130 194H70L60 182Z" fill={u('m')} stroke={lo} strokeWidth=".7" />
        <rect x="154" y="123" width="8" height="14" rx="3" fill={mid} stroke={lo} strokeWidth=".6" />
        <Rect w={110} h={108} rx={17} fill={u('m')} stroke={lo} strokeWidth=".7" />
        <Rect w={98} h={98} rx={13} fill={u('g')} stroke={gold[2]} strokeWidth=".7" />
        {bk === 'p' && marks === 'r' && [[57, 87], [143, 87], [57, 173], [143, 173], [100, 83.500], [100, 176.500]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.900" fill={mid} stroke={lo} strokeWidth=".6" />)}
      </g>
    );
  } else if (shape === 'b') {
    body = (
      <g>
        <rect x="146" y="121" width="10" height="18" rx="4" fill={sk === 'u' ? sc : mid} stroke={lo} strokeWidth=".6" />
        <path d={TONNEAU} fill={u('g')} stroke={lo} strokeWidth=".8" transform="translate(-22 -28.600) scale(1.220)" />
        {[[60, 72], [100, 61], [140, 72], [49, 130], [151, 130], [60, 188], [100, 199], [140, 188]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="2.500" fill={hi} stroke={lo} strokeWidth=".7" />)}
      </g>
    );
  } else {
    const h = shape === 'v' ? 118 : 116;
    body = (
      <g>
        <rect x="138" y="124" width="9" height="12" rx="3" fill={gold[1]} stroke={gold[2]} strokeWidth=".6" />
        <Rect w={80} h={h} rx={5} fill={u('g')} stroke={gold[2]} strokeWidth=".7" />
        {shape === 'v'
          ? range(3).map((i) => <path key={i} d={`M61 ${76 + i * 4}H139M61 ${184 - i * 4}H139`} stroke={gold[2]} strokeWidth=".9" />)
          : <path d="M68 73V187M132 73V187" stroke={gold[2]} strokeWidth=".8" />}
      </g>
    );
  }

  // Lunette
  let ring: ReactNode = null;
  if (ringed) {
    const [c1, c2] = bc.split('/');
    const rr = 53, light = lum(c1) > 140;
    ring = (
      <g>
        {range(60).map((i) => { const [x1, y1] = at(i * 6 + 3, 60.500), [x2, y2] = at(i * 6 + 3, 62); return <path key={i} d={`M${x1} ${y1}L${x2} ${y2}`} stroke={gold[2]} strokeWidth="1" />; })}
        <circle cx="100" cy="130" r={rr} fill="none" stroke={c1} strokeWidth="13" />
        {c2 && <path d={`M${100 + rr} 130A${rr} ${rr} 0 0 1 ${100 - rr} 130`} fill="none" stroke={c2} strokeWidth="13" />}
        {range(12).map((i) => {
          const [x, y] = at(i * 30, rr);
          return bk === 'd' && i === 0
            ? <path key={i} d="M100 82L95.500 74H104.500Z" fill="#f3f2ee" />
            : <rect key={i} x={x - 0.9} y={y - (i % 3 ? 2.5 : 4)} width="1.800" height={i % 3 ? 5 : 8} fill={light ? '#24262b' : '#f3f2ee'} opacity=".9" transform={`rotate(${i * 30} ${x} ${y})`} />;
        })}
        <circle cx="100" cy="130" r="59" fill="none" stroke="#fff" strokeOpacity=".16" strokeWidth="1" />
      </g>
    );
  } else if (bk === 'f' || bk === 'k') {
    const r1 = shape === 'o' ? 47 : shape === 'c' ? 50 : 55, r2 = shape === 'c' ? 55.5 : shape === 'o' ? 51 : 61;
    ring = <g>{range(bk === 'f' ? 72 : 48).map((i) => { const a = i * (bk === 'f' ? 5 : 7.5), [x1, y1] = at(a, r1), [x2, y2] = at(a, r2); return <path key={i} d={`M${x1} ${y1}L${x2} ${y2}`} stroke={i % 2 ? gold[2] : gold[0]} strokeWidth="1.500" />; })}</g>;
  } else if (bk === 'x') {
    ring = <g>{range(40).map((i) => { const [x, y] = at(i * 9, shape === 'r' ? 57.5 : 50.5); return <circle key={i} cx={x} cy={y} r="2.500" fill="#fff" stroke="#b7c0ca" strokeWidth=".6" />; })}</g>;
  }

  // Cadran
  const dialShape = (fill: string) =>
    box ? <Rect {...box} fill={fill} /> : shape === 'n' ? <Rect w={94} h={90} rx={33} fill={fill} />
      : shape === 'b' ? <path d={TONNEAU} fill={fill} /> : shape === 'o' ? <circle cx="100" cy="130" r="47" fill={fill} /> : <circle cx="100" cy="130" r={R} fill={fill} />;
  const taken = (i: number) => {
    if (comp === 'W' || comp === 'K' || comp === 'T') return true;
    if (i === 3 && 'DGY'.includes(comp)) return true;
    const lost: Record<string, number[]> = { C: [3, 6, 9], 2: [3, 9], V: [0, 6], S: [6], M: [6], P: [3, 6, 9], O: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 0] };
    return (lost[comp] ?? []).includes(i);
  };
  const markers = range(12).map((i) => {
    if (taken(i)) return null;
    const a = i * 30, text = marks === 'r' || marks === 'a';
    const inset = text ? 8 : 6.5;
    const [x, y] = box ? boxAt(a, box, inset) : at(a, rad - inset);
    if (text) return <text key={i} x={x} y={y + 3} fontSize={marks === 'r' ? (box ? 7 : 7.5) : 9} textAnchor="middle" fill={ink} fontFamily={marks === 'r' ? 'Georgia, serif' : 'inherit'} fontWeight={marks === 'r' ? 400 : 600}>{marks === 'r' ? ROMAN[i] : i || 12}</text>;
    if (marks === 'd') {
      if (i === 0) return <path key={i} d={`M100 ${y + 5}L95 ${y - 4}H105Z`} fill="#f7f5ea" stroke={hi} strokeWidth=".6" />;
      return i % 3 ? <circle key={i} cx={x} cy={y} r="3.200" fill="#f7f5ea" stroke={hi} strokeWidth=".6" /> : <rect key={i} x={x - 1.8} y={y - 5} width="3.600" height="10" fill="#f7f5ea" stroke={hi} strokeWidth=".5" transform={`rotate(${a} ${x} ${y})`} />;
    }
    return <rect key={i} x={x - (i ? 1 : 2)} y={y - 5} width={i ? 2 : 4} height="10" fill={dark ? gold[0] : gold[2]} stroke={dark ? 'none' : lo} strokeWidth=".3" transform={`rotate(${a} ${x} ${y})`} />;
  });
  const sub = (x: number, y: number, r: number, a = 40) => {
    const [hx, hy] = at(a, r - 2.5, x, y);
    return (
      <g key={`${x}-${y}`}>
        <circle cx={x} cy={y} r={r} fill={dark ? '#fff' : '#000'} fillOpacity={dark ? 0.09 : 0.07} stroke={ink} strokeOpacity=".55" strokeWidth=".7" />
        {range(12).map((i) => { const [a1, b1] = at(i * 30, r - 0.8, x, y), [a2, b2] = at(i * 30, r - 2.6, x, y); return <path key={i} d={`M${a1} ${b1}L${a2} ${b2}`} stroke={ink} strokeWidth=".5" opacity=".7" />; })}
        <path d={`M${x} ${y}L${hx} ${hy}`} stroke={ink} strokeWidth="1.100" /><circle cx={x} cy={y} r="1.300" fill={ink} />
      </g>
    );
  };
  const win = (x: number, y: number, w: number, h: number, t: string) => (
    <g key={t}><rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx=".8" fill="#fbfaf6" stroke={gold[2]} strokeWidth=".6" /><text x={x} y={y + 2.2} fontSize="6.200" textAnchor="middle" fill="#1b1c1f" fontWeight="600">{t}</text></g>
  );
  const moon = (x: number, y: number, r: number) => (
    <g><path d={`M${x - r} ${y}A${r} ${r} 0 0 1 ${x + r} ${y}Q${x + r / 2} ${y - r * 0.45} ${x} ${y}Q${x - r / 2} ${y - r * 0.45} ${x - r} ${y}Z`} fill="#1b2d63" stroke={ink} strokeOpacity=".5" strokeWidth=".6" /><circle cx={x + 1} cy={y - r * 0.52} r={r * 0.33} fill="#f3dfa6" /></g>
  );
  const sr = box ? 9 : shape === 'b' ? 9 : R * 0.23, sd = box ? 20 : R * 0.48;
  const dx = box ? 100 + box.w / 2 - 9 : 100 + rad - 10;
  const extras: Record<string, () => ReactNode> = {
    D: () => win(dx, 130, 9.5, 7.5, '24'),
    G: () => { const [x, y] = at(238, rad - 10), [ax, ay] = at(238, rad - 3); return <g>{win(dx, 130, 9.5, 7.5, '24')}<path d={`M100 130L${x} ${y}`} stroke="#d2432f" strokeWidth="1.500" /><circle cx={ax} cy={ay} r="2.300" fill="#d2432f" /></g>; },
    Y: () => <g>{win(dx, 130, 9.5, 7.5, '24')}{win(100, 130 - rad * 0.62, 24, 7, 'JEUDI')}</g>,
    C: () => [sub(100 + sd, 130, sr, 0), sub(100 - sd, 130, sr, 200), sub(100, 130 + sd, sr, 60)],
    2: () => [sub(100 + sd, 130, sr, 0), sub(100 - sd, 130, sr, 200)],
    V: () => [sub(100, 130 - sd, sr, 0), sub(100, 130 + sd, sr, 200)],
    S: () => sub(100, 130 + sd * 1.05, sr * 1.1, 200),
    M: () => <g>{moon(100, 130 + sd * 1.25, sr * 1.15)}{win(91, 130 - sd, 15, 7, 'JEU')}{win(109, 130 - sd, 15, 7, 'DÉC')}</g>,
    P: () => <g>{sub(100 + sd, 130, sr, 0)}{sub(100 - sd, 130, sr, 200)}{sub(100, 130 + sd, sr, 60)}{moon(100, 130 + sd + 3, sr * 0.62)}</g>,
    O: () => <g>
      <circle cx="87" cy="126" r="24" fill={dark ? '#fff' : '#fff'} fillOpacity={dark ? 0.12 : 0.55} stroke={ink} strokeOpacity=".5" strokeWidth=".7" />
      {range(12).map((i) => { const [x, y] = at(i * 30, 20, 87, 126); return <path key={i} d={`M${x} ${y}L${at(i * 30, 23, 87, 126).join(' ')}`} stroke={ink} strokeWidth="1.200" />; })}
      <path d={`M87 126L${at(305, 12, 87, 126).join(' ')}`} stroke={ink} strokeWidth="2" /><path d={`M87 126L${at(50, 19, 87, 126).join(' ')}`} stroke={ink} strokeWidth="1.400" />
      {sub(121, 152, 11, 100)}{win(117, 98, 10, 10, '2')}{win(128, 98, 10, 10, '4')}
    </g>,
    W: () => <g><path d="M64 130Q100 112 136 130Q100 148 64 130Z" fill={mid} stroke={lo} strokeWidth=".7" />{win(76, 130, 15, 14, '10')}{win(117, 130, 11, 14, '0')}{win(129, 130, 11, 14, '8')}{sub(100, 163, 9, 60)}</g>,
    K: () => <g fill="none" stroke={mid}>
      <circle cx="100" cy="130" r={rad - 6} strokeWidth="1" opacity=".5" /><path d={`M${100 - rad * 0.6} 104L128 160M72 160L${100 + rad * 0.6} 104M100 92V168`} strokeWidth="3.500" opacity=".55" />
      {[[84, 112, 11], [118, 116, 9], [100, 154, 13]].map(([x, y, r]) => <g key={x}><circle cx={x} cy={y} r={r} strokeWidth="2.500" strokeDasharray="1.600 1.200" /><circle cx={x} cy={y} r={r - 4} strokeWidth="1.200" /><circle cx={x} cy={y} r="1.800" fill="#c2334d" stroke="none" /></g>)}
    </g>,
    T: () => <g fill="none" stroke={mid}><path d="M74 104L126 156M126 104L74 156" strokeWidth="3" opacity=".5" /><circle cx="100" cy="154" r="15" strokeWidth="2" /><path d="M100 154L100 140M100 154L112 161M100 154L88 161" strokeWidth="2" /><circle cx="100" cy="154" r="8" stroke="#d9b45c" strokeWidth="1.600" /><circle cx="100" cy="154" r="2" fill="#c2334d" stroke="none" /></g>,
  };
  const hr = box ? 17 : rad * 0.52, mr = box ? 29 : rad * 0.8;
  const hand = (a: number, l: number, w: number) => (
    <g transform={`rotate(${a} 100 130)`}>
      <path d={`M${100 - w / 2} 135L${100 - w / 2} ${133 - l}L100 ${130 - l}L${100 + w / 2} ${133 - l}V135Z`} fill={dark ? '#fafafa' : gold[2]} stroke={dark ? lo : '#24262b'} strokeWidth=".5" />
      {marks === 'd' && <rect x={100 - w / 4} y={134 - l} width={w / 2} height={l * 0.6} fill="#fffce9" />}
    </g>
  );

  return (
    <svg viewBox="28 0 144 260" className="art" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <defs>
        <linearGradient id={`${id}m`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={lo} /><stop offset=".22" stopColor={mid} /><stop offset=".48" stopColor={hi} /><stop offset=".78" stopColor={mid} /><stop offset="1" stopColor={lo} /></linearGradient>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={gold[0]} /><stop offset=".45" stopColor={gold[1]} /><stop offset=".6" stopColor={gold[0]} /><stop offset="1" stopColor={gold[2]} /></linearGradient>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity=".38" /><stop offset=".6" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".28" /></linearGradient>
        <linearGradient id={`${id}d`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".3" /><stop offset=".45" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".3" /></linearGradient>
      </defs>
      {half}<g transform="rotate(180 100 130)">{half}</g>
      {body}{ring}
      {dialShape(dial)}{dialShape(u('d'))}
      {markers}{extras[comp]?.()}
      {comp !== 'O' && comp !== 'W' && <g>{hand(305, hr, 4)}{hand(50, mr, 3)}{!box && comp !== 'S' && <path d={`M100 130L${at(200, mr).join(' ')}`} stroke={dark ? '#fafafa' : '#1c3a8a'} strokeWidth=".9" />}<circle cx="100" cy="130" r="2.600" fill={gold[1]} stroke={gold[2]} strokeWidth=".5" /></g>}
    </svg>
  );
}
/** Montre à affichage numérique : seul l'écran compte, l'heure affichée est fictive. */
function Digital({ label }: { label?: string }) {
  return (
    <svg className="art" viewBox="0 0 200 260" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <path d="M70 92L74 0H126L130 92ZM70 168L74 260H126L130 168Z" fill="#1c1d21" />
      <rect x="48" y="80" width="104" height="100" rx="16" fill="#2a2c31" /><rect x="58" y="96" width="84" height="66" rx="5" fill="#17181c" />
      <rect x="66" y="108" width="68" height="42" rx="3" fill="#b9c4b4" />
      <text x="100" y="138" textAnchor="middle" fontSize="24" fontWeight="600" textLength="56" lengthAdjust="spacingAndGlyphs" fill="#1c211b" fontFamily="ui-monospace, Menlo, monospace">10:08</text>
    </svg>
  );
}
export const WatchArt = memo((p: Parameters<typeof Art>[0]) => (p.art.startsWith('q,') ? <Digital label={p.label} /> : <Art {...p} />));
