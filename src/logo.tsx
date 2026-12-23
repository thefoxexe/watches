import { useEffect, useState } from 'react';
import { hands } from './lib/util';

/* La marque : deux aiguilles dauphine à 10 h 10 et des chiffres dessinés pour elle. */
const WORD = 'M26.25 -50V48.100H34.75V50H5.25V48.100H13.75V-33.500C9.75 -30.500 5.25 -28.800 -0.25 -28.300V-30.100C8.75 -32 16.25 -39 24.25 -50ZM43.0 0C43.0 -30.0 54.0 -50.0 68 -50.0S93.0 -30.0 93.0 0S82.0 50.0 68 50.0S43.0 30.0 43.0 0ZM55.5 0C55.5 32.708000000000006 61.125 48.1 68 48.1S80.5 32.708000000000006 80.5 0S74.875 -48.1 68 -48.1S55.5 -32.708000000000006 55.5 0ZM193.25 -50V48.100H201.75V50H172.25V48.100H180.75V-33.500C176.75 -30.500 172.25 -28.800 166.75 -28.300V-30.100C175.75 -32 183.25 -39 191.25 -50ZM210.0 0C210.0 -30.0 221.0 -50.0 235 -50.0S260.0 -30.0 260.0 0S249.0 50.0 235 50.0S210.0 30.0 210.0 0ZM222.5 0C222.5 32.708000000000006 228.125 48.1 235 48.1S247.5 32.708000000000006 247.5 0S241.875 -48.1 235 -48.1S222.5 -32.708000000000006 222.5 0Z';
const facets = (l: number) => <><path d={`M0 ${-l}L-6.500 -24L-2.500 13H0Z`} /><path d={`M0 ${-l}L6.500 -24L2.500 13H0Z`} opacity=".5" /></>;
const turn = (deg: number) => ({ transform: `rotate(${deg}deg)` });
export function Crest({ h = 305, m = 60 }: { h?: number; m?: number }) {
  return <g className="crest"><g style={turn(h)}>{facets(78)}</g><g style={turn(m)}>{facets(108)}</g><circle r="7.500" /><circle className="hole" r="2.800" /></g>;
}
const Word = () => <><path d={WORD} /><path d="M116 0L134 -5.500L152 0Z" /><path d="M116 0L134 5.500L152 0Z" opacity=".5" /></>;
/** Logo complet. Au survol de la souris, les aiguilles donnent l'heure. */
export function Logo() {
  const [[h, m], set] = useState([305, 60]);
  useEffect(() => { if (h === 305 && m === 60) return; const t = setInterval(() => set(hands()), 1000); return () => clearInterval(t); }, [h, m]);
  return <svg className="logo" viewBox="0 2 262 192" fill="currentColor" aria-hidden="true" onPointerEnter={(e) => e.pointerType === 'mouse' && set(hands())} onPointerLeave={() => set([305, 60])}><g transform="translate(131 60)"><Crest h={h} m={m} /></g><g transform="translate(0 140)"><Word /></g></svg>;
}
