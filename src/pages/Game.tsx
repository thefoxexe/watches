import { useEffect, useState } from 'react';
import { A, go, useApp, useData, useHead } from '../lib/app';
import { db, get, photoUrl } from '../lib/db';
import { GAME, useGame, willPlay, type Game } from '../lib/game';
import { locale, tr } from '../lib/i18n';
import { ago } from '../lib/util';
import { Icon, Missing, Wait } from '../ui';

const day = (d: string) => new Date(d).toLocaleString(locale(), { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
/** Le temps qui reste, à la seconde. */
function Clock({ ends, over }: { ends: string; over: () => void }) {
  const [now, setNow] = useState(Date.now), left = Math.max(0, Math.floor((Date.parse(ends) - now) / 1000)), done = !left;
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  useEffect(() => { if (done) over(); }, [done]); // eslint-disable-line react-hooks/exhaustive-deps
  return <dl className="clock-g" role="timer">{([[Math.floor(left / 86400), tr('jours')], [Math.floor(left / 3600) % 24, tr('heures')], [Math.floor(left / 60) % 60, tr('min')], [left % 60, tr('s')]] as const).map(([n, l]) => <div key={l}><dd>{String(n).padStart(2, '0')}</dd><dt>{l}</dt></div>)}</dl>;
}
/** Le lien personnel : chaque ami qui poste à son tour donne une chance de plus. */
function Friends({ handle, n, tag }: { handle: string; n: number; tag: boolean }) {
  const { toast } = useApp(), url = `${location.origin}/concours?ami=${handle}`;
  const send = async () => { try { if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ url }); else { await navigator.clipboard.writeText(url); toast(tr('Lien copié.')); } } catch (e) { if ((e as Error).name !== 'AbortError') toast(url); } };
  return <div className="mate-g"><p><b>{tr('Vos chances : {0} sur 7', 1 + n + +tag)}</b><small>{tr('Amis qui ont posté leur montre : {0} sur 5.', n)} {tag ? tr('Tag sous la vidéo : compté.') : tr('Taguez un ami sous notre vidéo avec votre pseudo @{0} : une chance de plus.', handle)}</small></p><p className="row"><button type="button" className="btn" onClick={send}><Icon n="link" />{tr('Inviter un ami')}</button></p></div>;
}
/** Le panneau du concours, pour l'équipe seule : la base refuse tout autre compte. En français. */
function Desk({ g, again }: { g: Game; again: () => void }) {
  type Row = { id: string; handle: string; post: string | null; at: string | null; friends: number; tag: boolean; joined: string; aside: boolean; mail: string | null };
  const { attempt, toast } = useApp(), q = useData(() => get<Row[]>(db.rpc('game_list', { g: GAME })), [g.players, g.state, g.winner?.handle]), [days, setDays] = useState(7), [sure, setSure] = useState(''), [busy, setBusy] = useState(false);
  const run = async (f: () => Promise<unknown>, say: string) => { setBusy(true); if (await attempt(f)) toast(say); setBusy(false); setSure(''); again(); q.load(); };
  const draw = (more: boolean) => run(() => get(db.rpc('game_draw', { g: GAME, again: more })), 'Le gagnant est tiré au sort.'), rows = q.data ?? [], win = rows.find((r) => r.mail);
  const ask = (k: string, label: string, yes: string, f: () => void) => (sure === k ? <span className="sure"><button type="button" className="btn" disabled={busy} onClick={f}>{yes}</button><button type="button" className="text" onClick={() => setSure('')}>Annuler</button></span> : <button type="button" className="btn" onClick={() => setSure(k)}>{label}</button>);
  return <section className="boss-g"><h2>Gestion du concours</h2><p className="mut">Vous seul voyez cette partie.</p>
    {g.state === 'cache' && <><p>La page est <b>cachée</b> : personne d’autre ne la voit. Lancez-la quand vous avez la montre et que la vidéo est prête.</p><p className="row"><label className="days-g">Durée<select value={days} onChange={(e) => setDays(+e.target.value)}>{[5, 7, 10, 14].map((n) => <option key={n} value={n}>{n} jours</option>)}</select></label>{ask('go', 'Lancer le concours', `Oui, lancer pour ${days} jours`, () => run(() => get(db.rpc('game_start', { g: GAME, days })), 'Le concours est lancé.'))}</p></>}
    {g.state === 'fini' && <p className="row">{ask('draw', 'Tirer le gagnant au sort', 'Oui, tirer maintenant', () => draw(false))}</p>}
    {g.state === 'tire' && <><p>Gagnant : <b>@{g.winner?.handle ?? 'compte supprimé'}</b>, parmi {g.among} participants et {g.tickets} chances.{win && <> Écrivez-lui à <a href={`mailto:${win.mail}`}>{win.mail}</a>.</>}</p><p className="row">{ask('again', 'Refaire le tirage', 'Oui, écarter ce gagnant et retirer', () => draw(true))}</p></>}
    {rows.length > 0 && <table><thead><tr><th>Participant</th><th>Chances</th><th>Inscrit</th><th /></tr></thead><tbody>{rows.map((r) => <tr key={r.id} data-off={r.aside}><td><A href={r.post ? `/photo/${r.post}` : `/m/${r.handle}`}>@{r.handle}</A></td><td>{r.aside ? 'Écarté' : 1 + r.friends + +r.tag}</td><td>{ago(r.joined)}</td><td>{!r.aside && <button type="button" className="text" disabled={busy} onClick={() => run(() => get(db.rpc('game_tag', { g: GAME, who: r.id, yes: !r.tag })), r.tag ? 'Tag retiré.' : 'Une chance de plus.')}>{r.tag ? 'Retirer le tag' : '+1 tag'}</button>} <button type="button" className="text" disabled={busy} onClick={() => run(() => get(db.rpc('game_out', { g: GAME, who: r.id, yes: !r.aside })), r.aside ? 'Remis dans le concours.' : 'Écarté du concours.')}>{r.aside ? 'Remettre' : 'Écarter'}</button></td></tr>)}</tbody></table>}
    <p className="mut">Quelqu’un a tagué un ami sous votre vidéo ? Cherchez son pseudo 10-10 dans le commentaire et cliquez sur « +1 tag ». Les amis venus par le lien se comptent tout seuls.</p><p className="mut">Vos comptes 10-10 et le vôtre ne participent jamais. Lien à poster : 10-10.watch/concours?pub=insta (ou tiktok, ou mp).</p></section>;
}
export default function GamePage() {
  const { me } = useApp(), q = useGame(), g = q.data; useHead(g ? tr('Gagnez cette montre | 10-10') : undefined, tr('Postez une photo de votre montre sur 10-10 et tentez de gagner une Casio à cadran vert. Gratuit.'), g?.state === 'cache');
  if (g === undefined) return <Wait error={q.error} />; if (!g) return <Missing />;
  const on = g.state === 'ouvert', soon = g.state === 'cache', mine = g.mine;
  const play = () => { if (me) return go('/publier'); willPlay(); go('/compte/inscription'); };
  return <div className="game">
    <section className="hero-g"><img src="/concours/casio-tissu.webp" width={1600} height={1200} alt={tr('Casio MTP-1302 à cadran vert, posée sur un tissu coloré')} fetchPriority="high" /><div><h1>{tr('Montrez votre montre. Gagnez celle-ci.')}</h1><p className="lede">{tr('Une Casio à cadran vert, neuve, pour un membre tiré au sort.')}</p>
      {on && <Clock ends={g.ends!} over={q.load} />}
      {g.state === 'fini' && <p className="note-g"><b>{tr('C’est terminé.')}</b> {tr('Le tirage au sort arrive.')}</p>}
      {g.state === 'tire' && <p className="note-g">{g.winner ? <><b><A href={`/m/${g.winner.handle}`}>@{g.winner.handle}</A></b> {tr('remporte la montre, parmi {0} participants.', g.among ?? 0)}</> : tr('Le concours est terminé.')}</p>}
      {mine && on ? <p className="in-g"><Icon n="check" /><span><b>{tr('Vous participez.')}</b> <A href={`/photo/${mine.post}`}>{tr('Voir ma photo')}</A></span></p>
        : (on || soon) && <p className="row"><button type="button" className="btn" disabled={soon} onClick={play}>{me ? tr('Poster ma montre') : tr('Je participe')}</button></p>}
      {on && <p className="mut">{tr('Gratuit. Jusqu’au {0}.', day(g.ends!))}</p>}</div></section>
    <div className="wrap">
      {mine && on && me && <Friends handle={me.handle} n={mine.friends} tag={mine.tag} />}
      {g.boss && <Desk g={g} again={q.load} />}
      <section className="how-g"><h2>{tr('Comment participer')}</h2><ol><li><b>{tr('Créez votre compte')}</b><p>{tr('C’est gratuit et ça prend une minute.')}</p></li><li><b>{tr('Postez votre montre')}</b><p>{tr('N’importe laquelle, de la Swatch à la Patek. Une photo de vous, pas d’Internet.')}</p></li><li><b>{tr('Invitez vos amis')}</b><p>{tr('Plus ils sont nombreux, plus vous avez de chances de gagner.')}</p></li></ol></section>
      <section className="luck-g"><h2>{tr('Vos amis multiplient vos chances')}</h2><ul><li><b>+1</b><span>{tr('Vous postez votre montre.')}</span></li><li><b>+1</b><span>{tr('Vous taguez un ami sous notre vidéo, avec votre pseudo 10-10.')}</span></li><li><b>+5</b><span>{tr('Cinq amis viennent avec votre lien et postent leur montre : une chance chacun.')}</span></li></ul><p>{tr('Avec cinq amis et un tag, vous avez 7 chances au lieu d’une.')} {!mine && tr('Votre lien apparaît ici dès que votre montre est postée.')}</p></section>
      <section className="prize-g"><figure><img src="/concours/casio-poignet.webp" width={820} height={780} alt={tr('La Casio verte au poignet')} loading="lazy" /></figure><figure><img src="/concours/casio-cuir.webp" width={830} height={630} alt={tr('Le cadran vert de la Casio, de près')} loading="lazy" /></figure>
        <div><h2>{tr('La montre')}</h2><p>Casio MTP-1302PD-3AVEF</p><dl className="facts"><div><dt>{tr('Diamètre')}</dt><dd>38,5 mm</dd></div><div><dt>{tr('Bracelet')}</dt><dd>{tr('Acier')}</dd></div><div><dt>{tr('Mouvement')}</dt><dd>{tr('Quartz')}</dd></div><div><dt>{tr('Étanchéité')}</dt><dd>50 m</dd></div></dl></div></section>
      {g.faces.length > 0 && <section className="who-g"><h2>{g.players > 1 ? tr('{0} participants', g.players) : tr('Déjà un participant')}</h2><ul>{g.faces.map((f) => <li key={f.id}><A href={`/photo/${f.id}`} aria-label={tr('Photo de @{0}', f.handle)}><img src={photoUrl(f.photo)} alt="" loading="lazy" /><small>@{f.handle}</small></A></li>)}</ul></section>}
      <section className="rules-g prose"><h2>{tr('Règlement')}</h2><ul>
        <li>{tr('Concours gratuit, sans obligation d’achat, organisé par 10-10 (contact@10-10.watch).')}</li>
        <li>{tr('Ouvert aux personnes de 18 ans ou plus qui habitent en Suisse, en France ou en Belgique.')}</li>
        <li>{tr('Pour participer : publier pendant le concours une photo de montre que vous avez prise vous-même. Un seul compte par personne.')}</li>
        <li>{tr('Une chance par participant, plus une par ami inscrit pendant le concours avec votre lien et qui publie aussi sa montre (cinq au maximum), plus une si vous taguez un ami sous la vidéo du concours en indiquant votre pseudo 10-10.')}</li>
        <li>{tr('Le gagnant est tiré au sort par le site dans les 3 jours après la fin. Les comptes de l’équipe 10-10 ne participent pas.')}</li>
        <li>{tr('Il est prévenu par e-mail et son pseudo est affiché ici. Sans réponse sous 7 jours, un autre gagnant est tiré au sort.')}</li>
        <li>{tr('La montre est envoyée sans frais. Elle ne peut pas être échangée contre de l’argent.')}</li>
        <li>{tr('L’adresse du gagnant sert seulement à l’envoi. Les faux comptes et les photos copiées sont écartés.')}</li>
        <li>{tr('Casio, Instagram et TikTok n’organisent pas ce concours et n’y sont pas associés.')}</li></ul><p className="mut">{tr('Photos de la montre : Casio.')}</p></section>
    </div></div>;
}
