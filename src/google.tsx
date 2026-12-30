import { playing } from './lib/game';
import { useEffect, useState, type FormEvent } from 'react';
import { Account, Handle, Tongue } from './pages/Account';
import { A, go, useApp } from './lib/app';
import { db, explain, get } from './lib/db';
import { source, step } from './lib/source';
import { HANDLE } from './lib/util';
import { tr } from './lib/i18n';

/** Juste après Google : le seul choix qui manque, son pseudo. */
export function Pick() {
  const { me, toast, reloadMe } = useApp(), [handle, setHandle] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false), [ok, setOk] = useState(false), id = me?.id;
  // La session gardée ici peut être ancienne : c'est le compte qui dit si le pseudo est déjà choisi.
  useEffect(() => { if (!id) return; let on = true; db.auth.getUser().then(async ({ data }) => { if (!on) return; if (data.user?.user_metadata.handle) { await db.auth.refreshSession(); go('/', true); } else setOk(true); }); return () => { on = false; }; }, [id]);
  useEffect(() => { if (ok && me) { const h = me.handle.replace(/-\d+$/, ''); setHandle((x) => x || (HANDLE.test(h) && h !== 'membre' ? h : '')); } }, [ok]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!me) return <Account mode="connexion" />;
  const save = async (e: FormEvent) => {
    e.preventDefault(); if (busy) return; setErr(''); setBusy(true);
    try {
      if (!HANDLE.test(handle)) throw new Error(tr('Pseudo : 3 à 20 caractères, lettres sans accent, chiffres et tirets.'));
      if (handle !== me.handle) { const { error } = await db.from('profiles').update({ handle, name: handle }).eq('id', me.id); if (error) { step('pseudo-pris'); throw new Error(error.code === '23505' ? tr('Ce pseudo est déjà pris.') : explain(error)); } }
      const r = await db.auth.updateUser({ data: { handle, source: source() } }); if (r.error) throw new Error(explain(r.error));
      await get(db.from('profiles').select('id').eq('id', me.id).single()); await reloadMe(); toast(tr('Bienvenue sur 10-10.')); go(playing() ? '/concours' : `/m/${handle}`, true);
    } catch (x) { setErr((x as Error).message); }
    setBusy(false);
  };
  return <div className="sign"><figure><img src="/photos/site/connexion.jpg" alt="" /></figure><div><img src="/marque/aiguilles.webp" width={104} height={42} alt="" />
    <form className="fields" onSubmit={save}><h1>{tr('Choisissez votre pseudo')}</h1><p className="mut">{tr('Vous êtes connecté avec Google. Il ne manque que le nom sous lequel les autres vous verront.')}</p>
      <Handle value={handle} set={setHandle} />{err && <p className="err" role="alert">{err}</p>}<button className="btn" disabled={busy || !ok}>{busy ? tr('Un instant…') : tr('Entrer sur 10-10')}</button>
      <p className="fine"><A href="/confidentialite">{tr('Voir la page Confidentialité')}</A></p></form><Tongue /></div></div>;
}
