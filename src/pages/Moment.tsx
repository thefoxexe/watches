import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type MouseEvent, type PointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { Camera, Crop, justNow, native, takePhoto, type Shot } from '../camera';
import { Film } from '../film';
import { NONE, Choose, Shutter, Tag } from '../choose';
import { A, go, useApp, useData } from '../lib/app';
import { WHO, db, get, type Watch, type Who } from '../lib/db';
import { days, done, lit, saved, soon, ten } from '../lib/ten';
import { Dial, Timer, Week, behind, punctual, shareTen } from '../ritual';
import { ago, plural } from '../lib/util';
import { calm, launch } from '../motion';
import { At, Avatar, By, Flames, Icon, Remove, Report, Wait } from '../ui';
import { tr, mark } from '../lib/i18n';

/** « What are you wearing? » : prise sur le moment, jamais importée, visible jusqu'au prochain 10 h 10. */
export const SAY = mark('What are you wearing?');
const LATE = mark('Ici, la photo se prend sur le moment, sans passer par la galerie.');
const box = () => db.storage.from('moments');
export interface Moment { id: string; photo: string; brand: string | null; model: string; line: string; created_at: string; late: number | null; author: Who & { flames?: number; flame_day?: string | null; joker_day?: string | null }; url: string }

const read = (): string[] => { try { return JSON.parse(localStorage.vus ?? '[]'); } catch { return []; } };
const saw = (id: string) => { try { const l = read(); if (!l.includes(id)) localStorage.vus = JSON.stringify([...l, id].slice(-400)); } catch { /* navigation privée */ } };

/** Les photos du moment, par membre : soi, puis ceux qu'on suit, puis les autres. */
export function useMoments(only?: string, off = false) {
  const { me, list, has } = useApp();
  return useData(async () => {
    if (off) return [];
    let q = db.from('moments').select(`id,photo,brand,model,line,created_at,late,author:profiles!author(${WHO},flames,flame_day,joker_day)`).gt('until', new Date().toISOString()).order('created_at', { ascending: false }).limit(200); if (only) q = q.eq('author', only);
    const rows = (await get<Moment[]>(q)).filter((x) => !has('blocks', x.author.id)).reverse(); if (!rows.length) return [];
    const { data } = await box().createSignedUrls(rows.map((x) => x.photo), 3600), urls = new Map((data ?? []).map((x) => [x.path, x.signedUrl])), by = new Map<string, Moment[]>();
    for (const r of rows) { const url = urls.get(r.photo); if (url) by.set(r.author.id, [...(by.get(r.author.id) ?? []), { ...r, url }]); }
    const follows = list('follows'), rank = (g: Moment[]) => (g[0].author.id === me?.id ? 0 : follows.includes(g[0].author.id) ? 1 : 2);
    return [...by.values()].sort((a, b) => rank(a) - rank(b) || b.at(-1)!.created_at.localeCompare(a.at(-1)!.created_at));
  }, [only, off, me?.id]);
}
/** Efface pour de bon les siennes une fois passées. */
async function sweep(id: string) {
  const old = await get<{ id: string; photo: string }[]>(db.from('moments').select('id,photo').eq('author', id).lt('until', new Date().toISOString()).limit(100)); if (!old.length) return;
  const r = await box().remove(old.map((x) => x.photo)); if (!r.error) await get(db.from('moments').delete().in('id', old.map((x) => x.id)));
}

