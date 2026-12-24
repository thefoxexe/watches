import { useEffect, useRef, useState, type FormEvent } from 'react';
import { NONE, Choose, Tag, type Step } from '../choose';
import { A, useApp, useData } from '../lib/app';
import { db, get, photoUrl, slides, type Post, type Who } from '../lib/db';
import type { Sort } from '../models';
import { Picker, sendPics, usePics } from '../pics';
import { Avatar, By, Wait } from '../ui';

/* Les comptes animés par 10-10 : publier à leur nom, maintenant ou plus tard. Réservé à l'équipe, la base refuse tout autre compte. Page interne, en français. */
type Mine = Who & { posts: number };
type Plan = Pick<Post, 'id' | 'photo' | 'w' | 'h' | 'more' | 'brand' | 'model' | 'caption'> & { at: string; author: Who };
const when = (d: string) => new Date(d).toLocaleString('fr-CH', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const local = (d: Date) => new Date(+d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);

export function Desk() {
  const q = useData(() => Promise.all([
    get<Mine[]>(db.from('profiles').select('id,handle,name,avatar,posts').gte('id', '00000000-0000-4000-8000-100000000000').lte('id', '00000000-0000-4000-8000-1000000000ff')),
    get<Plan[]>(db.from('planned').select('id,photo,w,h,more,brand,model,caption,at,author:profiles!author(id,handle,name,avatar)').order('at')),
  ]), []);
  const [who, setWho] = useState(''), [turn, setTurn] = useState(0);
  if (!q.data) return <Wait error={q.error} />;
  const [all, plans] = q.data, mine = [...all].sort((a, b) => a.name.localeCompare(b.name, 'fr')), one = mine.find((m) => m.id === who);
  return <div className="wrap page desk"><div className="head"><h1>Mes comptes</h1><A className="btn line" href="/statistiques">Statistiques</A></div>
    <p className="mut">Choisissez un compte, puis publiez à son nom. Vous seul voyez cette page.</p>
    <div className="who" role="group" aria-label="Compte">{mine.map((m) => { const n = plans.filter((p) => p.author.id === m.id).length; return <button key={m.id} type="button" aria-pressed={who === m.id} onClick={() => setWho(m.id)}><Avatar who={m} size={44} /><span><b>{m.name}</b><small>{m.posts} photo{m.posts > 1 ? 's' : ''}{n ? `, ${n} prévue${n > 1 ? 's' : ''}` : ''}</small></span></button>; })}</div>
    {one && <Write key={turn} who={one} done={() => { setTurn((n) => n + 1); q.load(); }} />}
    <h2>Publications prévues</h2>{plans.length ? <ul className="plans">{plans.map((p) => <Row key={p.id} p={p} load={q.load} />)}</ul> : <p className="mut">Rien de prévu.</p>}</div>;
}
function Write({ who, done }: { who: Mine; done: () => void }) {
  const { attempt, toast, brandName } = useApp(), s = usePics(), [v, setV] = useState<Sort>(NONE), [ask, setAsk] = useState<Step | ''>(''), [cap, setCap] = useState(''), [later, setLater] = useState(false), [at, setAt] = useState(() => local(new Date(Date.now() + 36e5))), [busy, setBusy] = useState(false), box = useRef<HTMLFormElement>(null);
  useEffect(() => { if (matchMedia('(max-width: 760px)').matches) box.current?.scrollIntoView({ block: 'center' }); }, [who.id]);
  const send = async (e: FormEvent) => {
    e.preventDefault(); if (busy || s.busy || !s.pics.length) return;
    const day = new Date(at); if (later && !(+day > Date.now())) return toast('Choisissez une date à venir.');
    setBusy(true);
    const ok = await attempt(() => sendPics(who.id, s.pics, (pics) => get(db.rpc('post_as', { who: who.id, pics, brand: v.brand || 'horlogerie', model: v.model, caption: cap, at: later ? day.toISOString() : null }))).then(() => true));
    setBusy(false); if (ok) { toast(later ? `Prévu pour ${when(day.toISOString())}.` : `Publié par ${who.name}.`); done(); }
  };
  return <form ref={box} className="as-one" onSubmit={send}><Picker s={s} ready={() => { if (!v.brand) setAsk('brand'); }} over={<Tag v={v} onClick={() => setAsk('brand')} />} />
    {!!s.pics.length && <div className="fields"><p>Au nom de <b>{who.name}</b> <span className="mut">@{who.handle}</span></p>
      <div className="two"><div>Marque<button type="button" className="pick" onClick={() => setAsk('brand')}>{v.brand ? brandName(v.brand) : 'Choisir'}</button></div><div>Modèle<button type="button" className="pick" disabled={!v.brand} onClick={() => setAsk('model')}>{v.model || 'Choisir'}</button></div></div>
      <label>Légende, si vous voulez<textarea rows={3} maxLength={1000} value={cap} onChange={(e) => setCap(e.target.value)} /></label>
      <label className="switch"><span><b>Prévoir pour plus tard</b><small>Elle paraîtra toute seule, à la minute choisie</small></span><input type="checkbox" role="switch" checked={later} onChange={(e) => setLater(e.target.checked)} /></label>
      {later && <label>Date et heure<input type="datetime-local" required min={local(new Date())} value={at} onChange={(e) => setAt(e.target.value)} /></label>}
      <button className="btn go" disabled={busy || s.busy}>{busy ? 'Envoi…' : later ? 'Prévoir' : 'Publier maintenant'}</button></div>}
    {ask && <Choose key={ask} photo={s.pics[0]?.p} start={v} at={ask} done={(x) => { setV(x); setAsk(''); }} close={() => setAsk('')} />}</form>;
}
function Row({ p, load }: { p: Plan; load: () => void }) {
  const { attempt, toast, brandName } = useApp(), [sure, setSure] = useState(false);
  const drop = async () => { if (!sure) return setSure(true); let gone: { id: string }[] = []; if (!(await attempt(async () => { gone = await get(db.from('planned').delete().eq('id', p.id).select('id')); }))) return;
    if (!gone.length) toast('Elle vient de paraître.'); else { const own = slides({ ...p } as unknown as Post).map((x) => x.p).filter((x) => !/^(site|montres)\//.test(x)); if (own.length) db.storage.from('photos').remove(own); toast('Publication annulée.'); } load(); };
  return <li><img src={photoUrl(p.photo)} alt="" width={84} height={84} loading="lazy" /><div><By who={p.author}>{when(p.at)}</By><p><b>{brandName(p.brand)}</b> {p.model}{p.caption && <><br />{p.caption}</>}</p></div><button type="button" className="btn line" onClick={drop} onBlur={() => setSure(false)}>{sure ? 'Confirmer' : 'Annuler'}</button></li>;
}
