import { useEffect, useState } from 'react';
import { useApp } from './lib/app';
import { db, get } from './lib/db';
import { mark, tr } from './lib/i18n';
import { Icon } from './ui';

/* L'appli sur l'écran d'accueil, et ses notifications. */
interface Ask extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }
let ask: Ask | null = null; const tell = () => dispatchEvent(new Event('appli'));
const ios = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const installed = () => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
const can = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
export function startApp() {
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); ask = e as Ask; tell(); });
  addEventListener('appinstalled', () => { ask = null; tell(); });
  if ('serviceWorker' in navigator && import.meta.env.PROD) navigator.serviceWorker.register('/sw.js').catch(() => {});
}
const useRedraw = () => { const [, set] = useState(0); useEffect(() => { const f = () => set((n) => n + 1); addEventListener('appli', f); return () => removeEventListener('appli', f); }, []); };
const prompt = async () => { const a = ask; if (!a) return; await a.prompt(); await a.userChoice; ask = null; tell(); };

const bytes = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const current = async () => (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription() ?? null;
/** Inscrit cet appareil. La permission se demande au moment du clic, jamais toute seule. */
async function enable() {
  if ((await Notification.requestPermission()) !== 'granted') throw new Error(tr('Les notifications sont bloquées. Autorisez-les pour 10-10 dans les réglages de votre appareil.'));
  const key = await get<string | null>(db.rpc('push_key')); if (!key) throw new Error(tr('Les notifications ne sont pas encore prêtes. Réessayez plus tard.'));
  const reg = await navigator.serviceWorker.ready, sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(key) }).catch(() => { throw new Error('brave' in navigator ? tr('Brave bloque les notifications. Dans ses réglages, Confidentialité et sécurité, activez « Utiliser les services Google pour les messages push », relancez Brave, puis réessayez.') : tr('Votre navigateur a refusé l’inscription. Réessayez, ou ouvrez 10-10 dans Chrome.')); })), j = sub.toJSON();
  await get(db.rpc('save_push', { e: j.endpoint, p: j.keys!.p256dh.replace(/=+$/, ''), a: j.keys!.auth.replace(/=+$/, '') }));
}
/** En se déconnectant, l'appareil cesse de recevoir les notifications du compte. */
export async function disable() { if (!can()) return; const s = await current().catch(() => null); if (!s) return; await db.from('push_subs').delete().eq('endpoint', s.endpoint); await s.unsubscribe().catch(() => {}); }
function usePush() {
  const { me, attempt } = useApp(), [on, setOn] = useState<boolean>(), [busy, setBusy] = useState(false);
  useEffect(() => { if (!can() || !me) return setOn(false); current().then(async (s) => setOn(!!s && Notification.permission === 'granted' && !!(await get<unknown[]>(db.from('push_subs').select('id').eq('endpoint', s.endpoint))).length)).catch(() => setOn(false)); }, [me?.id]); // eslint-disable-line
  const flip = async (yes: boolean) => { if (busy) return; setBusy(true); if (await attempt(yes ? enable : disable, yes ? tr('Notifications activées sur cet appareil.') : tr('Notifications coupées sur cet appareil.'))) setOn(yes); setBusy(false); };
  return { on, busy, flip };
}

