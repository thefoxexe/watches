import { useState, type FormEvent } from 'react';
import { A, go, useApp } from '../lib/app';
import { db, explain, get } from '../lib/db';
import { HANDLE, shrink } from '../lib/util';
import { Avatar } from '../ui';

const back = () => location.origin + '/compte/mot-de-passe';
export function Account({ mode }: { mode: 'connexion' | 'inscription' | 'oubli' | 'mot-de-passe' }) {
  const { toast } = useApp(), [err, setErr] = useState(''), [busy, setBusy] = useState(false), [sent, setSent] = useState(''), [handle, setHandle] = useState('');
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); if (busy) return; setErr(''); setBusy(true);
    const f = new FormData(e.currentTarget), s = (k: string) => String(f.get(k) ?? '').trim(), email = s('email'), password = String(f.get('password') ?? '');
    try {
      const ok = (r: { error: { message: string; code?: string } | null }) => { if (r.error) throw new Error(explain(r.error)); };
      if (mode === 'connexion') { ok(await db.auth.signInWithPassword({ email, password })); go('/', true); }
      else if (mode === 'inscription') {
        if (!HANDLE.test(handle)) throw new Error('Pseudo : 3 à 20 caractères, lettres sans accent, chiffres et tirets.');
        if (!(await get<boolean>(db.rpc('handle_free', { h: handle })))) throw new Error('Ce pseudo est déjà pris.');
        const r = await db.auth.signUp({ email, password, options: { data: { handle, name: handle }, emailRedirectTo: location.origin } }); ok(r);
        if (r.data.session) { toast('Bienvenue sur 10-10.'); go(`/m/${handle}`, true); } else setSent(`Un lien de confirmation vient de partir vers ${email}. Ouvrez-le pour activer votre compte.`);
      } else if (mode === 'oubli') { ok(await db.auth.resetPasswordForEmail(email, { redirectTo: back() })); setSent(`Si un compte existe pour ${email}, un lien vient de partir pour choisir un nouveau mot de passe.`); }
      else { ok(await db.auth.updateUser({ password })); toast('Mot de passe changé.'); go('/', true); }
    } catch (x) { setErr((x as Error).message); }
    setBusy(false);
  };
  const T = { connexion: ['Bon retour', 'Se connecter'], inscription: ['Rejoindre 10-10', 'Créer mon compte'], oubli: ['Mot de passe oublié', 'Recevoir un lien'], 'mot-de-passe': ['Nouveau mot de passe', 'Enregistrer'] }[mode];
  return <div className="sign"><figure><img src="/photos/site/connexion.jpg" alt="" /></figure><div><img src="/marque/aiguilles.webp" width={104} height={42} alt="" />
    {sent ? <><h1>Regardez vos e-mails</h1><p className="lead">{sent}</p><p className="mut">Rien reçu ? Vérifiez les courriers indésirables.</p></> : <form className="fields" onSubmit={submit} key={mode}>
      <h1>{T[0]}</h1>
      {mode === 'inscription' && <><label>Pseudo<input id="a-handle" required value={handle} maxLength={20} autoCapitalize="none" autoComplete="username" onChange={(e) => { setHandle(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '')); }} /><small>Les autres vous verront sous @{handle || 'pseudo'}</small></label></>}
      {mode !== 'mot-de-passe' && <label>E-mail<input id="a-email" name="email" type="email" required autoComplete="email" /></label>}
      {mode !== 'oubli' && <label>Mot de passe<input id="a-pass" name="password" type="password" required minLength={mode === 'connexion' ? 1 : 10} autoComplete={mode === 'connexion' ? 'current-password' : 'new-password'} />{mode !== 'connexion' && <small>10 caractères au moins</small>}</label>}
      {mode === 'inscription' && <label className="check"><input type="checkbox" required /><span>J’ai 16 ans ou plus et j’accepte la <A href="/charte">charte</A></span></label>}
      {err && <p className="err" role="alert">{err}</p>}
      <button className="btn" disabled={busy}>{busy ? 'Un instant…' : T[1]}</button>
      {mode === 'connexion' ? <p><A href="/compte/inscription">Créer un compte</A><br /><A href="/compte/oubli">Mot de passe oublié</A></p> : <p><A href="/compte">J’ai déjà un compte</A></p>}
    </form>}</div></div>;
}
export function Settings() {
  const { me, attempt, reloadMe } = useApp(), [busy, setBusy] = useState(false), [word, setWord] = useState(''), m = me!;
  const avatar = (f?: File) => { if (!f) return; setBusy(true); attempt(async () => { const s = await shrink(f, 400), path = `${m.id}/avatar-${Date.now()}.jpg`, up = await db.storage.from('photos').upload(path, s.blob, { contentType: 'image/jpeg' }); if (up.error) throw new Error('La photo n’a pas pu être envoyée.'); await get(db.from('profiles').update({ avatar: path }).eq('id', m.id)); if (m.avatar && !m.avatar.startsWith('site/')) await db.storage.from('photos').remove([m.avatar]); await reloadMe(); }, 'Photo de profil changée.').then(() => setBusy(false)); };
  const save = async (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const f = new FormData(e.currentTarget), s = (k: string) => String(f.get(k)).trim(); if (await attempt(async () => { await get(db.from('profiles').update({ bio: s('bio'), city: s('city') }).eq('id', m.id)); await reloadMe(); }, 'Profil enregistré.')) go(`/m/${m.handle}`); };
  const quit = () => attempt(async () => {
    for (const b of ['photos', 'moments']) for (;;) { const { data, error } = await db.storage.from(b).list(m.id, { limit: 100 }); if (error) throw new Error(explain(error)); if (!data.length) break; const r = await db.storage.from(b).remove(data.map((x) => `${m.id}/${x.name}`)); if (r.error || !r.data?.length) throw new Error('Vos photos n’ont pas pu être effacées. Réessayez.'); }
    await get(db.rpc('delete_me')); await db.auth.signOut({ scope: 'local' }); go('/', true);
  }, 'Votre compte et vos photos sont effacés.');
  return <div className="wrap page narrow"><h1>Réglages</h1>
    <div className="row"><Avatar who={m} size={88} /><label className="btn line">{busy ? 'Envoi…' : 'Changer la photo'}<input id="s-av" className="hid" type="file" accept="image/*" disabled={busy} onChange={(e) => avatar(e.target.files?.[0])} /></label></div>
    <form className="fields" onSubmit={save}><label>Ville<input id="s-city" name="city" maxLength={60} defaultValue={m.city} /></label><label>Présentation<textarea id="s-bio" name="bio" rows={4} maxLength={240} defaultValue={m.bio} /></label><button className="btn">Enregistrer</button></form>
    <h2>Confidentialité</h2><label className="switch"><span><b>Collection privée</b><small>{m.closed ? 'Personne d’autre ne voit votre collection.' : 'Tout le monde voit votre collection.'} Vos publications restent publiques.</small></span><input id="s-priv" type="checkbox" role="switch" checked={m.closed} disabled={busy} onChange={async (e) => { const closed = e.target.checked; setBusy(true); await attempt(async () => { await get(db.from('profiles').update({ closed }).eq('id', m.id)); await reloadMe(); }, closed ? 'Votre collection est privée.' : 'Votre collection est publique.'); setBusy(false); }} /></label>
    <h2>Session</h2><p className="row"><button type="button" className="btn line" onClick={() => db.auth.signOut({ scope: 'local' }).then(() => go('/'))}>Se déconnecter</button></p>
    <h2>Supprimer mon compte</h2><p>Vos photos, commentaires, sujets et votre collection seront effacés pour de bon.</p>
    <div className="fields"><label>Pour confirmer, écrivez votre pseudo : {m.handle}<input id="s-del" value={word} onChange={(e) => setWord(e.target.value)} autoComplete="off" /></label><button type="button" className="btn danger" disabled={word !== m.handle} onClick={quit}>Supprimer définitivement</button></div>
  </div>;
}
export const Charter = () => <div className="wrap page narrow prose"><h1>La charte</h1>
  <h2>Ce qu’on publie</h2><p>Vos photos, de vos montres. Pas de photo prise ailleurs, pas de contrefaçon, pas d’annonce de vente tant que la marketplace n’est pas ouverte.</p>
  <h2>Comment on se parle</h2><p>On peut ne pas aimer une montre et rester courtois avec la personne qui la porte. Les insultes, le harcèlement et le démarchage sont retirés.</p>
  <h2>Votre sécurité</h2><p>Une collection a de la valeur. N’indiquez pas votre adresse, évitez les numéros de série visibles et les photos qui montrent où vous habitez. La position GPS est retirée de vos photos avant l’envoi.</p>
  <h2>Vos données</h2><p>Votre e-mail sert à vous connecter et n’est jamais affiché. Votre pseudo, votre profil, vos publications, vos reposts et vos messages sont publics. Votre collection aussi, sauf si vous la passez en privé dans les réglages : personne d’autre ne la voit alors. Les membres connectés peuvent voir qui vous suivez et qui vous suit. Les photos « What are you wearing? » ne se voient que pendant 24 heures ; l’équipe peut encore ouvrir une photo signalée tant que son auteur n’est pas revenu sur le site, puis elle est effacée. Vos photos enregistrées et les membres masqués ne sont visibles que par vous. Dans les discussions, le score est public, mais personne ne voit qui a voté. Vous pouvez tout effacer depuis les réglages.</p>
  <h2>Un problème ?</h2><p>Utilisez « Signaler » sous le contenu concerné : l’équipe le relit.</p>
  <h2>Marques et photos</h2><p>10-10 est indépendant : les noms de marques appartiennent à leurs propriétaires et servent à classer les photos. Les photos du décor viennent de photographes qui les partagent librement : <A href="/credits">voir les crédits</A>. Rien n’est en vente dans la marketplace floutée.</p></div>;