/** Tant qu'on n'a pas montré sa montre depuis le dernier 10 h 10, celles des autres restent floues. */
const useVeil = () => { const { me } = useApp(); return !soon() && (!me || !done(me)); };
const until = (ms: number) => { const m = Math.max(1, Math.ceil(ms / 6e4)); return (m < 60 ? tr('{0} min', m) : tr('{0} h', Math.round(m / 60))).replace(' ', '\u00a0'); };
const useNow = (fast: boolean) => { const [, set] = useState(0); useEffect(() => { const t = setInterval(() => set((n) => n + 1), fast ? 250 : 5000); return () => clearInterval(t); }, [fast]); };
/** « 10-10 » ne se coupe jamais en fin de ligne. */
const whole = (t: string) => t.replace(/10-10/g, '10\u2060-\u206010');
/** Le rendez-vous du jour, en haut du fil : l'attente, les cinq minutes, le retard, puis la récompense. */
function Rdv({ shoot }: { shoot: () => void }) {
  const { me } = useApp(), t = ten(), wait = soon(), ok = !!me && !wait && done(me), n = me ? lit(me) : 0, on = t.left > 0 && !wait && !ok; useNow(on || t.next < 6e4); if (ok) return null; // c'est fait : plus rien ici, tout est sur le profil
  const [title, text] = on ? [tr('C’est l’heure du 10-10'), n > 1 ? tr('Vos {0} flammes sont en jeu.', n) : tr('Montrez la montre que vous portez.')]
    : me ? [tr('Votre 10-10 vous attend'), saved(me) ? tr('Votre joker de la semaine a sauvé vos flammes hier.') : n ? tr('Vos flammes s’éteignent dans {0}.', until(t.next)) : `${behind(t.late)}${tr(', ça compte encore.')}`]
    : [tr('Chaque jour, à 10 h 10'), tr('Tout le monde montre sa montre. Le prochain dans {0}.', until(t.next))];
  return <div className="ten" data-on={on}><Dial left={on ? t.left : undefined} size={on ? 148 : 84} /><div>{on && <Timer left={t.left} />}<b>{whole(title)}</b><p>{whole(text)}</p>{me && !on && <p className="row7"><Week n={n} />{n > 0 && <Flames n={n} />}</p>}<A className="how" href="/le-10-10">{tr('Comment ça marche')}</A></div>
    <button type="button" className={on ? 'btn go' : 'btn'} aria-label={tr('Faire mon 10-10')} onClick={shoot}><Icon n="camera" /><span>{tr('Faire mon 10-10')}</span></button></div>;
}
/** Les flammes, sur un profil. Les toucher explique ce que c'est ; sur le sien, on y retrouve aussi son 10-10 du jour. */
export function Fire({ who, best, mine }: { who: Who & { flames?: number; flame_day?: string | null; joker_day?: string | null }; best?: number; mine: boolean }) {
  const n = lit(who), [open, setOpen] = useState(false);
  if (!n) return null;
  return <><button type="button" className="fire" aria-haspopup="dialog" onClick={() => setOpen(true)}><Flames n={n} /><span>{n > 1 ? tr('jours de suite au 10-10') : tr('Première flamme au 10-10')}{(best ?? 0) > n && `, ${tr('record {0}', best!)}`}</span></button>{open && <What n={n} own={mine && done(who)} close={() => setOpen(false)} />}</>;
}
const maker = (b: string | null, name: (b: string) => string) => (b && b !== 'autres' ? name(b) : '');
function What({ n, own, close }: { n: number; own: boolean; close: () => void }) {
  const { me, attempt, brandName } = useApp(), dlg = useRef<HTMLDialogElement>(null), [busy, setBusy] = useState(false), q = useMoments(), x = own ? q.data?.find((g) => g[0].author.id === me?.id)?.filter((m) => m.late !== null).at(-1) : undefined, shut = () => dlg.current?.close();
  useEffect(() => { dlg.current?.showModal(); }, []);
  const share = async () => { if (!x || busy) return; setBusy(true); await attempt(() => shareTen({ ...x, name: maker(x.brand, brandName) }, n, me!.handle)); setBusy(false); };
  return <dialog ref={dlg} className="sheet-l" aria-labelledby="fire-t" onClose={close} onClick={(e) => { if (e.target === dlg.current) shut(); }}><div><p className="big-f"><Flames n={n} /></p><h2 id="fire-t">{whole(own ? tr('Votre 10-10 est fait') : n > 1 ? tr('{0} jours de suite au 10-10', n) : tr('Première flamme au 10-10'))}</h2>{own && <p>{tr('Le prochain dans {0}.', until(ten().next))}</p>}
    <p>{tr('Chaque jour à 10 h 10, tout le monde montre la montre qu’il porte. Une flamme de plus par jour de suite.')}</p>
    {x ? <button type="button" className="btn go" disabled={busy} onClick={share}>{whole(tr('Partager mon 10-10'))}</button> : <button type="button" className="btn go" onClick={shut}>{tr('Compris')}</button>}<A className="btn line" href="/le-10-10" onClick={shut}>{tr('Comment ça marche')}</A></div></dialog>;
}

