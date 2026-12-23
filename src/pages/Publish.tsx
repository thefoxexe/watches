import { useEffect, useState, type FormEvent } from 'react';
import { go, useApp, useData } from '../lib/app';
import { db, get, type Contest } from '../lib/db';
import { shrink } from '../lib/util';
import { BrandSelect, Icon } from '../ui';

export function Publish() {
  const { me, attempt, toast, reloadMe } = useApp(), [pic, setPic] = useState<{ blob: Blob; w: number; h: number; url: string } | null>(null), [busy, setBusy] = useState(''), [over, setOver] = useState(false);
  const c = useData(async () => { const now = new Date().toISOString(); const [open, mine] = await Promise.all([get<Contest[]>(db.from('contests').select('*').lte('starts_at', now).gte('ends_at', now)), get<{ contest: string }[]>(db.from('entries').select('contest').eq('author', me!.id))]); return open.filter((x) => !mine.some((m) => m.contest === x.id)); }, [me!.id]);
  useEffect(() => () => { if (pic) URL.revokeObjectURL(pic.url); }, [pic]);
  const pick = (f?: File | null) => { if (f) { setBusy('Préparation de la photo…'); attempt(async () => { const s = await shrink(f); setPic({ ...s, url: URL.createObjectURL(s.blob) }); }).then(() => setBusy('')); } };
  const send = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); if (busy) return; if (!pic) return toast('Choisissez d’abord une photo.');
    const f = new FormData(e.currentTarget), s = (k: string) => String(f.get(k) ?? '').trim(), path = `${me!.id}/${crypto.randomUUID()}.jpg`; let id = '';
    setBusy('Publication…');
    const ok = await attempt(async () => {
      const up = await db.storage.from('photos').upload(path, pic.blob, { contentType: 'image/jpeg', cacheControl: '31536000' });
      if (up.error) throw new Error('La photo n’a pas pu être envoyée. Réessayez.');
      try { id = (await get<{ id: string }>(db.from('posts').insert({ photo: path, w: pic.w, h: pic.h, brand: s('brand'), model: s('model'), caption: s('caption') }).select('id').single())).id; }
      catch (x) { await db.storage.from('photos').remove([path]); throw x; }
    });
    if (ok) {
      const extra = await Promise.all([
        s('contest') && attempt(() => get(db.from('entries').insert({ contest: s('contest'), post: id }))),
        s('own') && s('model') && attempt(() => get(db.from('watches').insert({ brand: s('brand'), model: s('model') }))),
      ]);
      if (!extra.includes(false)) toast('C’est en ligne.');
      reloadMe(); go(`/photo/${id}`, true);
    }
    setBusy('');
  };
  return (
    <form className="wrap page publish" onSubmit={send}>
      <h1>Publier une photo</h1>
      <label className="drop" data-over={over} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); pick(e.dataTransfer.files[0]); }}>
        {pic ? <img src={pic.url} alt="Aperçu de votre photo" /> : <span><Icon n="plus" /><b>Choisir une photo</b><small>ou la déposer ici</small></span>}
        <input id="f-file" type="file" accept="image/*" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ''; }} />
      </label>
      <div className="fields">
        <label>Marque<BrandSelect /></label>
        <label>Modèle<input id="f-model" name="model" maxLength={60} placeholder="Submariner Date, Tank, SKX007…" /></label>
        <label>Légende<textarea id="f-cap" name="caption" rows={4} maxLength={1000} placeholder="Son histoire, votre journée, un détail du cadran" /></label>
        {!!c.data?.length && <label>Concours<select name="contest" id="f-contest" defaultValue=""><option value="">Ne pas participer</option>{c.data.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}</select></label>}
        <label className="check"><input type="checkbox" name="own" />Ajouter cette montre à mon coffret</label>
        <label className="check"><input type="checkbox" required />C’est ma photo et ma montre</label>
        <button className="btn" disabled={!!busy}>{busy || 'Publier'}</button>
        <p className="mut">La position GPS enregistrée par votre téléphone est retirée de la photo avant l’envoi.</p>
      </div>
    </form>
  );
}
