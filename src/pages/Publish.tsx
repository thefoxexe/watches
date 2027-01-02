import { soon } from '../lib/ten';
import { playing } from '../lib/game';
import { useState, type FormEvent } from 'react';
import { offer } from '../lib/keep';
import { NONE, Choose, Tag, type Step } from '../choose';
import { A, go, useApp, useData } from '../lib/app';
import { catalog } from '../lib/catalog';
import { db, get, photoUrl, type Watch } from '../lib/db';
import { flat, range } from '../lib/watches';
import type { Sort } from '../models';
import { launch } from '../motion';
import { Picker, sendPics, usePics } from '../pics';
import { Icon } from '../ui';
import { tr, mark } from '../lib/i18n';

const SPARKS = [mark('Au poignet aujourd’hui'), mark('Ma toute première'), mark('Enfin trouvée'), mark('Un héritage'), mark('Nouveau bracelet')];
/** Une photo, la montre choisie du doigt, un mot. Seule la photo est obligatoire. */
export function Publish() {
  const { me, attempt, toast, reloadMe, brandName } = useApp(), s = usePics(), [busy, setBusy] = useState(false), [pick, setPick] = useState(new URLSearchParams(location.search).get('montre') ?? ''), [other, setOther] = useState<Sort>(NONE), [ask, setAsk] = useState<Step | ''>(''), [keep, setKeep] = useState(false), [cap, setCap] = useState('');
  const mine = useData(() => get<Watch[]>(db.from('watches').select('*').eq('owner', me!.id).order('created_at', { ascending: false })), []).data ?? [], w = mine.find((x) => x.id === pick), v: Sort = w ? { brand: w.brand, model: w.model, ref: w.ref } : other, on = s.pics.length > 0, own = keep && !w && !!v.brand;
  const choose = (x: Sort, m?: Watch) => { setPick(m?.id ?? ''); setOther(x); setAsk(''); if (!x.brand) setKeep(false); };
  // Pour la collection, il faut un modèle ; la référence est proposée si le catalogue la connaît.
  const collect = async (yes: boolean) => { setKeep(yes); if (!yes) return; if (!v.model) return setAsk('model'); if (!v.ref && range(await catalog(), v.brand).some((l) => flat(l.name) === flat(v.model) && l.refs.length > 1)) setAsk('ref'); };
  const send = async (e: FormEvent) => {
    e.preventDefault(); if (busy || s.busy || !on) return; if (own && !v.model) { setAsk('model'); return toast(tr('Choisissez le modèle pour l’ajouter à votre collection.')); }
    const { model, ref } = v, brand = v.brand || 'horlogerie'; let id = '', img = ''; setBusy(true);
    const ok = await launch({ img: s.pics[0].p, ticks: 60, wait: tr('Publication…'), ok: tr('C’est en ligne.'), sub: v.brand ? `${brandName(brand)} ${model}`.trim() : undefined }, async () => {
      if (!(await attempt(() => sendPics(me!.id, s.pics, async ([a, ...more]) => { img = photoUrl(a.p); id = (await get<{ id: string }>(db.from('posts').insert({ photo: a.p, w: a.w, h: a.h, more, brand, model, caption: cap.trim(), ...(w ? { watch: w.id } : {}) }).select('id').single())).id; })))) return false;
      // La collection garde sa propre copie : supprimer la publication ne la vide pas.
      if (own) await attempt(() => sendPics(me!.id, s.pics.slice(0, 1), async (photos) => { const n = await get<{ id: string }>(db.from('watches').insert({ brand, model, ref, photos }).select('id').single()); await get(db.from('posts').update({ watch: n.id }).eq('id', id)); }));
      return true;
    });
    if (ok) { if (!me!.num) get<{ num: number | null } | null>(db.from('profiles').select('num').eq('id', me!.id).maybeSingle()).then((p) => { if (p?.num) toast(tr('Le N° {0} est à vous.', String(p.num).padStart(3, '0'))); }, () => {}); reloadMe(); go(playing() ? '/concours' : `/photo/${id}`, true); offer('photo', { img, name: v.brand ? `${brandName(brand)} ${model}`.trim() : undefined }); }
    setBusy(false);
  };
  return <form className="wrap page publish" data-on={on} onSubmit={send}>
    <h1>{on ? tr('Votre publication') : tr('Montrez votre montre')}</h1><Picker s={s} ready={() => { if (!v.brand) setAsk('brand'); }} over={<Tag v={v} onClick={() => setAsk('brand')} />} />
    {on ? <div className="fields">
      <label>{tr('Un mot')}<textarea id="f-cap" rows={4} maxLength={1000} value={cap} onChange={(e) => setCap(e.target.value)} placeholder={tr('Son histoire, votre journée, un détail du cadran')} /></label>
      {!cap && <ul className="pills sparks" aria-label={tr('Pour commencer')}>{SPARKS.map((x) => tr(x)).map((t) => <li key={t}><button type="button" onClick={() => { setCap(`${t}. `); document.getElementById('f-cap')?.focus(); }}>{t}</button></li>)}</ul>}
      {!w && v.brand && <label className="switch"><span><b>{tr('Ajouter à ma collection')}</b><small>{tr('Une fiche à son nom, sur votre profil')}</small></span><input type="checkbox" name="own" role="switch" checked={keep} onChange={(e) => collect(e.target.checked)} /></label>}
      <button className="btn go" disabled={busy || s.busy}>{busy ? tr('Publication…') : tr('Publier')}</button>
      <p className="mut">{tr('En publiant, vous confirmez que ces photos et cette montre sont à vous. La position GPS est retirée des photos avant l’envoi.')}</p>
    </div> : !soon() && <p className="mut also"><A href="/now"><Icon n="bolt" />{tr('Plutôt en direct, pour aujourd’hui : What are you wearing?')}</A></p>}
    {ask && <Choose key={ask} photo={s.pics[0]?.p} start={v} at={ask} mine={mine} need={ask !== 'brand'} refs={keep} done={choose} close={() => { setAsk(''); if (!v.model) setKeep(false); }} />}
  </form>;
}
