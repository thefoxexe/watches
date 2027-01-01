import { useState, type FormEvent, type ReactNode } from 'react';
import { A, go, useApp } from '../lib/app';
import { db, explain, get, type Profile } from '../lib/db';
import { HANDLE } from '../lib/util';
import { Alerts, Install, disable } from '../install';
import { Avatar, Icon } from '../ui';
import { Crop, type Shot } from '../camera';
import { Contact } from './Privacy';
import { LANGS, mark, tr } from '../lib/i18n';
import { Missing } from '../ui';
import { Handle, Tongue } from './Account';

/** Un réglage du profil qui s'enregistre dès qu'on le touche. */
function Switch({ id, on, title, text, set, said }: { id: string; on: boolean; title: string; text: string; set: (v: boolean) => Partial<Profile>; said: (v: boolean) => string }) {
  const { me, attempt, reloadMe } = useApp(), [busy, setBusy] = useState(false);
  return <label className="switch"><span><b>{title}</b><small>{text}</small></span><input id={id} type="checkbox" role="switch" checked={on} disabled={busy} onChange={async (e) => { const v = e.target.checked; setBusy(true); await attempt(async () => { await get(db.from('profiles').update(set(v)).eq('id', me!.id)); await reloadMe(); }, said(v)); setBusy(false); }} /></label>;
}
function Mine() {
  const { me, attempt, reloadMe } = useApp(), [busy, setBusy] = useState(false), m = me!, [handle, setHandle] = useState(m.handle), [raw, setRaw] = useState<File | null>(null);
  const avatar = (s: Shot) => { setBusy(true); attempt(async () => { const path = `${m.id}/avatar-${Date.now()}.jpg`, up = await db.storage.from('photos').upload(path, s.blob, { contentType: 'image/jpeg' }); if (up.error) throw new Error(tr('La photo n’a pas pu être envoyée.')); await get(db.from('profiles').update({ avatar: path }).eq('id', m.id)); if (m.avatar && !m.avatar.startsWith('site/')) await db.storage.from('photos').remove([m.avatar]); await reloadMe(); }, tr('Photo de profil changée.')).then(() => setBusy(false)); };
  const bare = () => { setBusy(true); attempt(async () => { await get(db.from('profiles').update({ avatar: null }).eq('id', m.id)); if (m.avatar && !m.avatar.startsWith('site/')) await db.storage.from('photos').remove([m.avatar]); await reloadMe(); }, tr('Photo de profil retirée.')).then(() => setBusy(false)); };
  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); if (busy) return; const f = new FormData(e.currentTarget), s = (k: string) => String(f.get(k) ?? '').trim(); setBusy(true);
    const ok = await attempt(async () => {
      if (!HANDLE.test(handle)) throw new Error(tr('3 à 20 caractères : lettres sans accent, chiffres, tirets.'));
      if (handle !== m.handle && !(await get<boolean>(db.rpc('handle_free', { h: handle })))) throw new Error(tr('@{0} est déjà pris.', handle));
      const { error } = await db.from('profiles').update({ handle, name: s('name') || handle, city: s('city'), bio: s('bio'), dream: s('dream'), since: +s('since') || null }).eq('id', m.id);
      if (error) throw new Error(error.code === '23505' ? tr('@{0} est déjà pris.', handle) : explain(error)); await reloadMe();
    }, tr('Profil enregistré.')); setBusy(false); if (ok) go(`/m/${handle}`);
  };
  return <><div className="row face-s"><Avatar who={m} size={72} /><label className="btn line">{busy ? tr('Envoi…') : tr('Changer la photo')}<input id="s-av" className="hid" type="file" accept="image/*" disabled={busy} onChange={(e) => { setRaw(e.target.files?.[0] ?? null); e.target.value = ''; }} /></label>{m.avatar && <button type="button" className="text" disabled={busy} onClick={bare}>{tr('Retirer la photo')}</button>}</div>{raw && <Crop src={raw} only={1} round done={avatar} close={() => setRaw(null)} />}
    <form className="fields" onSubmit={save}><Handle value={handle} set={setHandle} own={m.handle} />
      <label>{tr('Nom')}<input id="s-name" name="name" maxLength={40} defaultValue={m.name === m.handle ? '' : m.name} placeholder={tr('Facultatif')} autoComplete="name" /></label>
      <label>{tr('Biographie')}<textarea id="s-bio" name="bio" rows={3} maxLength={240} defaultValue={m.bio} placeholder={tr('Ce que vous aimez, ce que vous cherchez')} /></label>
      <label>{tr('Ville')}<input id="s-city" name="city" maxLength={60} defaultValue={m.city} placeholder={tr('Facultatif')} /><small>{tr('La ville seulement, jamais votre adresse.')}</small></label>
      <div className="two"><label>{tr('La montre de vos rêves')}<input id="s-dream" name="dream" maxLength={60} defaultValue={m.dream} placeholder={tr('Facultatif')} /></label><label>{tr('Passionné depuis')}<input id="s-since" name="since" type="number" inputMode="numeric" min={1930} max={new Date().getFullYear()} defaultValue={m.since ?? ''} placeholder={tr('Année')} /></label></div>
      <button className="btn" disabled={busy}>{tr('Enregistrer')}</button></form></>;
}
function Seen() {
  const m = useApp().me!;
  return <><div className="kinds">
    <Switch id="s-hide" on={m.hidden} title={tr('Compte privé')} text={m.hidden ? tr('Vos photos et votre collection sont réservées à vos abonnés. Vous acceptez chaque demande.') : tr('Tout le monde voit vos photos et peut s’abonner.')} set={(hidden) => ({ hidden })} said={(v) => (v ? tr('Votre compte est privé.') : tr('Votre compte est public. Les demandes en attente sont acceptées.'))} />
    <Switch id="s-priv" on={m.closed} title={tr('Collection privée')} text={m.closed ? tr('Personne d’autre ne voit votre collection.') : m.hidden ? tr('Vos abonnés voient votre collection.') : tr('Tout le monde voit votre collection.')} set={(closed) => ({ closed })} said={(v) => (v ? tr('Votre collection est privée.') : m.hidden ? tr('Vos abonnés voient votre collection.') : tr('Votre collection est publique.'))} />
    {!m.hidden && <Switch id="s-find" on={m.findable} title={tr('Visible dans Google')} text={m.findable ? tr('On peut trouver votre profil en cherchant votre nom ou votre pseudo.') : tr('Votre profil et vos photos ne sont pas proposés aux moteurs de recherche.')} set={(findable) => ({ findable })} said={(v) => (v ? tr('Votre profil peut apparaître dans Google.') : tr('Votre profil sortira des moteurs de recherche.'))} />}</div>
    <p className="also-s"><A href="/confidentialite">{tr('Ce que nous gardons de vos données')}</A></p></>;
}
function Leave() {
  const { me, attempt } = useApp(), m = me!, [word, setWord] = useState('');
  const quit = () => attempt(async () => {
    for (const b of ['photos', 'moments', 'messages']) for (;;) { const { data, error } = await db.storage.from(b).list(m.id, { limit: 100 }); if (error) throw new Error(explain(error)); if (!data.length) break; const r = await db.storage.from(b).remove(data.map((x) => `${m.id}/${x.name}`)); if (r.error || !r.data?.length) throw new Error(tr('Vos photos n’ont pas pu être effacées. Réessayez.')); }
    await get(db.rpc('delete_me')); await db.auth.signOut({ scope: 'local' }); go('/', true);
  }, tr('Votre compte et vos photos sont effacés.'));
  return <><p>{tr('Vos photos, commentaires, sujets et votre collection seront effacés pour de bon.')}</p>
    <div className="fields"><label>{tr('Pour confirmer, écrivez votre pseudo : {0}', m.handle)}<input id="s-del" value={word} onChange={(e) => setWord(e.target.value)} autoComplete="off" /></label><button type="button" className="btn danger" disabled={word !== m.handle} onClick={quit}>{tr('Supprimer définitivement')}</button></div></>;
}
const Help = () => <><p>{tr('Une question, un problème, une idée ? Écrivez-nous.')}</p><Contact /><p className="also-s"><A href="/comment-ca-marche">{tr('Comment ça marche')}</A><A href="/charte">{tr('Charte')}</A><A href="/confidentialite">{tr('Confidentialité')}</A></p></>;
const PARTS: [string, string, string, () => ReactNode][] = [
  ['profil', mark('Mon profil'), 'user', () => <Mine />], ['notifications', mark('Notifications'), 'bell', () => <Alerts />], ['confidentialite', mark('Confidentialité'), 'lock', () => <Seen />],
  ['application', mark('Application'), 'down', () => <Install />], ['langue', mark('Langue'), 'chat', () => <Tongue />], ['aide', mark('Aide et contact'), 'heart', () => <Help />],
];
/** Les réglages : un sommaire, puis une rubrique à la fois. Sur ordinateur, le sommaire reste à gauche. */
export function Settings({ part }: { part: string }) {
  const { me, lang } = useApp(), m = me!, at = PARTS.find(([k]) => k === part), out = () => disable().catch(() => {}).then(() => db.auth.signOut({ scope: 'local' })).then(() => go('/'));
  if (part && !at && part !== 'supprimer') return <Missing />;
  const now: Record<string, string> = { profil: `@${m.handle}`, confidentialite: m.hidden ? tr('Compte privé') : tr('Compte public'), langue: LANGS[lang] }, shown = at ?? PARTS[0];
  return <div className="wrap page sets" data-open={!!part}>
    <nav aria-label={tr('Réglages')}><h1>{tr('Réglages')}</h1><ul>{PARTS.map(([k, l]) => <li key={k}><A href={`/compte/reglages/${k}`} aria-current={part === k ? 'page' : undefined} data-first={!part && k === 'profil' ? 'true' : undefined}><span>{tr(l)}</span><small>{now[k]}</small><Icon n="right" /></A></li>)}</ul>
      <button type="button" className="text" onClick={out}>{tr('Se déconnecter')}</button><A className="text" href="/compte/reglages/supprimer">{tr('Supprimer mon compte')}</A></nav>
    <section className="settings"><A className="back" href="/compte/reglages"><Icon n="left" />{tr('Réglages')}</A><h2>{part === 'supprimer' ? tr('Supprimer mon compte') : tr(shown[1])}</h2>{part === 'supprimer' ? <Leave /> : shown[3]()}</section></div>;
}
