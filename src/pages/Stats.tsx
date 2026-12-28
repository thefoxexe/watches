import { useState } from 'react';
import { A, useData } from '../lib/app';
import { db, get, type Who } from '../lib/db';
import { ago } from '../lib/util';
import { LANGS, type Lang } from '../lib/i18n';
import { By, Wait } from '../ui';

/* Les chiffres du site, pour l'équipe seule : la base refuse tout autre compte. Page interne, en français. */
interface Day { d: string; membres: number; posts: number }
type Num = 'membres' | 'jour' | 'semaine' | 'actifs' | 'prives' | 'posts' | 'posts_semaine' | 'commentaires' | 'jaime' | 'reposts' | 'sujets' | 'reponses' | 'montres' | 'moments' | 'abonnements' | 'marche' | 'alertes' | 'fondateurs' | 'a_nous' | 'actifs_a_nous' | 'posts_a_nous';
type Data = Record<Num, number> & { jours: Day[]; marques: { name: string; n: number }[]; langues: { lang: string; n: number }[]; derniers: (Who & { posts: number; created_at: string })[] };
const f = (n: number) => n.toLocaleString('fr-CH'), date = (d: string, long = false) => new Date(`${d}T12:00`).toLocaleDateString('fr-CH', long ? { weekday: 'long', day: 'numeric', month: 'long' } : { day: 'numeric', month: 'short' });
/** Trente jours en barres, une seule mesure ; la journée visée se lit au-dessus. */
function Days({ days, k, title }: { days: Day[]; k: 'membres' | 'posts'; title: string }) {
  const [at, setAt] = useState<number>(), max = Math.max(1, ...days.map((d) => d[k])), sum = days.reduce((n, d) => n + d[k], 0), x = at === undefined ? undefined : days[at];
  return <section className="days"><h2>{title}</h2><p role="status">{x ? <><b>{f(x[k])}</b> {date(x.d, true)}</> : <><b>{f(sum)}</b> en 30 jours</>}</p>
    <div className="plot" onPointerLeave={() => setAt(undefined)}><i className="max">{f(max)}</i>{days.map((d, i) => <button key={d.d} type="button" data-on={i === at} aria-label={`${date(d.d, true)} : ${d[k]}`} onPointerEnter={() => setAt(i)} onFocus={() => setAt(i)} onBlur={() => setAt(undefined)} onClick={() => setAt(i)}><i style={{ height: `${(d[k] / max) * 100}%` }} /></button>)}</div>
    <p className="axis"><span>{date(days[0].d)}</span><span>{date(days[14].d)}</span><span>Aujourd’hui</span></p></section>;
}
type Steps = Partial<Record<string, number>>;
const NAMES: Record<string, string> = { direct: 'Direct ou lien copié', autre: 'Autre', tiktok: 'TikTok', instagram: 'Instagram', facebook: 'Facebook', google: 'Google', 'google-ads': 'Google Ads', reddit: 'Reddit' };
const WAY: [string, string][] = [['visite', 'Arrivent sur le site'], ['ouvert', 'Ouvrent l’inscription'], ['ecrit', 'Commencent à la remplir'], ['inscrit', 'Créent leur compte'], ['photo', 'Publient une photo']];
const STOP: [string, string][] = [['bloque-pseudo', 'Pseudo refusé ou vide'], ['pseudo-pris', 'Pseudo déjà pris'], ['bloque-email', 'E-mail vide ou mal écrit'], ['email-pris', 'E-mail déjà inscrit'], ['bloque-mot', 'Mot de passe trop court ou vide'], ['bloque-case', 'Case de la charte pas cochée'], ['erreur', 'Autre erreur']];
/** D'où viennent les visiteurs, et à quelle étape ils partent. */
function Way() {
  const [days, setDays] = useState(7), [pick, setPick] = useState(''), q = useData(() => get<{ source: string; steps: Steps }[]>(db.rpc('funnel', { days })), [days]);
  const name = (x: string) => NAMES[x] ?? x, all = q.data ?? [], some = all.filter((x) => !pick || x.source === pick), n = (k: string) => some.reduce((t, x) => t + (x.steps[k] ?? 0), 0), top = Math.max(1, ...WAY.map(([k]) => n(k))), stops = STOP.filter(([k]) => n(k)).sort((a, b) => n(b[0]) - n(a[0]));
  return <section className="way"><div className="bar-h"><h2>D’où viennent les inscrits</h2><select value={days} aria-label="Période" onChange={(e) => { setDays(+e.target.value); setPick(''); }}><option value={1}>Aujourd’hui</option><option value={7}>7 jours</option><option value={30}>30 jours</option></select></div>
    {!q.data ? <Wait error={q.error} /> : !all.length ? <p className="mut">Rien pour l’instant. Le comptage a commencé le 28 décembre 2026.</p> : <><table><thead><tr><th>Source</th><th>Visites</th><th>Inscrits</th><th>Photo</th></tr></thead><tbody>{all.map((x) => <tr key={x.source}><td>{name(x.source)}</td><td>{f(x.steps.visite ?? 0)}</td><td>{f(x.steps.inscrit ?? 0)}</td><td>{f(x.steps.photo ?? 0)}</td></tr>)}</tbody></table>
      <div className="pair"><section><div className="bar-h"><h2>Où ils s’arrêtent</h2><select value={pick} aria-label="Source" onChange={(e) => setPick(e.target.value)}><option value="">Toutes les sources</option>{all.map((x) => <option key={x.source} value={x.source}>{name(x.source)}</option>)}</select></div>
        <ul className="rank">{WAY.map(([k, l]) => <li key={k}><span>{l}{k !== 'visite' && n('visite') > 0 && <small>{Math.round((n(k) / n('visite')) * 100)} %</small>}</span><b>{f(n(k))}</b><i style={{ width: `${(n(k) / top) * 100}%` }} /></li>)}</ul></section>
        <section><h2>Ce qui les bloque</h2>{stops.length ? <ul className="rank">{stops.map(([k, l]) => <li key={k}><span>{l}</span><b>{f(n(k))}</b></li>)}</ul> : <p className="mut">Aucun blocage relevé.</p>}</section></div>
      <p className="mut">Pour suivre une pub, ajoutez son nom au lien : 10-10.watch/?pub=nom. Une personne qui revient plus tard compte à nouveau comme une visite.</p></>}</section>;
}
export function Stats() {
  const q = useData(async () => { const [s, left] = await Promise.all([get<Data>(db.rpc('stats')), get<number>(db.rpc('places_left'))]); return { ...s, fondateurs: 100 - left }; }, []); if (!q.data) return <Wait error={q.error} />;
  const s = q.data, top = Math.max(1, ...s.marques.map((m) => m.n));
  const real = (n: number) => `${f(n)} sans vos comptes`;
  const T: [Num, string][] = [['fondateurs', 'Numéros de fondateur pris, sur 100 (dont 7 comptes 10-10)'], ['commentaires', 'Commentaires'], ['jaime', 'J’aime'], ['reposts', 'Reposts'], ['sujets', 'Sujets ouverts'], ['reponses', 'Réponses'], ['montres', 'Montres en collection'], ['moments', 'Photos du jour en ligne'], ['abonnements', 'Abonnements'], ['alertes', 'Notifications activées'], ['marche', 'Attendent la marketplace'], ['prives', 'Comptes privés']];
  return <div className="wrap page stats"><div className="head"><h1>Statistiques</h1><p className="row"><A className="btn" href="/comptes">Mes comptes</A><button type="button" className="btn line" onClick={q.load}>Actualiser</button></p></div><p className="mut">Vous seul voyez cette page. Les chiffres comptent aussi vos {s.a_nous} comptes 10-10, et disent chaque fois combien il en reste sans eux.</p>
    <dl className="big"><div><dt>Inscrits</dt><dd>{f(s.membres)}</dd><small><b>{real(s.membres - s.a_nous)}</b><br />{f(s.jour)} aujourd’hui, {f(s.semaine)} en 7 jours</small></div><div><dt>Actifs</dt><dd>{f(s.actifs)}</dd><small><b>{real(s.actifs - s.actifs_a_nous)}</b><br />sur ces 7 derniers jours</small></div><div><dt>Publications</dt><dd>{f(s.posts)}</dd><small><b>{real(s.posts - s.posts_a_nous)}</b><br />{f(s.posts_semaine)} en 7 jours</small></div></dl>
    <Way />
    <div className="pair"><Days days={s.jours} k="membres" title="Inscriptions par jour" /><Days days={s.jours} k="posts" title="Publications par jour" /></div>
    <dl className="small">{T.map(([k, l]) => <div key={k}><dt>{l}</dt><dd>{f(s[k])}</dd></div>)}</dl>
    <div className="pair"><section><h2>Derniers vrais inscrits</h2><ul className="people">{s.derniers.map((m) => <li key={m.id}><By who={m}>{ago(m.created_at)}</By><span className="mut">{m.posts} photo{m.posts > 1 ? 's' : ''}</span></li>)}</ul></section>
      <section><h2>Marques des membres</h2>{s.marques.length ? <ul className="rank">{s.marques.map((m) => <li key={m.name}><span>{m.name}</span><b>{f(m.n)}</b><i style={{ width: `${(m.n / top) * 100}%` }} /></li>)}</ul> : <p className="mut">Personne n’a encore publié ou ajouté une montre avec sa marque.</p>}
        <h2>Langues des vrais membres</h2><ul className="rank">{s.langues.map((l) => <li key={l.lang}><span>{LANGS[l.lang as Lang] ?? 'Pas encore choisie'}</span><b>{f(l.n)}</b></li>)}</ul></section></div>
    <details><summary>Voir les 30 jours en tableau</summary><table><thead><tr><th>Jour</th><th>Inscrits</th><th>Publications</th></tr></thead><tbody>{[...s.jours].reverse().map((d) => <tr key={d.d}><td>{date(d.d)}</td><td>{d.membres}</td><td>{d.posts}</td></tr>)}</tbody></table></details></div>;
}