let fresh: File | null = null; // la photo prise depuis le fil, en route vers la page de publication
/** `followed` : comme le fil « Abonnements », seulement soi et les membres qu'on suit. */
export function Moments({ fresh: turn = 0, followed }: { fresh?: number; followed?: boolean }) {
  const { me, gate, toast, list } = useApp(), q = useMoments(), [at, setAt] = useState(-1), [from, setFrom] = useState<Point>(), [, again] = useState(0), follows = list('follows'), all = (q.data ?? []).filter((g) => !followed || g[0].author.id === me?.id || follows.includes(g[0].author.id)), mine = all.find((g) => g[0].author.id === me?.id), others = all.filter((g) => g !== mine), seen = read(), veil = useVeil(), shoot = async () => { if (!gate(tr('Créez un compte pour montrer ce que vous portez'))) return; if (native()) { const f = await takePhoto(); if (!f) return; if (!justNow(f)) return toast(LATE); fresh = f; } go('/now'); };
  useEffect(() => { if (me) sweep(me.id).catch(() => {}); }, [me?.id]);
  useEffect(() => { const id = setTimeout(() => { setAt(-1); q.load(); again((n) => n + 1); }, ten().next + 1500); return () => clearTimeout(id); }, [q.data]); // eslint-disable-line -- à 10 h 10, tout repart de zéro
  useEffect(() => { if (turn) q.load(); }, [turn]); // eslint-disable-line
  const open = (e: MouseEvent<HTMLElement>, g: Moment[]) => { setFrom(middle(e.currentTarget.querySelector('.halo')!)); setAt(all.indexOf(g)); };
  const ring = (g: Moment[]) => g.some((x) => !seen.includes(x.id));
  return <section className="now" aria-label={SAY}>{!soon() && <Rdv shoot={shoot} />}
    <ul>
      {soon() ? <li className="count-t"><A href="/le-10-10"><span className="halo"><b>{days() ? tr('J-{0}', days()) : '10:10'}</b></span><span><b>{SAY}</b><small>{days() ? tr('Premier 10-10 le 1er janvier, à 10 h 10') : tr('Le premier 10-10, c’est ce matin.')}</small></span></A></li> : <li className="self">{mine ? <button type="button" onClick={(e) => open(e, mine)} aria-label={tr('Voir la vôtre')}><span className="halo" data-new={ring(mine)}><img src={mine.at(-1)!.url} alt="" /></span>{tr('Vous')}</button> : <button type="button" onClick={shoot} aria-label={tr('Prendre la vôtre')}><span className="halo empty-halo">{me ? <Avatar who={me} size={66} /> : <Icon n="camera" />}</span>{tr('Vous')}</button>}<button type="button" className="plus" onClick={shoot} aria-label={SAY}><Icon n="plus" /></button></li>}
      {others.map((g) => <li key={g[0].author.id}><button type="button" onClick={(e) => open(e, g)}><span className="halo" data-new={ring(g)} data-veil={veil}><img src={g.at(-1)!.url} alt="" /></span><span className="nm">@{g[0].author.handle}</span><Flames n={lit(g[0].author)} /></button></li>)}
      {q.data && !soon() && others.length < 3 && <li className="ask-now"><button type="button" onClick={shoot}><b>{SAY}</b><span>{whole(tr('Votre montre, en direct, jusqu’au prochain 10-10.'))}</span></button></li>}
    </ul>
    {at >= 0 && all[at] && <Viewer all={all} start={at} from={from} close={() => { setAt(-1); again((n) => n + 1); }} changed={q.load} />}
  </section>;
}

