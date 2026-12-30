import { tr } from './i18n';

/** Une vidéo d'annonce : une minute et 50 Mo au plus, c'est la limite de l'hébergement. */
export const LONG = 60, HEAVY = 50 * 1024 * 1024;
export const isVideo = (f: Blob) => f.type.startsWith('video/') || (!f.type && /\.(mp4|mov|m4v|webm)$/i.test((f as File).name ?? ''));

/**
 * Efface d'un MP4 ou d'un MOV ce que le téléphone y inscrit à côté de l'image : position GPS, appareil, date locale.
 * Les boîtes gardent leur taille et deviennent du vide, donc le reste du fichier ne bouge pas.
 */
export function quiet(b: Uint8Array): Uint8Array {
  const d = new DataView(b.buffer, b.byteOffset, b.byteLength), name = (i: number) => String.fromCharCode(b[i], b[i + 1], b[i + 2], b[i + 3]);
  const boxes = (from: number, to: number) => { const l: { t: string; at: number; in: number; end: number }[] = []; for (let i = from; i + 8 <= to;) { let n = d.getUint32(i), h = 8; if (n === 1 && i + 16 <= to) { n = d.getUint32(i + 8) * 2 ** 32 + d.getUint32(i + 12); h = 16; } else if (n === 0) n = to - i; if (n < h || i + n > to) break; l.push({ t: name(i + 4), at: i, in: i + h, end: i + n }); i += n; } return l; };
  const blank = (x: { at: number; in: number; end: number }) => { b.set([102, 114, 101, 101], x.at + 4); b.fill(0, x.in, x.end); };
  const walk = (from: number, to: number) => { for (const x of boxes(from, to)) {
    if (['udta', 'meta', 'uuid'].includes(x.t)) blank(x);
    else if (x.t === 'trak') { const m = boxes(x.in, x.end).find((y) => y.t === 'mdia'), h = m && boxes(m.in, m.end).find((y) => y.t === 'hdlr'); if (h && name(h.in + 8) === 'meta') blank(x); else walk(x.in, x.end); }
    else if (x.t === 'moov') walk(x.in, x.end);
  } };
  walk(0, b.length); return b;
}

/** Prépare une vidéo : on vérifie qu'elle se lit, on en tire l'image d'attente, et on la nettoie. */
export async function film(file: Blob): Promise<{ film: Blob; blob: Blob; w: number; h: number }> {
  if (file.size > HEAVY) throw new Error(tr('Cette vidéo est trop lourde : 50 Mo au plus, soit environ 20 secondes. Raccourcissez-la dans votre galerie.'));
  const b = new Uint8Array(await file.arrayBuffer()), webm = b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf, tag = String.fromCharCode(...b.slice(4, 8)), bad = () => new Error(tr('Cette vidéo n’est pas lisible. Essayez un MP4.'));
  if (!webm && !['ftyp', 'moov', 'wide', 'mdat', 'free', 'skip'].includes(tag)) throw bad();
  const clean = new Blob([webm ? b : quiet(b)] as BlobPart[], { type: webm ? 'video/webm' : 'video/mp4' }), url = URL.createObjectURL(clean), v = document.createElement('video');
  const until = (ev: string, act: () => void) => new Promise<void>((ok, no) => { const t = setTimeout(() => no(bad()), 15000); v.addEventListener(ev, () => { clearTimeout(t); ok(); }, { once: true }); v.addEventListener('error', () => { clearTimeout(t); no(bad()); }, { once: true }); act(); });
  try {
    v.muted = true; v.playsInline = true; v.preload = 'auto';
    await until('loadedmetadata', () => { v.src = url; v.load(); }); if (Number.isFinite(v.duration) && v.duration > LONG + 1) throw new Error(tr('Une minute au plus par vidéo.')); if (!v.videoWidth) throw bad();
    await until('seeked', () => { v.currentTime = Number.isFinite(v.duration) ? Math.min(0.4, v.duration / 3) : 0.1; }); if (v.readyState < 2) await until('canplay', () => {});
    const k = Math.min(1, 1600 / Math.max(v.videoWidth, v.videoHeight)), c = document.createElement('canvas'); c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k); c.getContext('2d')!.drawImage(v, 0, 0, c.width, c.height);
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', 0.88)); if (!blob || Math.min(c.width, c.height) < 100) throw bad();
    return { film: clean, blob, w: c.width, h: c.height };
  } finally { v.removeAttribute('src'); v.load(); URL.revokeObjectURL(url); }
}
