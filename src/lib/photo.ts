/** Réduit une photo à 900 px et la réencode en JPEG, ce qui retire aussi ses métadonnées (lieu, appareil). */
export async function shrink(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    for (const [size, q] of [[900, 0.82], [700, 0.7], [500, 0.6]]) {
      const k = Math.min(1, size / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
      const g = c.getContext('2d')!;
      g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
      const out = c.toDataURL('image/jpeg', q);
      if (out.length < 300_000) return out;
    }
    throw new Error('image trop lourde');
  } finally { URL.revokeObjectURL(url); }
}
