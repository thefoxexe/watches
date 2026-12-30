import { landing } from '../sale';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { A, go, useApp, useData } from '../lib/app';
import { db, explain, get, type Profile } from '../lib/db';
import { HANDLE, inApp } from '../lib/util';
import { source, step } from '../lib/source';
import { Alerts, Install, disable } from '../install';
import { Avatar, Icon } from '../ui';
import { Crop, type Shot } from '../camera';
import { Contact, MAIL } from './Privacy';
import { LANGS, tr, type Lang } from '../lib/i18n';

/** Le champ qui empêche d'envoyer le formulaire. */
const STUCK: Record<string, string> = { 'a-handle': 'bloque-pseudo', 'a-email': 'bloque-email', 'a-pass': 'bloque-mot' };
const google = () => !inApp(navigator.userAgent, (navigator as { standalone?: boolean }).standalone);
function Google({ more }: { more?: () => void }) {
  const { toast } = useApp(), [busy, setBusy] = useState(false); if (!google()) return null;
  const open = async () => { setBusy(true); const r = await db.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + '/compte/pseudo' } }); if (r.error) { toast(explain(r.error)); setBusy(false); } };
  return <div className="google"><button type="button" className="btn" disabled={busy} onClick={open}><svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" /><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" /><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" /><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" /></svg>{tr('Continuer avec Google')}</button>
    {more && <button type="button" className="btn line" onClick={more}>{tr('Continuer avec un e-mail')}</button>}<p className="fine">{tr('En continuant avec Google, vous confirmez avoir 16 ans ou plus et accepter la')} <A href="/charte">{tr('charte')}</A>.</p>{!more && <p className="or"><span>{tr('ou')}</span></p>}</div>;
}
const back = () => location.origin + '/compte/mot-de-passe';
export function Account({ mode }: { mode: 'connexion' | 'inscription' | 'oubli' | 'mot-de-passe' }) {
  const { toast, me, ready } = useApp(), tried = useRef(false), [err, setErr] = useState(''), [busy, setBusy] = useState(false), [sent, setSent] = useState(''), [handle, setHandle] = useState(''), [mail, setMail] = useState(() => !google());
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); if (busy) return; setErr(''); setBusy(true);
    tried.current = true;
    const f = new FormData(e.currentTarget), s = (k: string) => String(f.get(k) ?? '').trim(), email = s('email'), password = String(f.get('password') ?? '');
    try {
      const ok = (r: { error: { message: string; code?: string } | null }) => { if (r.error) throw new Error(explain(r.error)); };
      if (mode === 'connexion') { ok(await db.auth.signInWithPassword({ email, password })); go('/', true); }
      else if (mode === 'inscription') {
        if (!HANDLE.test(handle)) { step('bloque-pseudo'); throw new Error(tr('Pseudo : 3 à 20 caractères, lettres sans accent, chiffres et tirets.')); }
        if (!(await get<boolean>(db.rpc('handle_free', { h: handle })))) { step('pseudo-pris'); throw new Error(tr('Ce pseudo est déjà pris.')); }
        const r = await db.auth.signUp({ email, password, options: { data: { handle, name: handle, source: source() }, emailRedirectTo: location.origin } }); if (r.error) step(/already|exists/.test(r.error.code ?? r.error.message) ? 'email-pris' : 'erreur'); ok(r);
        if (r.data.session) { toast(tr('Bienvenue sur 10-10.')); go(landing(handle), true); } else setSent(tr('Un lien de confirmation vient de partir vers {0}. Ouvrez-le pour activer votre compte.', email));
      } else if (mode === 'oubli') { ok(await db.auth.resetPasswordForEmail(email, { redirectTo: back() })); setSent(tr('Si un compte existe pour {0}, un lien vient de partir pour choisir un nouveau mot de passe.', email)); }
      else { ok(await db.auth.updateUser({ password })); toast(tr('Mot de passe changé.')); go('/', true); }
    } catch (x) { setErr((x as Error).message); }
    setBusy(false);
  };
  useEffect(() => { if (me && !tried.current && (mode === 'connexion' || mode === 'inscription')) go(landing(me.handle), true); }, [me, mode]); // déjà connecté : rien à faire ici
  const join = mode === 'inscription'; useEffect(() => { if (join && ready && !me) step('ouvert'); }, [join, ready, me]);
  const T = { connexion: [tr('Bon retour'), tr('Se connecter')], inscription: [tr('Vous portez quoi ?'), tr('Créer mon compte')], oubli: [tr('Mot de passe oublié'), tr('Recevoir un lien')], 'mot-de-passe': [tr('Nouveau mot de passe'), tr('Enregistrer')] }[mode];
  return <div className="sign"><Hero /><div>
    {sent ? <><h1>{tr('Regardez vos e-mails')}</h1><p className="lead">{sent}</p><p className="mut">{tr('Rien reçu ? Vérifiez les courriers indésirables.')}</p></> : <form className="fields" onSubmit={submit} key={mode} onInput={() => join && step('ecrit')} onInvalid={(e) => join && step(STUCK[(e.target as HTMLElement).id] ?? 'bloque-case')}>
      <h1>{T[0]}</h1>
      {join && <p className="say">{tr('Montrez votre montre et trouvez ceux qui ont la même. C’est gratuit et ça prend une minute.')}</p>}{join && !mail && <Google more={() => { setMail(true); setTimeout(() => document.getElementById('a-handle')?.focus()); }} />}{mode === 'connexion' && <Google />}{join && !mail ? <Places /> : <>
      {join && <Handle value={handle} set={setHandle} />}
      {mode !== 'mot-de-passe' && <label>{tr('E-mail')}<input id="a-email" name="email" type="email" required autoComplete="email" /></label>}
      {mode !== 'oubli' && <label>{tr('Mot de passe')}<input id="a-pass" name="password" type="password" required minLength={mode === 'connexion' ? 1 : 8} autoComplete={mode === 'connexion' ? 'current-password' : 'new-password'} />{mode !== 'connexion' && <small>{tr('8 caractères au moins')}</small>}</label>}
      {join && <label className="check"><input type="checkbox" required /><span>{tr('J’ai 16 ans ou plus et j’accepte la')}{' '}<A href="/charte">{tr('charte')}</A>. <A href="/confidentialite">{tr('Voir la page Confidentialité')}</A></span></label>}
      {err && <p className="err" role="alert">{err}</p>}
      <button className="btn" disabled={busy}>{busy ? tr('Un instant…') : T[1]}</button></>}
      {mode === 'connexion' ? <p><A href="/compte/inscription">{tr('Créer un compte')}</A><br /><A href="/compte/oubli">{tr('Mot de passe oublié')}</A></p> : <p><A href="/compte">{tr('J’ai déjà un compte')}</A></p>}
    </form>}<Tongue /></div></div>;
}
/** La porte d'entrée : une vraie photo de studio, servie jusqu'en 4K sur grand écran. */
export const Hero = () => <figure><picture><source media="(max-width: 999px)" srcSet="/photos/site/studio-m.webp" /><img src="/photos/site/studio-2000.webp" srcSet="/photos/site/studio-2000.webp 2000w, /photos/site/studio.webp 3840w" sizes="100vw" alt="" fetchPriority="high" /></picture></figure>;
/** Les places de fondateur qui restent, comptées par la base. */
function Places() { const n = useData(() => get<number>(db.rpc('places_left')), []).data; return n ? <p className="places"><A href="/fondateurs">{n > 1 ? tr('Encore {0} numéros de fondateur', n) : tr('Il reste une place.')}</A></p> : null; }
/** Le pseudo, vérifié pendant qu'on l'écrit : libre ou déjà pris. */
export function Handle({ value, set, own }: { value: string; set: (h: string) => void; own?: string }) {
  const [free, setFree] = useState<{ h: string; ok: boolean }>(), good = HANDLE.test(value);
  useEffect(() => { if (!good || value === own) return; let on = true; const t = setTimeout(() => get<boolean>(db.rpc('handle_free', { h: value })).then((ok) => { if (on) setFree({ h: value, ok }); }, () => {}), 300); return () => { on = false; clearTimeout(t); }; }, [value, good, own]);
  const known = free?.h === value ? free.ok : undefined;
  return <label>{tr('Pseudo')}<span className="at-in" data-ok={good && value !== own ? known : undefined}><i>@</i><input id="a-handle" required value={value} maxLength={20} autoCapitalize="none" autoCorrect="off" spellCheck={false} autoComplete="username" aria-describedby="a-say" onChange={(e) => set(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))} />{good && known && value !== own && <Icon n="check" />}</span>
    <small id="a-say" role="status" data-bad={value !== own && known === false}>{value && !good ? tr('3 à 20 caractères : lettres sans accent, chiffres, tirets.') : value !== own && known === false ? tr('@{0} est déjà pris.', value) : value !== own && known ? tr('@{0} est libre.', value) : own ? tr('Si vous le changez, vos anciens liens ne marcheront plus.') : tr('Les autres vous verront sous ce nom.')}</small></label>;
}
/** Choisir sa langue, avec ou sans compte. */
export function Tongue() { const { lang, setLang } = useApp(); return <div className="tongue" role="group" aria-label={tr('Langue')}>{(Object.entries(LANGS) as [Lang, string][]).map(([k, l]) => <button key={k} type="button" lang={k} aria-pressed={lang === k} onClick={() => setLang(k)}>{l}</button>)}</div>; }
/** Un réglage du profil qui s'enregistre dès qu'on le touche. */
function Switch({ id, on, title, text, set, said }: { id: string; on: boolean; title: string; text: string; set: (v: boolean) => Partial<Profile>; said: (v: boolean) => string }) {
  const { me, attempt, reloadMe } = useApp(), [busy, setBusy] = useState(false);
  return <label className="switch"><span><b>{title}</b><small>{text}</small></span><input id={id} type="checkbox" role="switch" checked={on} disabled={busy} onChange={async (e) => { const v = e.target.checked; setBusy(true); await attempt(async () => { await get(db.from('profiles').update(set(v)).eq('id', me!.id)); await reloadMe(); }, said(v)); setBusy(false); }} /></label>;
}
export function Settings() {
  const { me, attempt, reloadMe } = useApp(), [busy, setBusy] = useState(false), [word, setWord] = useState(''), m = me!, [handle, setHandle] = useState(m.handle), [raw, setRaw] = useState<File | null>(null);
  const avatar = (s: Shot) => { setBusy(true); attempt(async () => { const path = `${m.id}/avatar-${Date.now()}.jpg`, up = await db.storage.from('photos').upload(path, s.blob, { contentType: 'image/jpeg' }); if (up.error) throw new Error(tr('La photo n’a pas pu être envoyée.')); await get(db.from('profiles').update({ avatar: path }).eq('id', m.id)); if (m.avatar && !m.avatar.startsWith('site/')) await db.storage.from('photos').remove([m.avatar]); await reloadMe(); }, tr('Photo de profil changée.')).then(() => setBusy(false)); };
  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); if (busy) return; const f = new FormData(e.currentTarget), s = (k: string) => String(f.get(k) ?? '').trim(); setBusy(true);
    const ok = await attempt(async () => {
      if (!HANDLE.test(handle)) throw new Error(tr('3 à 20 caractères : lettres sans accent, chiffres, tirets.'));
      if (handle !== m.handle && !(await get<boolean>(db.rpc('handle_free', { h: handle })))) throw new Error(tr('@{0} est déjà pris.', handle));
      const { error } = await db.from('profiles').update({ handle, name: s('name') || handle, city: s('city'), bio: s('bio'), dream: s('dream'), since: +s('since') || null }).eq('id', m.id);
      if (error) throw new Error(error.code === '23505' ? tr('@{0} est déjà pris.', handle) : explain(error)); await reloadMe();
    }, tr('Profil enregistré.')); setBusy(false); if (ok) go(`/m/${handle}`);
  };
  const quit = () => attempt(async () => {
    for (const b of ['photos', 'moments']) for (;;) { const { data, error } = await db.storage.from(b).list(m.id, { limit: 100 }); if (error) throw new Error(explain(error)); if (!data.length) break; const r = await db.storage.from(b).remove(data.map((x) => `${m.id}/${x.name}`)); if (r.error || !r.data?.length) throw new Error(tr('Vos photos n’ont pas pu être effacées. Réessayez.')); }
    await get(db.rpc('delete_me')); await db.auth.signOut({ scope: 'local' }); go('/', true);
  }, tr('Votre compte et vos photos sont effacés.'));
  return <div className="wrap page narrow settings"><h1>{tr('Réglages')}</h1>
    <p className="row jump"><A className="btn line" href="/compte/notifications"><Icon n="bell" />{tr('Notifications')}</A></p>
    <h2>{tr('Mon profil')}</h2>
    <div className="row"><Avatar who={m} size={88} /><label className="btn line">{busy ? tr('Envoi…') : tr('Changer la photo')}<input id="s-av" className="hid" type="file" accept="image/*" disabled={busy} onChange={(e) => { setRaw(e.target.files?.[0] ?? null); e.target.value = ''; }} /></label></div>{raw && <Crop src={raw} only={1} round done={avatar} close={() => setRaw(null)} />}
    <form className="fields" onSubmit={save}><Handle value={handle} set={setHandle} own={m.handle} />
      <label>{tr('Nom')}<input id="s-name" name="name" maxLength={40} defaultValue={m.name === m.handle ? '' : m.name} placeholder={tr('Facultatif')} autoComplete="name" /></label>
      <label>{tr('Ville')}<input id="s-city" name="city" maxLength={60} defaultValue={m.city} placeholder={tr('Lausanne, Suisse')} /><small>{tr('La ville seulement, jamais votre adresse. Elle aidera les acheteurs quand vous vendrez une montre.')}</small></label>
      <label>{tr('Biographie')}<textarea id="s-bio" name="bio" rows={4} maxLength={240} defaultValue={m.bio} placeholder={tr('Ce que vous aimez, ce que vous cherchez')} /></label>
      <div className="two"><label>{tr('La montre de vos rêves')}<input id="s-dream" name="dream" maxLength={60} defaultValue={m.dream} placeholder={tr('Facultatif')} /></label><label>{tr('Passionné depuis')}<input id="s-since" name="since" type="number" inputMode="numeric" min={1930} max={new Date().getFullYear()} defaultValue={m.since ?? ''} placeholder={tr('Année')} /></label></div>
      <button className="btn" disabled={busy}>{tr('Enregistrer')}</button></form>
    <h2>{tr('Langue')}</h2><Tongue />
    <h2 id="alertes">{tr('Application et notifications')}</h2><Install /><Alerts />
    <h2>{tr('Confidentialité')}</h2><div className="kinds">
      <Switch id="s-hide" on={m.hidden} title={tr('Compte privé')} text={m.hidden ? tr('Vos photos et votre collection sont réservées à vos abonnés. Vous acceptez chaque demande.') : tr('Tout le monde voit vos photos et peut s’abonner.')} set={(hidden) => ({ hidden })} said={(v) => (v ? tr('Votre compte est privé.') : tr('Votre compte est public. Les demandes en attente sont acceptées.'))} />
      <Switch id="s-priv" on={m.closed} title={tr('Collection privée')} text={m.closed ? tr('Personne d’autre ne voit votre collection.') : m.hidden ? tr('Vos abonnés voient votre collection.') : tr('Tout le monde voit votre collection.')} set={(closed) => ({ closed })} said={(v) => (v ? tr('Votre collection est privée.') : m.hidden ? tr('Vos abonnés voient votre collection.') : tr('Votre collection est publique.'))} />
      {!m.hidden && <Switch id="s-find" on={m.findable} title={tr('Visible dans Google')} text={m.findable ? tr('On peut trouver votre profil en cherchant votre nom ou votre pseudo.') : tr('Votre profil et vos photos ne sont pas proposés aux moteurs de recherche.')} set={(findable) => ({ findable })} said={(v) => (v ? tr('Votre profil peut apparaître dans Google.') : tr('Votre profil sortira des moteurs de recherche.'))} />}</div>
    <p className="row"><A className="btn line" href="/confidentialite"><Icon n="lock" />{tr('Confidentialité')}</A><A className="btn line" href="/charte">{tr('Charte')}</A></p>
    <h2>{tr('Aide et contact')}</h2><p className="mut">{tr('Une question, un problème, une idée ? Écrivez-nous.')}</p><Contact />
    <h2>{tr('Session')}</h2><p className="row"><button type="button" className="btn line" onClick={() => disable().catch(() => {}).then(() => db.auth.signOut({ scope: 'local' })).then(() => go('/'))}>{tr('Se déconnecter')}</button></p>
    <h2>{tr('Supprimer mon compte')}</h2><p>{tr('Vos photos, commentaires, sujets et votre collection seront effacés pour de bon.')}</p>
    <div className="fields"><label>{tr('Pour confirmer, écrivez votre pseudo : {0}', m.handle)}<input id="s-del" value={word} onChange={(e) => setWord(e.target.value)} autoComplete="off" /></label><button type="button" className="btn danger" disabled={word !== m.handle} onClick={quit}>{tr('Supprimer définitivement')}</button></div>
  </div>;
}
/** Les notifications, sur leur propre page : l'appareil, un essai, et ce qui mérite d'être signalé. */
export const Notifications = () => <div className="wrap page narrow settings"><A className="back" href="/activite"><Icon n="left" />{tr('Activité')}</A><h1>{tr('Notifications')}</h1><Alerts /><h2>{tr('Application')}</h2><Install /></div>;
export const Charter = () => <div className="wrap page narrow prose"><h1>{tr('La charte')}</h1>
  <h2>{tr('Ce qu’on publie')}</h2><p>{tr('Vos photos, de vos montres. Pas de photo prise ailleurs, pas de contrefaçon. Les ventes se font sur la marketplace, pas dans le fil.')}</p>
  <h2>{tr('Comment on se parle')}</h2><p>{tr('On peut ne pas aimer une montre et rester courtois avec la personne qui la porte. Les insultes, le harcèlement et le démarchage sont retirés.')}</p><p>{tr('Pour lancer la communauté, 10-10 anime aussi quelques comptes, qui publient et discutent. Ils ne vendent rien.')}</p>
  <h2>{tr('Votre sécurité')}</h2><p>{tr('Une collection a de la valeur. N’indiquez pas votre adresse, évitez les numéros de série visibles et les photos qui montrent où vous habitez. La position GPS est retirée de vos photos avant l’envoi.')}</p>
  <h2>{tr('Vos données')}</h2><p>{tr('Ce que nous gardons, qui le voit et comment l’effacer :')} <A href="/confidentialite">{tr('voir la page Confidentialité')}</A>.</p>
  <h2>{tr('Un problème ?')}</h2><p>{tr('Utilisez « Signaler » sous le contenu concerné : l’équipe le relit.')} {tr('Pour tout le reste, écrivez à')} <a href={`mailto:${MAIL}`}>{MAIL}</a>.</p>
  <h2>{tr('Acheter et vendre')}</h2><p>{tr('On vend une montre authentique, à soi, montrée telle qu’elle est : ses défauts sont dans l’annonce. 10-10 met les membres en relation et n’est pas le vendeur. Une annonce trompeuse est retirée, et son auteur aussi.')}</p>
  <h2>{tr('Marques et photos')}</h2><p>{tr('10-10 est indépendant : les noms de marques appartiennent à leurs propriétaires et servent à classer les photos. Les photos du décor viennent de photographes qui les partagent librement :')}{' '}<A href="/credits">{tr('voir les crédits')}</A>.</p></div>;