export function Install() {
  useRedraw(); if (installed()) return <p className="ok"><Icon n="check" />{tr('10-10 est installée sur cet appareil.')}</p>;
  if (ask) return <div className="app-in"><img src="/marque/favicon-192.png" alt="" width={56} height={56} /><p><b>{tr('Installer 10-10')}</b><small>{tr('Une icône sur votre écran d’accueil, en plein écran.')}</small></p><button type="button" className="btn" onClick={prompt}>{tr('Installer')}</button></div>;
  return <div className="app-in"><img src="/marque/favicon-192.png" alt="" width={56} height={56} /><p><b>{tr('Installer 10-10')}</b><small>{ios() ? tr('Dans Safari, touchez Partager, puis « Sur l’écran d’accueil ».') : tr('Dans le menu du navigateur, choisissez « Installer » ou « Ajouter à l’écran d’accueil ».')}</small></p></div>;
}
type Pref = 'market' | 'comments' | 'replies' | 'follows' | 'likes';
const KINDS: [Pref, string, string][] = [['market', mark('Marketplace'), mark('L’ouverture, puis les messages et les offres sur vos montres')], ['comments', mark('Commentaires'), mark('Quand on commente vos photos')], ['replies', mark('Réponses'), mark('Dans vos discussions')], ['follows', mark('Abonnés'), mark('Quand quelqu’un vous suit')], ['likes', mark('J’aime et reposts'), mark('Sur vos photos')]];
export function Alerts() {
  const { me, attempt } = useApp(), { on, busy, flip } = usePush(), [pref, setPref] = useState<Record<Pref, boolean>>();
  useEffect(() => { get<Record<Pref, boolean> | null>(db.from('push_prefs').select('market,comments,replies,follows,likes').maybeSingle()).then((p) => setPref(p ?? { market: true, comments: true, replies: true, follows: true, likes: true }), () => {}); }, []);
  const set = async (k: Pref, v: boolean) => { const was = pref!, next = { ...was, [k]: v }; setPref(next); const { error } = await db.from('push_prefs').insert(next); if (error && !(await attempt(() => get(db.from('push_prefs').update(next).eq('member', me!.id))))) setPref(was); };
  const test = () => attempt(async () => { if (!(await get<boolean>(db.rpc('push_test')))) throw new Error(tr('Cet appareil n’est plus inscrit. Coupez puis réactivez les notifications.')); }, tr('Envoyée. Elle arrive dans quelques secondes.'));
  return <>{can() ? <label className="switch"><span><b>{tr('Notifications sur cet appareil')}</b><small>{on ? tr('Actives sur cet appareil.') : tr('Pour ne rater ni une réponse, ni un acheteur.')}</small></span><input id="s-push" type="checkbox" role="switch" checked={!!on} disabled={on === undefined || busy} onChange={(e) => flip(e.target.checked)} /></label>
    : <p className="mut">{ios() ? tr('Sur iPhone, installez d’abord 10-10 sur l’écran d’accueil, puis ouvrez-la : les notifications s’activent ici.') : tr('Ce navigateur ne reçoit pas les notifications. Essayez Chrome, Edge, Firefox ou Safari à jour.')}</p>}
    {on && <p className="row"><button type="button" className="btn line" onClick={test}><Icon n="bell" />{tr('Envoyer un essai')}</button></p>}
    {pref && <><h3 className="about">{tr('Me prévenir pour')}</h3><div className="kinds">{KINDS.map(([k, l, d]) => <label key={k} className="switch"><span><b>{tr(l)}</b><small>{tr(d)}</small></span><input id={`p-${k}`} type="checkbox" role="switch" checked={pref[k]} onChange={(e) => set(k, e.target.checked)} /></label>)}</div></>}</>;
}
/** Une invitation, une seule fois : installer l'appli sur téléphone (fil), activer les notifications (activité). */
export function Nudge({ home }: { home?: boolean }) {
  useRedraw(); const { me } = useApp(), { on, busy, flip } = usePush(), key = home ? 'appli-vu' : 'alerte-vu', [gone, setGone] = useState(() => { try { return !!localStorage.getItem(key); } catch { return true; } });
  const shut = () => { try { localStorage.setItem(key, '1'); } catch { /* navigation privée */ } setGone(true); }, phone = matchMedia('(pointer: coarse)').matches;
  if (gone || (home ? !phone || installed() || !(ask || ios()) : !me || on !== false || !can() || Notification.permission === 'denied')) return null;
  return <div className="app-in nudge"><img src="/marque/favicon-192.png" alt="" width={48} height={48} />{home ? <p><b>{tr('10-10 sur votre écran d’accueil')}</b><small>{ask ? tr('Une icône sur votre écran d’accueil, en plein écran.') : tr('Dans Safari, touchez Partager, puis « Sur l’écran d’accueil ».')}</small></p> : <p><b>{tr('Soyez prévenu tout de suite')}</b><small>{tr('Commentaires, réponses et nouveaux abonnés, sur cet appareil.')}</small></p>}
    {home ? ask && <button type="button" className="btn" onClick={prompt}>{tr('Installer')}</button> : <button type="button" className="btn" disabled={busy} onClick={() => flip(true)}>{tr('Activer')}</button>}<button type="button" className="shut-x" onClick={shut} aria-label={tr('Fermer')}><Icon n="x" /></button></div>;
}
