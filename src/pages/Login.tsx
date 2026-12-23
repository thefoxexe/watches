import { useEffect, useState, type FormEvent } from 'react';
import { Credit, Img } from '../components/Photo';
import { scene } from '../data/photos';
import { WatchArt } from '../components/WatchArt';
import { go, takeNext } from '../lib/nav';
import { supabase, useStore } from '../lib/store';

const TEXT: Record<string, string> = {
  invalid_credentials: 'Adresse ou mot de passe incorrect.', email_not_confirmed: 'Confirmez d’abord votre adresse avec le lien reçu par e-mail.',
  user_already_exists: 'Un compte existe déjà avec cette adresse.', weak_password: 'Choisissez un mot de passe plus long ou plus varié.',
  over_email_send_rate_limit: 'Trop d’e-mails envoyés. Réessayez dans quelques minutes.', same_password: 'Choisissez un mot de passe différent de l’ancien.',
};
type Mode = 'in' | 'up' | 'reset';

export function Login() {
  const s = useStore(), shot = scene('login');
  const [mode, setMode] = useState<Mode>('in');
  const [email, setEmail] = useState(''), [pw, setPw] = useState('');
  const [msg, setMsg] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  useEffect(() => { if (s.session && !s.recovering) go(takeNext()); }, [s.session, s.recovering]);

  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setErr(''); setMsg('');
    try {
      let error: { code?: string } | null = null;
      if (s.recovering) error = await s.setPassword(pw);
      else if (mode === 'in') error = await s.signIn(email, pw);
      else if (mode === 'up') { const r = await s.signUp(email, pw); error = r.error; if (r.confirm) setMsg('Un e-mail de confirmation vient de partir. Ouvrez son lien pour activer votre coffre.'); }
      else { error = await s.sendReset(email); if (!error) setMsg('Si un compte existe à cette adresse, un lien de réinitialisation arrive par e-mail.'); }
      if (error) setErr(TEXT[error.code ?? ''] ?? 'La connexion a échoué. Réessayez dans un instant.');
    } catch { setErr('Le serveur ne répond pas. Vérifiez votre connexion.'); }
    setBusy(false);
  };
  const title = s.recovering ? 'Nouveau mot de passe' : mode === 'up' ? 'Créer mon coffre' : mode === 'reset' ? 'Mot de passe oublié' : 'Ouvrir mon coffre';
  return (
    <section className="login">
      {shot ? <figure className="pane"><Img p={shot} eager className="bg" /><Credit p={shot} /></figure> : <div className="pane" aria-hidden="true"><WatchArt art="r,f,#1f4c8f,b,D,b" /><WatchArt art="r,p,#dfa08a,a,2,l:#33363b" metal="Or gris" /><WatchArt art="o,p,#24375c,b,D,b" /></div>}
      <div className="form">
        <h1>{title}</h1>
        {!supabase ? (
          <>
            <p>Les comptes en ligne ne sont pas encore activés sur cette version. Votre coffre s’ouvre dans ce navigateur : vos montres y restent, et ne sont envoyées nulle part.</p>
            <p>Effacer les données du navigateur efface aussi le coffre.</p>
            <button type="button" className="btn" onClick={s.openLocal}>Ouvrir sur cet appareil</button>
          </>
        ) : (
          <form onSubmit={submit}>
            {!s.recovering && <><label htmlFor="email">Adresse e-mail</label><input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></>}
            {(s.recovering || mode !== 'reset') && <><label htmlFor="password">Mot de passe</label><input id="password" type="password" minLength={mode === 'in' && !s.recovering ? undefined : 10} autoComplete={mode === 'in' && !s.recovering ? 'current-password' : 'new-password'} required value={pw} onChange={(e) => setPw(e.target.value)} />{(mode === 'up' || s.recovering) && <p className="hint">Au moins 10 caractères.</p>}</>}
            {err && <p className="err" role="alert">{err}</p>}{msg && <p role="status">{msg}</p>}
            <button className="btn" disabled={busy}>{s.recovering ? 'Enregistrer' : mode === 'up' ? 'Créer mon compte' : mode === 'reset' ? 'Recevoir le lien' : 'Me connecter'}</button>
            {!s.recovering && <p className="row">
              {mode !== 'in' && <button type="button" className="link" onClick={() => { setMode('in'); setErr(''); setMsg(''); }}>J’ai déjà un compte</button>}
              {mode !== 'up' && <button type="button" className="link" onClick={() => { setMode('up'); setErr(''); setMsg(''); }}>Créer un compte</button>}
              {mode === 'in' && <button type="button" className="link" onClick={() => { setMode('reset'); setErr(''); setMsg(''); }}>Mot de passe oublié</button>}
            </p>}
          </form>
        )}
      </div>
    </section>
  );
}
