import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { A, useApp } from './lib/app';
import { db, get } from './lib/db';
import type { Hint } from './lib/keep';
import { mark, tr } from './lib/i18n';
import { Icon } from './ui';

/* L'appli sur l'écran d'accueil, et ses notifications. */
interface Ask extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }
let ask: Ask | null = null; const tell = () => dispatchEvent(new Event('appli'));
const ios = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
/** Les navigateurs intégrés à Instagram, TikTok ou Facebook ne savent pas installer un site. */
const boxed = () => /Instagram|FBAN|FBAV|musical_ly|BytedanceWebview|TikTok/i.test(navigator.userAgent);
const phone = () => matchMedia('(pointer: coarse)').matches;
const zone = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Zurich'; } catch { return 'Europe/Zurich'; } };
const installed = () => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
const can = () => !boxed() && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
/** Il y a un chemin vers les notifications : ici même, par l'installation (Apple), ou en sortant d'Instagram ou de TikTok. */
const way = () => can() || ios() || boxed(), detour = () => phone() && !installed() && (!!ask || ios() || boxed());
/** Android : sortir du navigateur caché vers Chrome, sur la page qui active les alertes. */
const CHROME = `intent://${location.host}/compte/notifications#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(`${location.origin}/compte/notifications`)};end`;
export function startApp() {
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); ask = e as Ask; tell(); });
  addEventListener('appinstalled', () => { ask = null; tell(); });
  if ('serviceWorker' in navigator && import.meta.env.PROD) navigator.serviceWorker.register('/sw.js').catch(() => {});
}
const useRedraw = () => { const [, set] = useState(0); useEffect(() => { const f = () => set((n) => n + 1); addEventListener('appli', f); return () => removeEventListener('appli', f); }, []); };
const prompt = async () => { const a = ask; if (!a) return false; await a.prompt(); const { outcome } = await a.userChoice; ask = null; tell(); return outcome === 'accepted'; };

const bytes = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const current = async () => (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription() ?? null;
/** Inscrit cet appareil. La permission se demande au moment du clic, jamais toute seule. */
async function enable() {
  if ((await Notification.requestPermission()) !== 'granted') throw new Error(tr('Les notifications sont bloquées. Autorisez-les pour 10-10 dans les réglages de votre appareil.'));
  const key = await get<string | null>(db.rpc('push_key')); if (!key) throw new Error(tr('Les notifications ne sont pas encore prêtes. Réessayez plus tard.'));
  const reg = await navigator.serviceWorker.ready, sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(key) }).catch(() => { throw new Error('brave' in navigator ? tr('Brave bloque les notifications. Dans ses réglages, Confidentialité et sécurité, activez « Utiliser les services Google pour les messages push », relancez Brave, puis réessayez.') : tr('Votre navigateur a refusé l’inscription. Réessayez, ou ouvrez 10-10 dans Chrome.')); })), j = sub.toJSON();
  await get(db.rpc('save_push', { e: j.endpoint, p: j.keys!.p256dh.replace(/=+$/, ''), a: j.keys!.auth.replace(/=+$/, '') }));
  await db.from('push_prefs').insert({ tz: zone() }); // l'heure locale, pour le silence de la nuit ; ignoré si les choix existent déjà
}
/** En se déconnectant, l'appareil cesse de recevoir les notifications du compte. */
export async function disable() { if (!can()) return; const s = await current().catch(() => null); if (!s) return; await db.from('push_subs').delete().eq('endpoint', s.endpoint); await s.unsubscribe().catch(() => {}); }
function usePush() {
  const { me, attempt } = useApp(), [on, setOn] = useState<boolean>(), [busy, setBusy] = useState(false);
  useEffect(() => { if (!can() || !me) return setOn(false); current().then(async (s) => setOn(!!s && Notification.permission === 'granted' && !!(await get<unknown[]>(db.from('push_subs').select('id').eq('endpoint', s.endpoint))).length)).catch(() => setOn(false)); }, [me?.id]); // eslint-disable-line
  const flip = async (yes: boolean) => { if (busy) return; setBusy(true); if (await attempt(yes ? enable : disable, yes ? tr('Notifications activées sur cet appareil.') : tr('Notifications coupées sur cet appareil.'))) setOn(yes); setBusy(false); };
  return { on, busy, flip };
}

