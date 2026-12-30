import { useEffect, useRef, useState } from 'react';
import { A, go, useApp, useData, useHead } from '../lib/app';
import { db, get, photoUrl } from '../lib/db';
import { friend, GAME, useGame, willPlay, type Game } from '../lib/game';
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
/** Le lien personnel, prêt dès l'inscription : chaque ami venu qui poste à son tour donne trois chances. */
function Friends({ handle, g }: { handle: string; g: Game }) {
  const { toast } = useApp(), url = `${location.origin}/concours?ami=${handle}`, text = tr('Je tente de gagner cette Casio. Viens, on a plus de chances à deux :'), m = g.mine;
  const copy = async () => { try { await navigator.clipboard.writeText(url); toast(tr('Lien copié.')); } catch { toast(url); } };
  const send = async () => { try { await navigator.share({ title: '10-10', text, url }); } catch (e) { if ((e as Error).name !== 'AbortError') await copy(); } };
  return <section className="mate-g"><div><h2>{tr('Votre lien d’invitation')}</h2><p>{tr('Chaque ami qui vient avec ce lien et poste sa montre augmente vos chances de gagner.')}</p></div>
    <div className="link-g"><input readOnly value={url.replace(/^https?:\/\/(www\.)?/, '')} aria-label={tr('Votre lien d’invitation')} onFocus={(e) => e.target.select()} /><button type="button" className="btn line" onClick={copy}><Icon n="link" />{tr('Copier')}</button></div>
    <p className="row">{'share' in navigator && <button type="button" className="btn" onClick={send}>{tr('Envoyer à un ami')}</button>}<a className="btn line" href={`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`} target="_blank" rel="noopener noreferrer">WhatsApp</a></p>
    <p className="came-g" role="status"><b>{g.came}</b>{g.came > 1 ? tr('amis invités') : tr('ami invité')}</p>
    {!m ? <p className="mut">{tr('Postez d’abord votre montre : c’est ce qui vous fait entrer dans le tirage.')}</p> : !m.tag && <p className="mut">{tr('Taguez un ami sous notre vidéo avec votre pseudo @{0} : ça compte aussi.', handle)}</p>}</section>;
}
/** Le panneau du concours, pour l'équipe seule : la base refuse tout autre compte. En français. */
function Desk({ g, again }: { g: Game; again: () => void }) {
  type Row = { id: string; handle: string; post: string | null; at: string | null; friends: number; tag: boolean; joined: string; aside: boolean; mail: string | null };
  const { attempt, toast } = useApp(), q = useData(() => get<Row[]>(db.rpc('game_list', { g: GAME })), [g.players, g.state, g.winner?.handle]), [days, setDays] = useState(14), [sure, setSure] = useState(''), [busy, setBusy] = useState(false);
  const mail = useData(() => get<{ sent: number; left: number }>(db.rpc('game_mail_state', { g: GAME })), [g.state]), run = async (f: () => Promise<unknown>, say: string) => { setBusy(true); if (await attempt(f)) toast(say); setBusy(false); setSure(''); again(); q.load(); mail.load(); };
  const draw = (more: boolean) => run(() => get(db.rpc('game_draw', { g: GAME, again: more })), 'Le gagnant est tiré au sort.'), rows = q.data ?? [], win = rows.find((r) => r.mail);
  const ask = (k: string, label: string, yes: string, f: () => void) => (sure === k ? <span className="sure"><button type="button" className="btn" disabled={busy} onClick={f}>{yes}</button><button type="button" className="text" onClick={() => setSure('')}>Annuler</button></span> : <button type="button" className="btn" onClick={() => setSure(k)}>{label}</button>);
  return <section className="boss-g"><h2>Gestion du concours</h2><p className="mut">Vous seul voyez cette partie.</p>
    {g.state === 'cache' && <><p>La page est <b>cachée</b> : personne d’autre ne la voit. Lancez-la quand vous avez la montre et que la vidéo est prête.</p><p className="row"><label className="days-g">Durée<select value={days} onChange={(e) => setDays(+e.target.value)}>{[7, 10, 14, 21].map((n) => <option key={n} value={n}>{n} jours</option>)}</select></label>{ask('go', 'Lancer le concours', `Oui, lancer pour ${days} jours`, () => run(() => get(db.rpc('game_start', { g: GAME, days })), 'Le concours est lancé.'))}</p></>}
    {(g.state === 'cache' || g.state === 'ouvert') && <div className="post-g"><b>Mail aux membres</b><p className="mut">Ceux qui ont posté apprennent qu’ils participent, les autres qu’ils peuvent poster. {mail.data && `Reçu : ${mail.data.sent}. En attente : ${mail.data.left}.`}{g.state === 'cache' && ' L’envoi s’ouvre une fois le concours lancé.'}</p><p className="row"><button type="button" className="btn line" disabled={busy} onClick={() => run(() => get(db.rpc('game_mail', { g: GAME, essai: true })), 'Les deux versions arrivent dans votre boîte.')}>M’envoyer un essai</button>{g.state === 'ouvert' && !!mail.data?.left && ask('mail', 'Envoyer le mail', `Oui, envoyer à ${mail.data.left} membres`, () => run(() => get(db.rpc('game_mail', { g: GAME })), 'Le mail part.'))}</p></div>}
    {g.state === 'fini' && <p className="row">{ask('draw', 'Tirer le gagnant au sort', 'Oui, tirer maintenant', () => draw(false))}</p>}
    {g.state === 'tire' && <><p>Gagnant : <b>@{g.winner?.handle ?? 'compte supprimé'}</b>, parmi {g.among} participants.{win && <> Écrivez-lui à <a href={`mailto:${win.mail}`}>{win.mail}</a>.</>}</p><p className="row">{ask('again', 'Refaire le tirage', 'Oui, écarter ce gagnant et retirer', () => draw(true))}</p></>}
    {rows.length > 0 && <table><thead><tr><th>Participant</th><th>Amis invités</th><th>Inscrit</th><th /></tr></thead><tbody>{rows.map((r) => <tr key={r.id} data-off={r.aside}><td><A href={r.post ? `/photo/${r.post}` : `/m/${r.handle}`}>@{r.handle}</A></td><td>{r.aside ? 'Écarté' : r.friends}</td><td>{ago(r.joined)}</td><td>{!r.aside && <button type="button" className="text" disabled={busy} onClick={() => run(() => get(db.rpc('game_tag', { g: GAME, who: r.id, yes: !r.tag })), r.tag ? 'Tag retiré.' : 'Tag compté.')}>{r.tag ? 'Retirer le tag' : '+1 tag'}</button>} <button type="button" className="text" disabled={busy} onClick={() => run(() => get(db.rpc('game_out', { g: GAME, who: r.id, yes: !r.aside })), r.aside ? 'Remis dans le concours.' : 'Écarté du concours.')}>{r.aside ? 'Remettre' : 'Écarter'}</button></td></tr>)}</tbody></table>}
    <p className="mut">Quelqu’un a tagué un ami sous votre vidéo ? Cherchez son pseudo 10-10 dans le commentaire et cliquez sur « +1 tag ». Les amis venus par le lien se comptent tout seuls.</p><p className="mut">Vos comptes 10-10 et le vôtre ne participent jamais. Lien à poster : 10-10.watch/concours?pub=insta (ou tiktok, ou mp).</p></section>;
}
export default function GamePage() {
  const { me } = useApp(), q = useGame(), g = q.data, live = g?.state === 'ouvert', load = useRef(q.load); load.current = q.load;
  useEffect(() => { if (!live) return; const t = setInterval(() => { if (!document.hidden) load.current(); }, 15000); return () => clearInterval(t); }, [live]); // le nombre de participants, en direct
  useHead(g ? tr('Gagnez cette montre | 10-10') : undefined, tr('Postez une photo de votre montre sur 10-10 et tentez de gagner une Casio à cadran vert. Gratuit.'), g?.state === 'cache');
  if (g === undefined) return <Wait error={q.error} />; if (!g) return <Missing />;
  const on = g.state === 'ouvert', soon = g.state === 'cache', mine = g.mine, by = !me && on && friend();
  const play = () => { willPlay(); go(me ? '/publier' : '/compte/inscription'); };
  return <div className="game" data-me={on && !!me}>
    <section className="hero-g"><img src="/concours/casio-tissu.webp" width={1600} height={1200} alt={tr('Casio MTP-1302 à cadran vert, posée sur un tissu coloré')} fetchPriority="high" /><div>{by && <p className="by-g">{tr('@{0} vous invite', by)}</p>}<h1>{tr('Montrez votre montre. Gagnez celle-ci.')}</h1><p className="lede">{tr('Postez une photo de votre montre. Une Casio à cadran vert, neuve, est tirée au sort parmi ceux qui participent.')}</p>
      {on && g.posted > 1 && <p className="live-g" role="status"><i />{tr('{0} comptes ont déjà posté leur montre', g.posted)}</p>}
      {on && <Clock ends={g.ends!} over={q.load} />}
      {g.state === 'fini' && <p className="note-g"><b>{tr('C’est terminé.')}</b> {tr('Le tirage au sort arrive.')}</p>}
      {g.state === 'tire' && <p className="note-g">{g.winner ? <><b><A href={`/m/${g.winner.handle}`}>@{g.winner.handle}</A></b> {tr('remporte la montre, parmi {0} participants.', g.among ?? 0)}</> : tr('Le concours est terminé.')}</p>}
      {mine && on ? <p className="in-g"><Icon n="check" /><span><b>{tr('Vous participez.')}</b> <A href={`/photo/${mine.post}`}>{tr('Voir ma photo')}</A></span></p>
        : (on || soon) && <p className="row"><button type="button" className="btn" disabled={soon} onClick={play}>{me ? tr('Poster ma montre') : tr('Je participe')}</button></p>}
      {on && !me && <p className="mut">{tr('Gratuit. Jusqu’au {0}.', day(g.ends!))}</p>}</div></section>
    <div className="wrap">
      {(on || g.boss) && me && <Friends handle={me.handle} g={g} />}
      {g.boss && <Desk g={g} again={q.load} />}
      <section className="how-g"><h2>{tr('Comment participer')}</h2><ol><li><b>{tr('Créez votre compte')}</b><p>{tr('C’est gratuit et ça prend une minute.')}</p></li><li><b>{tr('Postez votre montre')}</b><p>{tr('N’importe laquelle, de la Swatch à la Patek. Une photo de vous, pas d’Internet.')}</p></li><li><b>{tr('Invitez vos amis')}</b><p>{tr('Envoyez-leur votre lien. Plus ils sont nombreux à poster, mieux c’est pour vous.')}</p></li></ol></section>
      <section className="prize-g"><figure><img src="/concours/casio-poignet.webp" width={820} height={780} alt={tr('La Casio verte au poignet')} loading="lazy" /></figure><figure><img src="/concours/casio-cuir.webp" width={830} height={630} alt={tr('Le cadran vert de la Casio, de près')} loading="lazy" /></figure>
        <div><h2>{tr('La montre')}</h2><p>Casio MTP-1302PD-3AVEF</p><dl className="facts"><div><dt>{tr('Diamètre')}</dt><dd>38,5 mm</dd></div><div><dt>{tr('Bracelet')}</dt><dd>{tr('Acier')}</dd></div><div><dt>{tr('Mouvement')}</dt><dd>{tr('Quartz')}</dd></div><div><dt>{tr('Étanchéité')}</dt><dd>50 m</dd></div></dl></div></section>
      {g.faces.length > 0 && <section className="who-g"><h2>{tr('Ils participent')}</h2><ul>{g.faces.map((f) => <li key={f.id}><A href={`/photo/${f.id}`} aria-label={tr('Photo de @{0}', f.handle)}><img src={photoUrl(f.photo)} alt="" loading="lazy" /><small>@{f.handle}</small></A></li>)}</ul></section>}
      <details className="rules-g prose" id="reglement" open={location.hash === '#reglement'} ref={(e) => { if (e && location.hash === '#reglement') e.scrollIntoView(); }}><summary>{tr('Règlement')}</summary><ul>
        <li>{tr('Concours gratuit, sans obligation d’achat, organisé par 10-10 (contact@10-10.watch).')}</li>
        {g.starts && g.ends && <li>{tr('Du {0} au {1}.', day(g.starts), day(g.ends))}</li>}
        <li>{tr('À gagner : une montre Casio MTP-1302PD-3AVEF neuve, d’une valeur d’environ {0} CHF. Un seul gagnant.', 50)} {tr('Participer ne garantit pas de gagner.')}</li>
        <li>{tr('Ouvert aux personnes de 18 ans ou plus qui habitent en Suisse, en France ou en Belgique.')}</li>
        <li>{tr('Pour participer : publier avant la fin du concours une photo de montre que vous avez prise vous-même. Les membres qui ont déjà publié la leur participent d’office. Un seul compte par personne.')}</li>
        <li>{tr('Une chance par participant, plus trois par ami inscrit avec votre lien et qui publie aussi sa montre (dix amis au maximum), plus une si vous taguez un ami sous la vidéo du concours en indiquant votre pseudo 10-10.')}</li>
        <li>{tr('Le gagnant est tiré au sort par le site dans les 3 jours après la fin. Les comptes de l’équipe 10-10 ne participent pas.')}</li>
        <li>{tr('Il est prévenu par e-mail et son pseudo est affiché ici. Sans réponse sous 7 jours, un autre gagnant est tiré au sort.')}</li>
        <li>{tr('La montre est envoyée sans frais. Elle ne peut pas être échangée contre de l’argent.')}</li>
        <li>{tr('L’adresse du gagnant sert seulement à l’envoi. Les faux comptes et les photos copiées sont écartés.')}</li>
        <li>{tr('Casio, Instagram et TikTok n’organisent pas ce concours et n’y sont pas associés.')}</li></ul><p className="mut">{tr('Photos de la montre : Casio.')}</p></details>
    </div></div>;
}
