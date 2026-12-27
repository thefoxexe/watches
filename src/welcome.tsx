import { useState } from 'react';
import { A, go, useApp, useData } from './lib/app';
import { db } from './lib/db';
import { tr } from './lib/i18n';
import { idOf, made } from './lib/watches';
import { useHunt } from './models';
import { Icon } from './ui';

/** En haut du fil, pour qui n'a pas de compte : ce qu'est le site, sa référence à chercher, et le premier geste. */
export function Welcome() {
  const { brandName } = useApp(), [q, setQ] = useState(''), hits = useHunt(q, 4), s = q.trim(), all = `/explorer?q=${encodeURIComponent(s)}`;
  return <section className="welcome"><h2>{tr('Le réseau social des passionnés de montres.')}</h2><p>{tr('Trouvez ceux qui ont exactement la même montre que vous.')}</p>
    <form className="twin" role="search" onSubmit={(e) => { e.preventDefault(); if (s) go(all); }}><Icon n="find" /><input type="search" enterKeyHint="search" autoComplete="off" autoCapitalize="off" spellCheck={false} maxLength={60} value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr('Votre référence, par exemple 1680')} aria-label={tr('Chercher par référence ou modèle')} /></form>
    {!!hits.length && s.length > 1 && <ul className="twins">{hits.map((m) => <li key={m.brand + idOf(m)}><A href={`/modele/${m.brand}/${idOf(m)}`}><span><b>{brandName(m.brand)} {m.name}</b>{m.years && <small>{made(m.years)}</small>}</span><em>{m.ref}</em><Icon n="right" /></A></li>)}<li><A className="text" href={all}>{tr('Voir tous les résultats')}</A></li></ul>}
    <p className="row"><A className="btn" href="/compte/inscription">{tr('Créer un compte')}</A><A className="text" href="/comment-ca-marche">{tr('Comment ça marche')}</A></p></section>;
}

const KEY = 'depart-vu';
/** Les trois premiers gestes d'un nouveau membre. La liste s'en va quand ils sont faits, ou quand on la ferme. */
export function Start({ people }: { people: () => void }) {
  const { me, list } = useApp(), [gone, setGone] = useState(() => { try { return !!localStorage.getItem(KEY); } catch { return false; } });
  const n = useData(async () => (me && !gone ? (await db.from('watches').select('id', { count: 'exact', head: true }).eq('owner', me.id)).count ?? 0 : 0), [me?.id]).data;
  if (!me || gone || n === undefined) return null;
  const steps = [{ ok: me.posts > 0, t: tr('Publiez une photo de votre montre'), href: '/publier' }, { ok: n > 0, t: tr('Ajoutez une montre à votre collection'), href: `/m/${me.handle}` }, { ok: list('follows').length > 1, t: tr('Suivez deux membres'), run: people }], left = steps.filter((s) => !s.ok).length;
  if (!left) return null;
  const shut = () => { setGone(true); try { localStorage.setItem(KEY, '1'); } catch { /* navigation privée */ } };
  return <section className="start"><header><h2>{tr('Pour commencer')}</h2><button type="button" className="shut-x" onClick={shut} aria-label={tr('Fermer')}><Icon n="x" /></button></header>
    <ol>{steps.map((s) => <li key={s.t} data-ok={s.ok}>{s.run && !s.ok ? <button type="button" onClick={s.run}><i /><span>{s.t}</span><Icon n="right" /></button> : <A href={s.href ?? '/'}><i>{s.ok && <Icon n="check" />}</i><span>{s.t}</span>{!s.ok && <Icon n="right" />}</A>}</li>)}</ol></section>;
}