/** Activer les notifications d'un geste ; sur téléphone, on propose d'abord l'installation si elle n'est pas faite. */
function useAlerts() {
  const push = usePush(), [sheet, setSheet] = useState(false);
  const start = async () => { if (detour()) setSheet(true); else await push.flip(true); };
  return { ...push, start, sheet: sheet && <Sheet close={() => setSheet(false)} then={can() ? () => push.flip(true) : undefined} /> };
}
/** Android : un seul bouton. iPhone et iPad : Apple n'en offre pas, on montre donc les gestes. */
function Sheet({ close, then }: { close: () => void; then?: () => void }) {
  const ref = useRef<HTMLDialogElement>(null), [one] = useState(() => !!ask), box = boxed(), out = box && !ios(), shut = () => ref.current?.close();
  useEffect(() => { ref.current?.showModal(); }, []);
  const steps: ReactNode[] = !ios() ? [tr('Ouvrez le menu de votre navigateur.'), tr('Choisissez « Installer » ou « Ajouter à l’écran d’accueil ».')]
    : [...(box ? [tr('Touchez le menu ··· puis « Ouvrir dans le navigateur ».')] : []), <>{tr('Touchez Partager')} <Share /> <small>{tr('Vous ne le voyez pas ? Il est dans le menu ··· de Safari.')}</small></>, tr('Choisissez « Sur l’écran d’accueil », puis « Ajouter ».'), tr('Ouvrez 10-10 depuis sa nouvelle icône, connectez-vous et touchez « Activer ».')];
  return createPortal(<dialog ref={ref} className="add" onClose={close} aria-labelledby="add-t"><img src="/marque/favicon-192.png" alt="" width={72} height={72} /><h2 id="add-t">{out ? tr('Activer les alertes') : tr('10-10 sur votre écran d’accueil')}</h2>
    {out ? <><p>{tr('Instagram et TikTok bloquent les alertes. Ouvrez 10-10 dans Chrome, connectez-vous, puis activez-les.')}</p><a className="btn" href={CHROME}>{tr('Ouvrir dans Chrome')}</a></> : one ? <><p>{then ? tr('Installez l’application, puis les notifications s’activent.') : tr('Une icône sur votre écran d’accueil, en plein écran.')}</p><button type="button" className="btn" onClick={async () => { await prompt().catch(() => false); shut(); then?.(); }}>{tr('Installer')}</button></>
      : <>{then === undefined && ios() && <p>{tr('Sur iPhone et iPad, les notifications passent par l’application installée. C’est vite fait :')}</p>}<ol>{steps.map((x, i) => <li key={i}><span>{x}</span></li>)}</ol></>}
    {then ? <button type="button" className="text" onClick={() => { shut(); then(); }}>{tr('Activer sans installer')}</button> : <button type="button" className={one || out ? 'text' : 'btn line'} onClick={shut}>{one || out ? tr('Plus tard') : tr('J’ai compris')}</button>}</dialog>, document.body);
}
const Share = () => <svg className="share" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.600" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 9.500H5.500v11h13v-11H16M12 14.500v-12M8.500 6 12 2.500 15.500 6" /></svg>;
export function Install() {
  useRedraw(); const [open, setOpen] = useState(false); if (installed()) return <p className="ok"><Icon n="check" />{tr('10-10 est installée sur cet appareil.')}</p>;
  return <div className="app-in"><img src="/marque/favicon-192.png" alt="" width={56} height={56} /><p><b>{tr('Installer 10-10')}</b><small>{tr('Une icône sur votre écran d’accueil, en plein écran.')}</small></p><button type="button" className="btn" onClick={() => (ask ? prompt() : setOpen(true))}>{ask ? tr('Installer') : tr('Comment faire')}</button>{open && <Sheet close={() => setOpen(false)} />}</div>;
}
interface Prefs { comments: boolean; replies: boolean; follows: boolean; likes: boolean; friends: boolean; market: boolean; daily: boolean; quiet: boolean; mail: boolean; mail_comments: boolean; mail_follows: boolean; mail_likes: boolean; mail_friends: boolean; mail_market: boolean; mail_weekly: boolean; messages: boolean; mail_messages: boolean; mail_daily: boolean }
const BASE: Prefs = { comments: true, replies: true, follows: true, likes: true, friends: true, market: true, daily: true, quiet: true, mail: true, mail_comments: true, mail_follows: true, mail_likes: true, mail_friends: true, mail_market: true, mail_weekly: true, messages: true, mail_messages: true, mail_daily: true };
/** Chaque type, avec son réglage par mail et sur le téléphone. */
const KINDS: [string, string, keyof Prefs | null, keyof Prefs | null][] = [
  [mark('Messages privés'), mark('Avec le nom et le début du message'), 'mail_messages', 'messages'],
  [mark('Commentaires et réponses'), mark('Sous vos photos et dans vos discussions'), 'mail_comments', 'comments'],
  [mark('Abonnés'), mark('Nouveaux abonnés et demandes'), 'mail_follows', 'follows'],
  [mark('J’aime'), mark('Regroupés, jamais un par un'), 'mail_likes', 'likes'],
  [mark('Photos de vos abonnements'), mark('Une alerte par personne et par jour, au plus'), 'mail_friends', 'friends'],
  [mark('Marketplace'), mark('Son ouverture, puis les messages et les offres'), 'mail_market', 'market'],
  [mark('Le 10-10'), mark('Chaque jour à 10 h 10 : cinq minutes pour montrer votre montre'), 'mail_daily', 'daily'],
  [mark('Le résumé du dimanche'), mark('Les plus belles photos de la semaine'), 'mail_weekly', null],
];
export function Alerts() {
  useRedraw(); const { me, attempt } = useApp(), { on, busy, flip, start, sheet } = useAlerts(), [pref, setPref] = useState<Prefs>(), [any, setAny] = useState(false);
  useEffect(() => { get<Prefs | null>(db.from('push_prefs').select(Object.keys(BASE).join()).maybeSingle()).then((p) => setPref(p ?? BASE), () => {}); }, []);
  useEffect(() => { get<unknown[]>(db.from('push_subs').select('id').limit(1)).then((r) => setAny(!!r.length), () => {}); }, [on]);
  const save = async (part: Partial<Prefs>) => { const was = pref!, next = { ...was, ...part }, row = { ...next, tz: zone() }; setPref(next); const { error } = await db.from('push_prefs').insert(row); if (error && !(await attempt(() => get(db.from('push_prefs').update(row).eq('member', me!.id))))) setPref(was); };
  const test = () => attempt(async () => { if (!(await get<boolean>(db.rpc('push_test')))) throw new Error(tr('Cet appareil n’est plus inscrit. Coupez puis réactivez les notifications.')); }, tr('Envoyée. Elle arrive dans quelques secondes.'));
  const box = (k: keyof Prefs | null, label: string, live: boolean, by: string) => (k ? <input id={`p-${k}`} type="checkbox" role="switch" aria-label={`${label}, ${by}`} checked={live && pref![k]} onChange={(e) => { const v = e.target.checked; if (!live) { save(k.startsWith('mail') ? { mail: true, [k]: true } : { [k]: true }); if (!k.startsWith('mail')) start(); return; } save(k === 'comments' ? { comments: v, replies: v } : { [k]: v }); }} /> : <i aria-hidden="true" />);
  const here = phone() ? tr('Sur ce téléphone') : tr('Sur cet appareil'), ready = way();
  return <>{sheet}<div className="kinds ways">
    <div className="switch still"><span><b>{tr('Dans l’application')}</b><small>{tr('Tout arrive dans Activité.')}</small></span><em>{tr('Toujours')}</em></div>
    {pref && <label className="switch"><span><b>{tr('Par mail')}</b><small>{tr('Regroupées, et seulement ce que vous n’avez pas encore vu.')}</small></span><input id="p-mail" type="checkbox" role="switch" checked={pref.mail} onChange={(e) => save({ mail: e.target.checked })} /></label>}
    {ready ? <label className="switch"><span><b>{here}</b><small>{on ? tr('Actives sur cet appareil.') : tr('Pour ne rater ni une réponse, ni un acheteur.')}</small></span><input id="s-push" type="checkbox" role="switch" checked={!!on} disabled={on === undefined || busy} onChange={(e) => (e.target.checked ? start() : flip(false))} /></label>
      : <p className="mut">{tr('Ce navigateur ne reçoit pas les notifications. Essayez Chrome, Edge, Firefox ou Safari à jour.')}</p>}</div>
    {on && <p className="row"><button type="button" className="btn line" onClick={test}><Icon n="bell" />{tr('Envoyer un essai')}</button></p>}
    {pref && <><div className="choice"><div className="cols"><h2>{tr('Me prévenir pour')}</h2><span>{tr('Mail')}</span><span>{tr('Téléphone')}</span></div>
      {KINDS.map(([l, d, m, p]) => <div key={l} className="kind"><p><b>{tr(l)}</b><small>{tr(d)}</small></p>{box(m, tr(l), pref.mail, tr('Mail'))}{box(p, tr(l), any || !!on, tr('Téléphone'))}</div>)}</div>
      <label className="switch"><span><b>{tr('Silence la nuit')}</b><small>{tr('Rien sur le téléphone de 22 h à 8 h, sauf les messages privés. Le matin, une seule alerte résume la nuit.')}</small></span><input id="p-quiet" type="checkbox" role="switch" checked={pref.quiet} onChange={(e) => save({ quiet: e.target.checked })} /></label></>}</>;
}
/** Une invitation, une seule fois : installer l'appli sur téléphone, puis activer les notifications. */
export function Nudge({ home }: { home?: boolean }) {
  useRedraw(); const { me } = useApp(), { on, busy, start, sheet } = useAlerts(), [open, setOpen] = useState(false), add = !!home && !installed(), key = add ? 'appli-vu' : home ? 'alerte-appli' : 'alerte-vu', [gone, setGone] = useState(() => { try { return !!localStorage.getItem(key); } catch { return true; } });
  const shut = () => { try { localStorage.setItem(key, '1'); } catch { /* navigation privée */ } setGone(true); };
  if (gone) return null;
  if (add ? !phone() || !(ask || ios() || boxed()) : !me || on !== false || !way() || ('Notification' in window && Notification.permission === 'denied')) return sheet || null;
  return <div className="app-in nudge"><img src="/marque/favicon-192.png" alt="" width={48} height={48} />{add ? <p><b>{tr('10-10 sur votre écran d’accueil')}</b><small>{tr('Une icône sur votre écran d’accueil, en plein écran.')}</small></p> : <p><b>{tr('Soyez là à 10 h 10')}</b><small>{tr('L’alerte du 10-10, les commentaires et les réponses, sur cet appareil.')}</small></p>}
    {add ? <button type="button" className="btn" onClick={() => (ask ? prompt() : setOpen(true))}>{ask ? tr('Installer') : tr('Comment faire')}</button> : <button type="button" className="btn" disabled={busy} onClick={start}>{tr('Activer')}</button>}<button type="button" className="shut-x" onClick={shut} aria-label={tr('Fermer')}><Icon n="x" /></button>{open && <Sheet close={() => setOpen(false)} />}{sheet}</div>;
}
/** Juste après un commentaire ou une photo : proposer d'être prévenu. Deux fois au plus, à deux semaines d'écart ; une photo et un mot se comptent à part. */
const LATER = 14 * 864e5, slot = (w: Hint['what']) => (w === 'mot' ? 'alerte-apres' : 'alerte-photo'), offers = (w: Hint['what']) => { try { return JSON.parse(localStorage.getItem(slot(w)) ?? '[]') as number[]; } catch { return [0, 0]; } };
export function Offer() {
  const [x, setX] = useState<Hint>();
  useEffect(() => { let t = 0; const f = (e: Event) => { const d = (e as CustomEvent<Hint>).detail, l = offers(d.what); clearTimeout(t); if (l.length < 2 && Date.now() - (l.at(-1) ?? 0) > LATER) t = window.setTimeout(() => setX(d), 1200); }; addEventListener('prevenir', f); return () => { clearTimeout(t); removeEventListener('prevenir', f); }; }, []);
  return x ? <Offered x={x} close={() => { if (x.img?.startsWith('blob:')) URL.revokeObjectURL(x.img); setX(undefined); }} /> : null;
}
function Offered({ x, close }: { x: Hint; close: () => void }) {
  const { me } = useApp(), { on, busy, start, sheet } = useAlerts(), [gone, setGone] = useState(false), ok = !!me && on === false && way() && !('Notification' in window && Notification.permission === 'denied');
  useEffect(() => { if (on === undefined) return; if (!ok) close(); else try { localStorage.setItem(slot(x.what), JSON.stringify([...offers(x.what), Date.now()])); } catch { /* navigation privée */ } }, [on === undefined]); // eslint-disable-line
  useEffect(() => { if (on) close(); }, [on]); // eslint-disable-line
  const yes = async () => { const away = detour(); if (away) setGone(true); await start(); if (!away) close(); };
  if (gone) return sheet || null; if (!ok) return null;
  if (x.what !== 'mot' && x.img) return <Bell x={x} busy={busy} yes={yes} close={close} />;
  return <section className="offer" aria-labelledby="offer-t"><Icon n="bell" /><div><h2 id="offer-t">{x.what === 'mot' ? tr('On vous prévient si quelqu’un répond ?') : tr('On vous prévient si quelqu’un commente ?')}</h2><p>{tr('Une alerte sur cet appareil, et le silence la nuit.')}</p></div>
    <div className="row"><button type="button" className="btn" disabled={busy} onClick={yes}>{tr('Me prévenir')}</button><button type="button" className="text" onClick={close}>{tr('Plus tard')}</button></div></section>;
}
/** Après une photo : la sienne, avec l'alerte telle qu'elle arrivera. */
function Bell({ x, busy, yes, close }: { x: Hint; busy: boolean; yes: () => void; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null), ten = x.what === 'dix'; useEffect(() => { ref.current?.showModal(); }, []);
  return createPortal(<dialog ref={ref} className="bell-n" onClose={close} aria-labelledby="bell-t" onClick={(e) => { if (e.target === ref.current) ref.current.close(); }}><div>
    <figure aria-hidden="true"><img src={x.img} alt="" /><figcaption><img src="/marque/appli-180.png" alt="" width={38} height={38} /><span><b>{ten ? tr('Il est 10 h 10') : tr('Nouveau commentaire')}<small>{tr('Aperçu')}</small></b>{ten ? tr('Vous avez jusqu’à 10 h 15 pour montrer votre montre.') : x.name ? tr('Sur votre photo : {0}', x.name) : tr('Sur votre photo')}</span></figcaption></figure>
    <h2 id="bell-t">{ten ? tr('On vous prévient demain à 10 h 10 ?') : tr('On vous prévient quand quelqu’un commente votre montre ?')}</h2><p>{tr('Une alerte sur cet appareil, et le silence la nuit.')}</p>
    <button type="button" className="btn go" disabled={busy} onClick={yes}>{tr('Me prévenir')}</button><button type="button" className="text" onClick={() => ref.current?.close()}>{tr('Plus tard')}</button></div></dialog>, document.body);
}
/** Le lien au bas des mails : couper sans se connecter. Un bouton, car certaines messageries ouvrent les liens toutes seules. */
export function Unsubscribe() {
  const { attempt } = useApp(), q = new URLSearchParams(location.search), [t] = useState(q.get('t') ?? ''), week = q.get('q') === 'semaine', ten = q.get('q') === 'dix', [done, setDone] = useState(false), [busy, setBusy] = useState(false);
  const stop = async () => { setBusy(true); await attempt(async () => { if (!/^[0-9a-f-]{36}$/.test(t) || !(await get<boolean>(db.rpc('mail_stop', { t, what: week ? 'semaine' : ten ? 'dix' : 'activite' })))) throw new Error(tr('Ce lien n’est plus valable. Réglez vos mails depuis votre compte.')); setDone(true); }); setBusy(false); };
  return <div className="empty page">{done ? <><h1>{tr('C’est fait')}</h1><p>{week ? tr('Vous ne recevrez plus le résumé du dimanche.') : ten ? tr('Vous ne recevrez plus le rappel du 10-10.') : tr('Vous ne recevrez plus de mails de notification.')}</p></> : <><h1>{week ? tr('Ne plus recevoir le résumé du dimanche ?') : ten ? tr('Ne plus recevoir le rappel du 10-10 ?') : tr('Ne plus recevoir les mails de notification ?')}</h1><p>{tr('Tout restera visible dans l’application.')}</p><button type="button" className="btn" disabled={busy} onClick={stop}>{tr('Me désinscrire')}</button></>}
    <p><A href="/compte/notifications">{tr('Choisir ce que je reçois')}</A></p></div>;
}