type Point = [number, number];
export const middle = (e: Element): Point => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
/** Plein écran, ouvert depuis le rond touché : à droite ou à gauche pour avancer, doigt posé pour arrêter, vers le bas pour fermer. */
export function Viewer({ all, start, from, close, changed }: { all: Moment[][]; start: number; from?: Point; close: () => void; changed: () => Promise<unknown> }) {
  const { me, brandName, gate } = useApp(), closed = useVeil(), dlg = useRef<HTMLDialogElement>(null), firstNew = (g: Moment[]) => { const s = read(), i = g.findIndex((x) => !s.includes(x.id)); return i < 0 ? 0 : i; };
  const [pos, setPos] = useState(() => [start, firstNew(all[start])]), [hold, setHold] = useState(false), [ready, setReady] = useState(false), down = useRef(0), dir = useRef(0), p0 = useRef<Point>([0, 0]), drag = useRef<Point>([0, 0]), g = all[pos[0]], x = g?.[Math.min(pos[1], g.length - 1)];
  useEffect(() => { dlg.current?.showModal(); dlg.current?.focus(); }, []);
  const own = !!x && x.author.id === me?.id, veil = closed && !own;
  useEffect(() => { if (x && !veil) saw(x.id); setReady(false); setHold(false); }, [x?.id]); // eslint-disable-line
  useEffect(() => { if (x && me && !own && !veil) db.rpc('saw', { what: x.id }).then(() => {}, () => {}); }, [x?.id, me?.id]); // eslint-disable-line
  if (!x) return null;
  const quit = () => { const d = dlg.current; if (!d || 'bye' in d.dataset) return; d.dataset.bye = ''; setTimeout(() => d.close(), calm() ? 0 : 300); };
  const step = (d: number) => { const [i, j] = pos; if (g[j + d]) setPos([i, j + d]); else hop(d, d > 0 ? undefined : -1); };
  const hop = (d: number, last?: number) => { const i = pos[0] + d, to = all[i]; if (to) { dir.current = d; setPos([i, last ? to.length - 1 : firstNew(to)]); } else if (d > 0) quit(); };
  const slide = (e: PointerEvent<HTMLElement>, on: boolean) => { const f = e.currentTarget.closest<HTMLElement>('.frame')!, y = on ? Math.max(0, drag.current[1]) : 0; f.style.transition = on ? 'none' : 'transform .35s var(--out), border-radius .35s'; f.style.transform = y ? `translateY(${y}px) scale(${1 - y / 1600})` : ''; f.style.borderRadius = y ? '18px' : ''; };
  const tap = (d: number) => ({
    onPointerDown: (e: PointerEvent<HTMLElement>) => { down.current = Date.now(); p0.current = [e.clientX, e.clientY]; drag.current = [0, 0]; setHold(true); },
    onPointerMove: (e: PointerEvent<HTMLElement>) => { if (!hold || e.pointerType === 'mouse') return; const [x, y] = drag.current = [e.clientX - p0.current[0], e.clientY - p0.current[1]]; if (y > 10 && y > Math.abs(x)) slide(e, true); },
    onPointerUp: (e: PointerEvent<HTMLElement>) => { const [x, y] = drag.current; setHold(false); if (Math.max(Math.abs(x), Math.abs(y)) < 12) return; down.current = 1; if (y > 110 && y > Math.abs(x)) return quit(); slide(e, false); if (Math.abs(x) > 50 && Math.abs(x) > Math.abs(y)) hop(x < 0 ? 1 : -1); },
    onPointerLeave: () => setHold(false), onPointerCancel: (e: PointerEvent<HTMLElement>) => { setHold(false); slide(e, false); }, onContextMenu: (e: MouseEvent) => e.preventDefault(), onClick: () => { if (Date.now() - down.current < 350 || !down.current) step(d); down.current = 0; } });
  return <dialog ref={dlg} tabIndex={-1} className="viewer" aria-label={`${SAY} @${x.author.handle}`} style={from && { '--ox': `${from[0]}px`, '--oy': `${from[1]}px` } as CSSProperties} onCancel={(e) => { if (e.target === e.currentTarget) { e.preventDefault(); quit(); } }} onClose={(e) => e.target === e.currentTarget && close()} onKeyDown={(e) => { if (e.target instanceof HTMLTextAreaElement) return; if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); }}>
    <div className="frame" key={x.author.id} data-dir={dir.current} data-veil={veil}><img key={x.id} style={{ animationPlayState: hold || !ready ? 'paused' : 'running' }} src={x.url} alt={tr('Montre de @{0}{1}', x.author.handle, x.brand ? `, ${brandName(x.brand)} ${x.model}` : '')} onLoad={() => setReady(true)} onError={() => setReady(true)} draggable={false} />
      <button type="button" className="tap" aria-label={tr('Précédente')} {...tap(-1)} /><button type="button" className="tap next" aria-label={tr('Suivante')} {...tap(1)} />
      <div className="over-v"><p className="bars" aria-hidden="true">{g.map((m, i) => <i key={m.id} data-past={i < pos[1]}>{i === pos[1] && <b key={x.id} style={{ animationPlayState: hold || !ready ? 'paused' : 'running' }} onAnimationEnd={() => step(1)} />}</i>)}</p>
        <div className="between"><A className="by" href={`/m/${x.author.handle}`}><Avatar who={x.author} size={36} /><span><b><At who={x.author} /> <Flames n={lit(x.author)} /></b><small>{ago(x.created_at)}{x.late !== null && <em data-ok={!x.late}>{punctual(x.late)}</em>}</small></span></A><button type="button" className="shut-v" onClick={quit} aria-label={tr('Fermer')}><Icon n="x" /></button></div></div>
      {veil && <div className="veil"><Icon n="lock" /><b>{tr('Montrez votre montre pour voir celle de @{0}', x.author.handle)}</b><button type="button" className="btn go" onClick={() => { dlg.current?.close(); if (gate(tr('Créez un compte pour montrer ce que vous portez'))) go('/now'); }}>{tr('Faire mon 10-10')}</button></div>}
      <div className="under-v">{!veil && x.brand && <A href={`/salons/${x.brand}`}><b>{brandName(x.brand)}</b> {x.model}</A>}{!veil && x.line && <p>{x.line}</p>}
        <p className="tools" onClickCapture={() => setHold(true)}>{me && !own && !veil && <Love key={x.id} id={x.id} back={() => setHold(false)} />}{(own || (me?.team && ours(x.author.id))) && <Views key={x.id} id={x.id} back={() => setHold(false)} />}{own && x.late !== null && <button type="button" className="text" onClick={() => { shareTen({ ...x, name: maker(x.brand, brandName) }, lit(x.author), x.author.handle).catch(() => {}).finally(() => setHold(false)); }}>{tr('Partager')}</button>}{(x.author.id === me?.id || me?.team) && <Remove run={async () => { const r = await box().remove([x.photo]); if (r.error) throw new Error(tr('La photo n’a pas pu être effacée.')); await get(db.from('moments').delete().eq('id', x.id)); await changed(); quit(); }} />}{x.author.id !== me?.id && <Report kind="moments" id={x.id} path={`/m/${x.author.handle}`} />}</p></div>
    </div></dialog>;
}

