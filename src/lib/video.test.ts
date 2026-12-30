import { expect, test } from 'vitest';
import { quiet } from './video';
const enc = (s: string) => new TextEncoder().encode(s);
const box = (t: string, ...k: Uint8Array[]) => { const n = 8 + k.reduce((a, x) => a + x.length, 0), b = new Uint8Array(n); new DataView(b.buffer).setUint32(0, n); b.set(enc(t), 4); let i = 8; for (const x of k) { b.set(x, i); i += x.length; } return b; };
const trak = (kind: string, more = '') => box('trak', box('tkhd', enc('rotation')), box('mdia', box('hdlr', new Uint8Array(8), enc(kind)), box('minf', enc(more))));
test('quiet : la position GPS disparaît, le reste ne bouge pas', () => {
  const gps = '+46.2331+007.3606/', f = box('x', box('ftyp', enc('isom')), box('mdat', enc('images')), box('moov', box('mvhd', enc('duree')), trak('vide', 'pistes'), trak('meta', gps), box('udta', enc(gps)), box('meta', enc(gps)))).slice(8), n = f.length, out = new TextDecoder().decode(quiet(f));
  expect(out).not.toContain('46.2331'); for (const s of ['isom', 'images', 'duree', 'rotation', 'pistes', 'vide']) expect(out).toContain(s); expect(f.length).toBe(n); expect(out.match(/free/g)).toHaveLength(3);
});
test('quiet : un fichier abîmé ne boucle pas', () => { expect(quiet(new Uint8Array([0, 0, 0, 2, 1, 1, 1, 1, 9, 9])).length).toBe(10); expect(quiet(new Uint8Array(40)).length).toBe(40); });
