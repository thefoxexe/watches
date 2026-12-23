import { useState, type FormEvent } from 'react';
import { A, go, useApp, useData } from '../lib/app';
import { db, get, type Watch } from '../lib/db';
import { Picker, sendPics, usePics } from '../pics';
import { Which } from '../models';
import { launch } from '../motion';

export function Publish() {
  const { me, attempt, toast, reloadMe, brandName } = useApp(), s = usePics(), [busy, setBusy] = useState(false), [pick, setPick] = useState(new URLSearchParams(location.search).get('montre') ?? '');
  const mine = useData(() => get<Watch[]>(db.from('watches').select('*').eq('owner', me!.id).order('created_at', { ascending: false })), []).data ?? [], w = mine.find((x) => x.id === pick);
  const send = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); if (busy || s.busy) return; if (!s.pics.length) return toast('Choisissez d’abord une photo.');
    const f = new FormData(e.currentTarget), v = (k: string) => String(f.get(k) ?? '').trim(), brand = w?.brand ?? v('brand'), model = w?.model ?? v('model'); let id = '';
    if (f.get('own') && !model) return toast('Indiquez le modèle pour l’ajouter à votre collection.');
    setBusy(true);
    const ok = await launch({ img: s.pics[0].p, ticks: 60, wait: 'Publication…', ok: 'C’est en ligne.', sub: `${brandName(brand)} ${model}`.trim() }, async () => {
      if (!(await attempt(() => sendPics(me!.id, s.pics, async ([a, ...more]) => { id = (await get<{ id: string }>(db.from('posts').insert({ photo: a.p, w: a.w, h: a.h, more, brand, model, caption: v('caption'), ...(w ? { watch: w.id } : {}) }).select('id').single())).id; })))) return false;
      // La collection garde sa propre copie : supprimer la publication ne la vide pas.
      if (f.get('own')) await attempt(() => sendPics(me!.id, s.pics.slice(0, 1), async (photos) => { const n = await get<{ id: string }>(db.from('watches').insert({ brand, model, ref: v('ref'), photos }).select('id').single()); await get(db.from('posts').update({ watch: n.id }).eq('id', id)); }));
      return true;
    });
    if (ok) { reloadMe(); go(`/photo/${id}`, true); }
    setBusy(false);
  };
  return <form className="wrap page publish" onSubmit={send}>
    <header className="between"><h1>Nouvelle publication</h1><A className="text" href="/now">What are you wearing? En direct, 24 h</A></header><Picker s={s} />
    <div className="fields">
      {!!mine.length && <label>Dans votre collection<select id="f-watch" value={pick} onChange={(e) => setPick(e.target.value)}><option value="">Une autre montre</option>{mine.map((x) => <option key={x.id} value={x.id}>{brandName(x.brand)} {x.model}</option>)}</select></label>}
      {!w && <Which optional />}
      <label>Légende<textarea id="f-cap" name="caption" rows={4} maxLength={1000} placeholder="Son histoire, votre journée, un détail du cadran" /></label>
      {!w && <label className="check"><input type="checkbox" name="own" />Ajouter cette montre à ma collection</label>}
      <label className="check"><input type="checkbox" required />Ce sont mes photos et ma montre</label>
      <button className="btn" disabled={busy || s.busy}>{busy ? 'Publication…' : 'Publier'}</button>
      <p className="mut">La position GPS enregistrée par votre téléphone est retirée des photos avant l’envoi.</p>
    </div>
  </form>;
}