/** Un cœur : son auteur est prévenu. Il se pose tout de suite, et se retire si l'envoi échoue. */
function Love({ id, back }: { id: string; back: () => void }) {
  const { me, attempt } = useApp(), q = useData(async () => !!(await get(db.from('moment_likes').select('moment').eq('moment', id).eq('member', me!.id).maybeSingle())), [id]), [now, setNow] = useState<boolean | null>(null), [busy, setBusy] = useState(false), on = now ?? !!q.data;
  const flip = async () => { if (busy || q.data === undefined) return back(); setBusy(true); setNow(!on); if (!await attempt(() => get(on ? db.from('moment_likes').delete().eq('moment', id).eq('member', me!.id) : db.from('moment_likes').insert({ moment: id })))) setNow(on); setBusy(false); setTimeout(back, 0); };
  return <button type="button" className="love" aria-pressed={on} aria-label={tr('J’aime')} onClick={flip}><Icon n="heart" fill={on} /></button>;
}
const ours = (id: string) => id.startsWith('00000000-0000-4000-8000-10000000');
/** Le nombre de vues, et qui : seul l'auteur les voit. Tout s'arrête pendant qu'on lit la liste. */
function Views({ id, back }: { id: string; back: () => void }) {
  const { has } = useApp(), [open, setOpen] = useState(false), ref = useRef<HTMLDialogElement>(null);
  const q = useData(async () => { const [v, l] = await Promise.all([get<{ created_at: string; who: Who }[]>(db.from('moment_views').select(`created_at,who:profiles!member(${WHO})`).eq('moment', id).order('created_at', { ascending: false }).limit(1000)), get<{ member: string }[]>(db.from('moment_likes').select('member').eq('moment', id).limit(1000))]), fans = new Set(l.map((x) => x.member)); return v.filter((x) => !has('blocks', x.who.id)).map((x) => ({ ...x, on: fans.has(x.who.id) })).sort((a, b) => +b.on - +a.on); }, [id]), n = q.data?.length ?? 0, hearts = q.data?.filter((x) => x.on).length ?? 0;
  useEffect(() => { if (open) ref.current?.showModal(); }, [open]);
  return <><button type="button" className="eyes" disabled={!q.data} onClick={() => setOpen(true)}><Icon n="eye" />{q.data ? plural(n, 'vue') : ' '}{hearts > 0 && <><Icon n="heart" fill />{hearts}</>}</button>
    {open && createPortal(<dialog ref={ref} className="folk" aria-labelledby="seen-t" onCancel={(e) => e.stopPropagation()} onClose={(e) => { e.stopPropagation(); setOpen(false); back(); }}><div className="between"><h2 id="seen-t">{tr('Ils ont vu cette photo')}</h2><button type="button" onClick={() => ref.current?.close()} aria-label={tr('Fermer')}><Icon n="x" /></button></div>
      {!q.data ? <Wait error={q.error} /> : n ? <ul>{q.data.map((v) => <li key={v.who.id}><By who={v.who} size={44} />{v.on && <Icon n="heart" fill />}<small className="mut">{ago(v.created_at)}</small></li>)}</ul> : <p className="mut">{tr('Personne pour l’instant.')}</p>}</dialog>, document.body)}</>;
}

