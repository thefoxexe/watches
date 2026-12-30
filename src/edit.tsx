import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Choose, type Step } from './choose';
import { useApp } from './lib/app';
import { db, get, official, photoUrl, slides, type Post } from './lib/db';
import { amend, forget } from './lib/keep';
import type { Sort } from './models';
import { Picker, sendPics, usePics, type Pic } from './pics';
import { Icon } from './ui';
import { tr } from './lib/i18n';

/** Efface du stockage les fichiers qu'aucune autre page n'utilise. */
const sweep = (files: string[] | null) => { if (files?.length) db.storage.from('photos').remove(files).then(() => {}, () => {}); };
/** Les trois points d'une publication : modifier les photos, le texte et la montre, ou supprimer. */
export default function Edit({ p, close, saved, gone }: { p: Post; close: () => void; saved: (x: Partial<Post>) => void; gone: () => void }) {
  const { attempt, brandName } = useApp(), ref = useRef<HTMLDialogElement>(null), text = useRef<HTMLTextAreaElement>(null), [step, setStep] = useState<'menu' | 'edit' | 'sure'>('menu'), [ask, setAsk] = useState<Step | ''>(''), [busy, setBusy] = useState(false);
  const [cap, setCap] = useState(p.caption), [v, setV] = useState<Sort>({ brand: p.brand === 'horlogerie' ? '' : p.brand, model: p.model, ref: '' });
  const s = usePics(slides(p)), was = slides(p).map((y) => y.p).join();
  useEffect(() => { ref.current?.showModal(); }, []);
  useEffect(() => { const t = text.current; if (step === 'edit' && t) { t.focus(); t.setSelectionRange(t.value.length, t.value.length); } }, [step]);
  const save = async (e: FormEvent) => {
    e.preventDefault(); if (busy) return; const x = { brand: v.brand || 'horlogerie', model: v.model, caption: cap.trim() }; setBusy(true);
    const ok = await attempt(async () => { if (s.pics.map((y) => y.p).join() === was) { await get(db.rpc('edit_post', { id: p.id, ...x })); return true; }
      const pics: Pic[] = await Promise.all(s.pics.map(async (y, i) => (i && /^(site|montres)\//.test(y.p) ? { ...y, blob: await fetch(photoUrl(y.p)).then((r) => r.blob()) } : y))); // une photo du site ne peut être qu'en première place : ailleurs, on en envoie une copie
      await sendPics(p.author.id, pics, async (l) => { const [{ p: photo, w, h }, ...more] = l; sweep(await get<string[]>(db.rpc('edit_post', { id: p.id, ...x, photos: l }))); Object.assign(x, { photo, w, h, more }); }); return true; }, tr('C’est modifié.')); setBusy(false);
    if (ok) { amend(p.id, x); saved(x); ref.current?.close(); }
  };
  const drop = async () => {
    if (busy) return; setBusy(true);
    const ok = await attempt(async () => { await get(db.from('posts').delete().eq('id', p.id)); db.rpc('unused', { files: slides(p).map((x) => x.p) }).then((q) => sweep(q.data), () => {}); return true; }, tr('Supprimé.')); setBusy(false);
    if (ok) { forget(p.id); ref.current?.close(); gone(); }
  };
  return <><dialog ref={ref} className="edit" onClose={(e) => { if (e.target === e.currentTarget) close(); }} onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }} aria-label={step === 'edit' ? tr('Modifier la publication') : tr('Plus d’options')}>
    {step === 'edit' ? <form onSubmit={save}><div className="between"><h2>{tr('Modifier la publication')}</h2><button type="button" onClick={() => ref.current?.close()} aria-label={tr('Fermer')}><Icon n="x" /></button></div>
      <Picker s={s} id="e-file" slim />
      <label>{tr('Votre texte')}<textarea ref={text} rows={4} maxLength={1000} value={cap} onChange={(e) => setCap(e.target.value)} /></label>
      {!official(p.author.id) && <div className="what"><button type="button" className="pick" onClick={() => setAsk('brand')}><small>{tr('Marque')}</small>{v.brand ? brandName(v.brand) : tr('Choisir')}</button><button type="button" className="pick" disabled={!v.brand} onClick={() => setAsk('model')}><small>{tr('Modèle')}</small>{v.model || tr('Choisir')}</button></div>}
      <button className="btn" disabled={busy || s.busy || !s.pics.length}>{busy ? tr('Envoi…') : tr('Enregistrer')}</button></form>
    : <div className="list">{step === 'sure' ? <><p>{tr('Supprimer cette publication ? Ses commentaires partiront avec.')}</p><button type="button" className="warn" disabled={busy} onClick={drop}>{tr('Oui, supprimer')}</button></> : <><button type="button" onClick={() => setStep('edit')}>{tr('Modifier')}</button><button type="button" className="warn" onClick={() => setStep('sure')}>{tr('Supprimer')}</button></>}<button type="button" onClick={() => ref.current?.close()}>{tr('Annuler')}</button></div>}</dialog>
    {ask && <Choose key={ask} photo={photoUrl(p.photo)} start={v} at={ask} done={(x) => { setV(x); setAsk(''); }} close={() => setAsk('')} />}</>;
}
