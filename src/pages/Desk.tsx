import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Camera, Crop, native, takePhoto, type Shot } from '../camera';
import { NONE, Choose, Shutter, Tag, type Step } from '../choose';
import { Film } from '../film';
import { A, useApp, useData } from '../lib/app';
import { db, get, photoUrl, slides, official, type Post, type Who } from '../lib/db';
import type { Sort } from '../models';
import { Picker, sendPics, usePics } from '../pics';
import { Avatar, By, Wait } from '../ui';
import { Inbox, local, CollectionAs, NewAs, ProfileAs, React, Subs, TopicAs } from '../as';

/* Les comptes animés par 10-10 : publier ou mettre une story à leur nom, maintenant ou plus tard. Réservé à l'équipe, la base refuse tout autre compte. Page interne, en français. */
type Mine = Who & { posts: number };
type Plan = Pick<Post, 'id' | 'photo' | 'w' | 'h' | 'more' | 'model' | 'caption'> & { brand: string | null; story: boolean; at: string; author: Who; url: string };
type Live = { id: string; photo: string; author: string; until: string };
const box = () => db.storage.from('moments');
const when = (d: string) => new Date(d).toLocaleString('fr-CH', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
type Words = { id: string; body: string; at: string; author: Who; thread: { id: string; title: string } | null; post: { id: string; photo: string; model: string } | null };

export function Desk() {
  const q = useData(async () => { const [mine, plans, live, words] = await Promise.all([
    get<Mine[]>(db.from('profiles').select('id,handle,name,avatar,posts').gte('id', '00000000-0000-4000-8000-100000000000').lte('id', '00000000-0000-4000-8000-1000000000ff')),
    get<Plan[]>(db.from('planned').select('id,photo,w,h,more,brand,model,caption,story,at,author:profiles!author(id,handle,name,avatar)').order('at')),
    get<Live[]>(db.from('moments').select('id,photo,author,until').gte('author', '00000000-0000-4000-8000-100000000000').lte('author', '00000000-0000-4000-8000-1000000000ff')),
    get<Words[]>(db.from('planned_words').select('id,body,at,author:profiles!author(id,handle,name,avatar),thread:threads!thread(id,title),post:posts!post(id,photo,model)').order('at')),
  ]);
    const old = live.filter((x) => Date.now() > +new Date(x.until)), now = live.filter((x) => !old.includes(x)), secret = plans.filter((p) => p.story).map((p) => p.photo);
    if (old.length) box().remove(old.map((x) => x.photo)).then((r) => { if (!r.error) return get(db.from('moments').delete().in('id', old.map((x) => x.id))); }).catch(() => {}); // passées : effacées pour de bon
    const urls = new Map((secret.length ? (await box().createSignedUrls(secret, 3600)).data ?? [] : []).map((x) => [x.path, x.signedUrl]));
    return [mine, plans.map((p) => ({ ...p, url: p.story ? urls.get(p.photo) ?? '' : photoUrl(p.photo) })), now, words] as const; }, []);
  const [who, setWho] = useState(''), [turn, setTurn] = useState(0), [mode, setMode] = useState<'post' | 'story' | 'react' | 'subs' | 'topic' | 'edit' | 'own'>('post'), [fresh, setFresh] = useState(false);
  if (!q.data) return <Wait error={q.error} />;
  const [all, plans, live, words] = q.data, mine = [...all].sort((a, b) => +official(b.id) - +official(a.id) || a.name.localeCompare(b.name, 'fr')), one = mine.find((m) => m.id === who), done = () => { setTurn((n) => n + 1); q.load(); };
  return <div className="wrap page desk"><div className="head"><h1>Mes comptes</h1><A className="btn line" href="/statistiques">Statistiques</A></div>
    <Inbox /><div className="between"><h2>Agir avec un compte</h2><button type="button" className="btn line" onClick={() => setFresh(!fresh)}>Nouveau compte</button></div>{fresh && <NewAs close={() => setFresh(false)} made={async (id) => { await q.load(); setWho(id); setMode('edit'); setFresh(false); }} />}
    <p className="mut">Choisissez un compte, puis publiez, réagissez ou abonnez-vous à son nom. Vous seul voyez cette page.</p>
    <div className="who" role="group" aria-label="Compte">{mine.map((m) => { const n = plans.filter((p) => p.author.id === m.id).length, s = live.filter((x) => x.author === m.id).length; return <button key={m.id} type="button" aria-pressed={who === m.id} onClick={() => { setWho(m.id); if (official(m.id) && mode === 'own') setMode('post'); }}><Avatar who={m} size={44} /><span><b>{m.name}{official(m.id) && ' ✓'}</b><small>{m.posts} photo{m.posts > 1 ? 's' : ''}{n ? `, ${n} prévue${n > 1 ? 's' : ''}` : ''}{s ? `, ${s} story en ligne` : ''}</small></span></button>; })}</div>
    {one && <><div className="kind" role="group" aria-label="Que faire ?"><button type="button" aria-pressed={mode === 'post'} onClick={() => setMode('post')}><b>Publication</b><small>Reste sur le profil</small></button><button type="button" aria-pressed={mode === 'story'} onClick={() => setMode('story')}><b>Story</b><small>{official(one.id) ? 'Visible 24 heures, par tout le monde' : 'Visible jusqu’au prochain 10-10'}</small></button>{!official(one.id) && <button type="button" aria-pressed={mode === 'own'} onClick={() => setMode('own')}><b>Collection</b><small>Ses montres</small></button>}<button type="button" aria-pressed={mode === 'react'} onClick={() => setMode('react')}><b>Réagir</b><small>Aimer, commenter</small></button><button type="button" aria-pressed={mode === 'subs'} onClick={() => setMode('subs')}><b>S’abonner</b><small>Suivre des membres</small></button><button type="button" aria-pressed={mode === 'topic'} onClick={() => setMode('topic')}><b>Discussion</b><small>Ouvrir un sujet</small></button><button type="button" aria-pressed={mode === 'edit'} onClick={() => setMode('edit')}><b>Profil</b><small>Nom, pseudo, photo</small></button></div>
      {mode === 'own' && !official(one.id) ? <CollectionAs key={one.id} who={one} /> : mode === 'topic' ? <TopicAs key={one.id} who={one} /> : mode === 'edit' ? <ProfileAs key={one.id} who={one} load={q.load} /> : mode === 'subs' ? <Subs key={one.id} who={one} /> : mode === 'react' ? <React who={one} /> : mode === 'story' ? <Tell key={`s${turn}`} who={one} done={done} /> : <Write key={turn} who={one} done={done} />}</>}
    <h2>Publications prévues</h2>{plans.length ? <ul className="plans">{plans.map((p) => <Row key={p.id} p={p} load={q.load} />)}</ul> : <p className="mut">Rien de prévu.</p>}
    {!!words.length && <><h2>Réponses prévues</h2><ul className="plans">{words.map((w) => <Word key={w.id} w={w} load={q.load} />)}</ul></>}</div>;
}
function Write({ who, done }: { who: Mine; done: () => void }) {
  const news = official(who.id); // le compte officiel annonce : une photo et un texte, pas de montre
  const { attempt, toast, brandName } = useApp(), s = usePics(), [v, setV] = useState<Sort>(NONE), [ask, setAsk] = useState<Step | ''>(''), [cap, setCap] = useState(''), [later, setLater] = useState(false), [at, setAt] = useState(() => local(new Date(Date.now() + 36e5))), [busy, setBusy] = useState(false), box = useRef<HTMLFormElement>(null);
  useEffect(() => { if (matchMedia('(max-width: 760px)').matches) box.current?.scrollIntoView({ block: 'center' }); }, [who.id]);
  const send = async (e: FormEvent) => {
    e.preventDefault(); if (busy || s.busy || !s.pics.length) return;
    const day = new Date(at); if (later && !(+day > Date.now())) return toast('Choisissez une date à venir.');
    setBusy(true);
    const ok = await attempt(() => sendPics(who.id, s.pics, (pics) => get(db.rpc('post_as', { who: who.id, pics, brand: v.brand || 'horlogerie', model: v.model, caption: cap, at: later ? day.toISOString() : null }))).then(() => true));
    setBusy(false); if (ok) { toast(later ? `Prévu pour ${when(day.toISOString())}.` : `Publié par ${who.name}.`); done(); }
  };
  return <form ref={box} className="as-one" onSubmit={send}><Picker s={s} ready={() => { if (!v.brand && !news) setAsk('brand'); }} over={!news && <Tag v={v} onClick={() => setAsk('brand')} />} />
    {!!s.pics.length && <div className="fields"><p>Au nom de <b>{who.name}</b> <span className="mut">@{who.handle}</span></p>
      {!news && <div className="two"><div>Marque<button type="button" className="pick" onClick={() => setAsk('brand')}>{v.brand ? brandName(v.brand) : 'Choisir'}</button></div><div>Modèle<button type="button" className="pick" disabled={!v.brand} onClick={() => setAsk('model')}>{v.model || 'Choisir'}</button></div></div>}
      <label>{news ? 'Votre texte' : 'Légende, si vous voulez'}<textarea rows={news ? 6 : 3} maxLength={1000} value={cap} onChange={(e) => setCap(e.target.value)} /></label>
      <label className="switch"><span><b>Prévoir pour plus tard</b><small>Elle paraîtra toute seule, à la minute choisie</small></span><input type="checkbox" role="switch" checked={later} onChange={(e) => setLater(e.target.checked)} /></label>
      {later && <label>Date et heure<input type="datetime-local" required min={local(new Date())} value={at} onChange={(e) => setAt(e.target.value)} /></label>}
      <button className="btn go" disabled={busy || s.busy}>{busy ? 'Envoi…' : later ? 'Prévoir' : 'Publier maintenant'}</button></div>}
    {ask && <Choose key={ask} photo={s.pics[0]?.p} start={v} at={ask} done={(x) => { setV(x); setAsk(''); }} close={() => setAsk('')} />}</form>;
}
/** Une story au nom du compte : une seule photo, en hauteur, prise ou choisie. */
function Tell({ who, done }: { who: Mine; done: () => void }) {
  const { attempt, toast, brandName } = useApp(), [raw, setRaw] = useState<Blob | null>(null), [shot, setShot] = useState<(Shot & { url: string }) | null>(null), [cam, setCam] = useState(false), [v, setV] = useState<Sort>(NONE), [ask, setAsk] = useState<Step | ''>(''), [line, setLine] = useState(''), [later, setLater] = useState(false), [at, setAt] = useState(() => local(new Date(Date.now() + 36e5))), [busy, setBusy] = useState(false);
  useEffect(() => () => { if (shot) URL.revokeObjectURL(shot.url); }, [shot]);
  const keep = (s: Shot) => setShot({ ...s, url: URL.createObjectURL(s.blob) }), take = async () => { if (!native()) return setCam(true); const f = await takePhoto(); if (f) setRaw(f); };
  const file = <input id="s-file" type="file" accept="image/*" onChange={(e) => { setRaw(e.target.files?.[0] ?? null); e.target.value = ''; }} />;
  const send = async (e: FormEvent) => {
    e.preventDefault(); if (busy || !shot) return;
    const day = new Date(at), photo = `${who.id}/${crypto.randomUUID()}.jpg`; if (later && !(+day > Date.now())) return toast('Choisissez une date à venir.');
    setBusy(true);
    const ok = await attempt(async () => {
      const up = await box().upload(photo, shot.blob, { contentType: 'image/jpeg' }); if (up.error) throw new Error('La photo n’a pas pu être envoyée. Réessayez.');
      try { await get(db.rpc('story_as', { who: who.id, photo, w: shot.w, h: shot.h, brand: v.brand || null, model: v.model, line, at: later ? day.toISOString() : null })); } catch (err) { await box().remove([photo]); throw err; }
    });
    setBusy(false); if (ok) { toast(later ? `Story prévue pour ${when(day.toISOString())}.` : `Story de ${who.name} en ligne jusqu’au prochain 10-10.`); done(); }
  };
  return <form className="as-one tell" onSubmit={send}>
    {shot ? <figure><img src={shot.url} alt="Aperçu de la story" width={shot.w} height={shot.h} />{!official(who.id) && <Tag v={v} empty="Quelle montre ?" onClick={() => setAsk('brand')} />}</figure> : <div className="drop"><span className="aim"><Film n="viseur" /></span><div className="stack-b"><Shutter onClick={take}>Prendre une photo</Shutter><label className="btn line">Choisir dans la galerie{file}</label></div></div>}
    {shot && <div className="fields"><p>Story de <b>{who.name}</b> <span className="mut">@{who.handle}</span></p>
      {!official(who.id) && <div className="two"><div>Marque<button type="button" className="pick" onClick={() => setAsk('brand')}>{v.brand ? brandName(v.brand) : 'Facultatif'}</button></div><div>Modèle<button type="button" className="pick" disabled={!v.brand} onClick={() => setAsk('model')}>{v.model || 'Facultatif'}</button></div></div>}
      <label>Un mot, si vous voulez<input maxLength={120} autoComplete="off" value={line} onChange={(e) => setLine(e.target.value)} /></label>
      <label className="switch"><span><b>Prévoir pour plus tard</b><small>Elle paraîtra toute seule, à la minute choisie, et disparaîtra {official(who.id) ? '24 heures après' : 'à 10 h 10'}</small></span><input type="checkbox" role="switch" checked={later} onChange={(e) => setLater(e.target.checked)} /></label>
      {later && <label>Date et heure<input type="datetime-local" required min={local(new Date())} value={at} onChange={(e) => setAt(e.target.value)} /></label>}
      <button className="btn go" disabled={busy}>{busy ? 'Envoi…' : later ? 'Prévoir la story' : 'Mettre en story'}</button><label className="btn line">Changer de photo{file}</label></div>}
    {cam && <Camera ratio={9 / 16} title="Story" done={(s) => { keep(s); setCam(false); }} close={() => setCam(false)} />}{raw && <Crop src={raw} only={9 / 16} done={keep} close={() => setRaw(null)} />}
    {ask && <Choose key={ask} photo={shot?.url} start={v} at={ask} done={(x) => { setV(x); setAsk(''); }} close={() => setAsk('')} />}</form>;
}
/** Une réponse ou un commentaire qui attend son heure. */
function Word({ w, load }: { w: Words; load: () => void }) {
  const { attempt, toast } = useApp(), [sure, setSure] = useState(false), [open, setOpen] = useState(false), [say, setSay] = useState(w.body), [at, setAt] = useState(() => local(new Date(w.at))), [busy, setBusy] = useState(false);
  const save = async (e: FormEvent) => { e.preventDefault(); if (busy || !say.trim()) return; const day = new Date(at); if (!(+day > Date.now())) return toast('Choisissez une date à venir.'); let found = false; setBusy(true); const ok = await attempt(async () => { found = await get<boolean>(db.rpc('edit_words', { id: w.id, say, at: day.toISOString() })); }); setBusy(false); if (ok) { toast(found ? 'C’est modifié.' : 'Elle vient de paraître.'); setOpen(false); load(); } };
  const drop = async () => { if (!sure) return setSure(true); let gone: { id: string }[] = []; if (await attempt(async () => { gone = await get(db.from('planned_words').delete().eq('id', w.id).select('id')); })) { toast(gone.length ? 'Réponse annulée.' : 'Elle vient de paraître.'); load(); } };
  return <li className="word"><div><By who={w.author}>{when(w.at)}</By><p>{w.body}<br /><A className="mut" href={w.thread ? `/sujet/${w.thread.id}` : `/photo/${w.post!.id}`}>{w.thread ? w.thread.title : `Sous la photo${w.post!.model ? ` : ${w.post!.model}` : ''}`}</A></p></div><div className="do"><button type="button" className="btn line" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Fermer' : 'Modifier'}</button><button type="button" className="btn line" onClick={drop} onBlur={() => setSure(false)}>{sure ? 'Confirmer' : 'Annuler'}</button></div>
    {open && <form className="fields" onSubmit={save}><label>Texte<textarea rows={3} maxLength={w.thread ? 5000 : 1000} value={say} onChange={(e) => setSay(e.target.value)} autoFocus /></label><label>Date et heure<input type="datetime-local" required min={local(new Date())} value={at} onChange={(e) => setAt(e.target.value)} /></label><button className="btn" disabled={busy}>{busy ? 'Un instant…' : 'Enregistrer'}</button></form>}</li>;
}
function Row({ p, load }: { p: Plan; load: () => void }) {
  const { attempt, toast, brandName } = useApp(), [sure, setSure] = useState(false), [open, setOpen] = useState(false), [cap, setCap] = useState(p.caption), [v, setV] = useState<Sort>({ brand: p.brand === 'horlogerie' ? '' : p.brand ?? '', model: p.model, ref: '' }), [at, setAt] = useState(() => local(new Date(p.at))), [ask, setAsk] = useState<Step | ''>(''), [busy, setBusy] = useState(false);
  const save = async (e: FormEvent) => { e.preventDefault(); if (busy) return; const day = new Date(at); if (!(+day > Date.now())) return toast('Choisissez une date à venir.'); let found = false; setBusy(true);
    const ok = await attempt(async () => { found = await get<boolean>(db.rpc('edit_planned', { id: p.id, brand: v.brand || (p.story ? null : 'horlogerie'), model: v.model, caption: cap, at: day.toISOString() })); return true; }); setBusy(false);
    if (ok) { toast(found ? 'C’est modifié.' : 'Elle vient de paraître.'); setOpen(false); load(); } };
  const drop = async () => { if (!sure) return setSure(true); let gone: { id: string }[] = []; if (!(await attempt(async () => { gone = await get(db.from('planned').delete().eq('id', p.id).select('id')); }))) return;
    if (!gone.length) toast('Elle vient de paraître.'); else if (p.story) { box().remove([p.photo]); toast('Story annulée.'); } else { const own = slides({ ...p } as unknown as Post).map((x) => x.p).filter((x) => !/^(site|montres)\//.test(x)); if (own.length) db.storage.from('photos').remove(own); toast('Publication annulée.'); } load(); };
  return <li><img src={p.url} alt="" width={84} height={84} loading="lazy" /><div><By who={p.author}>{when(p.at)}</By><p>{p.story && <span className="mut">Story </span>}<b>{p.brand && brandName(p.brand)}</b> {p.model}{p.caption && <><br />{p.caption}</>}</p></div><div className="do"><button type="button" className="btn line" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Fermer' : 'Modifier'}</button><button type="button" className="btn line" onClick={drop} onBlur={() => setSure(false)}>{sure ? 'Confirmer' : 'Annuler'}</button></div>
    {open && <form className="fields" onSubmit={save}><label>{p.story ? 'Phrase sur la story' : 'Texte'}<textarea rows={p.story ? 2 : 5} maxLength={p.story ? 120 : 1000} value={cap} onChange={(e) => setCap(e.target.value)} autoFocus /></label>
      {!official(p.author.id) && <div className="two"><div>Marque<button type="button" className="pick" onClick={() => setAsk('brand')}>{v.brand ? brandName(v.brand) : 'Choisir'}</button></div><div>Modèle<button type="button" className="pick" disabled={!v.brand} onClick={() => setAsk('model')}>{v.model || 'Choisir'}</button></div></div>}
      <label>Date et heure<input type="datetime-local" required min={local(new Date())} value={at} onChange={(e) => setAt(e.target.value)} /></label><button className="btn" disabled={busy}>{busy ? 'Un instant…' : 'Enregistrer'}</button></form>}
    {ask && <Choose key={ask} photo={p.url} start={v} at={ask} done={(x) => { setV(x); setAsk(''); }} close={() => setAsk('')} />}</li>;
}