/** Prendre la sienne : appareil photo d'abord, le reste est facultatif. */
/** Le chrono, posé au-dessus de l'appareil photo. */
function Chrono() { const { me } = useApp(), t = ten(), on = t.left > 0 && !soon() && !(me && done(me)); useNow(on); return on ? createPortal(<div className="chrono"><Dial left={t.left} size={58} /><Timer left={t.left} /></div>, document.querySelector('dialog[open]') ?? document.body) : null; }
export function MomentPage() {
  const { me, attempt, toast, brandName, reloadMe } = useApp(), [raw, setRaw] = useState(fresh), [cam, setCam] = useState(() => !native()), [shot, setShot] = useState<(Shot & { url: string }) | null>(null), [busy, setBusy] = useState(false), [v, setV] = useState(NONE), [ask, setAsk] = useState(false);
  const mine = useData(() => get<Watch[]>(db.from('watches').select('*').eq('owner', me!.id).order('created_at', { ascending: false })), []).data ?? [];
  useEffect(() => () => { if (shot) URL.revokeObjectURL(shot.url); }, [shot]);
  useEffect(() => { fresh = null; }, []);
  const take = async () => { if (!native()) return setCam(true); const f = await takePhoto(); if (!f) return; if (justNow(f)) setRaw(f); else toast(LATE); };
  const keep = (s: Shot) => setShot({ ...s, url: URL.createObjectURL(s.blob) });
  const send = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); if (!shot || busy) return; setBusy(true); const f = new FormData(e.currentTarget), photo = `${me!.id}/${crypto.randomUUID()}.jpg`;
    if (await launch({ img: shot.url, ticks: 24, wait: tr('Un instant…'), ok: ten().left > 0 && !soon() && !done(me!) ? tr('10-10 fait, à l’heure !') : tr('En ligne jusqu’au prochain 10-10.'), sub: v.brand ? `${brandName(v.brand)} ${v.model}`.trim() : undefined }, () => attempt(async () => {
      const up = await box().upload(photo, shot.blob, { contentType: 'image/jpeg' }); if (up.error) throw new Error(tr('La photo n’a pas pu être envoyée. Réessayez.'));
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone; if (tz && (await db.from('push_prefs').insert({ tz })).error) await db.from('push_prefs').update({ tz }).eq('member', me!.id); // 10 h 10 se compte à l'heure du membre
      try { await get(db.from('moments').insert({ photo, w: shot.w, h: shot.h, line: String(f.get('line') ?? '').trim(), ...(v.brand ? { brand: v.brand, model: v.model } : {}) })); } catch (err) { await box().remove([photo]); throw err; }
      await reloadMe();
    }))) { dispatchEvent(new CustomEvent('prevenir', { detail: 'dix' })); go('/', true); }
    setBusy(false);
  };
  return <div className="wrap page narrow moment"><h1>{SAY}</h1><Chrono key={`${cam}`} />
    {shot ? <form className="fields" onSubmit={send}><figure><img src={shot.url} alt={tr('Votre photo')} width={shot.w} height={shot.h} /><Tag v={v} empty={tr('Quelle montre ?')} onClick={() => setAsk(true)} /></figure>
      <div className="fields"><label>{tr('Un mot')}<input id="n-line" name="line" maxLength={120} placeholder={tr('Facultatif')} autoComplete="off" /></label>
        <p className="row"><button className="btn" disabled={busy}>{busy ? tr('Un instant…') : tr('Publier jusqu’au prochain 10-10')}</button><button type="button" className="btn line" disabled={busy} onClick={take}>{tr('Reprendre')}</button></p></div>{ask && <Choose photo={shot.url} mine={mine} done={(x) => { setV(x); setAsk(false); }} close={() => setAsk(false)} />}</form>
    : <><p className="lede">{tr('Ce que vous portez, maintenant. La photo se prend ici, sans passer par votre galerie, et disparaît au prochain 10-10.')}</p><Film n="jour" /><Shutter onClick={take}>{tr('Photographier')}</Shutter></>}
    {cam && <Camera ratio={9 / 16} title={SAY} done={(s) => { keep(s); setCam(false); }} close={() => setCam(false)} />}{raw && <Crop src={raw} only={9 / 16} done={keep} close={() => setRaw(null)} />}</div>;
}
