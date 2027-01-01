import { useEffect, useRef, useState } from 'react';
import { A } from './lib/app';
import { tr } from './lib/i18n';
import { bits } from './lib/wary';
import { Icon, Report } from './ui';

interface Exit { url: string; chat?: string }
/** Un texte de membre : ses liens vers ailleurs demandent confirmation, ceux de 10-10 s'ouvrent ici. */
export const Words = ({ t, chat }: { t: string; chat?: string }) => <>{bits(t).map((b, i) => (!b.url ? b.t : b.own ? <A key={i} className="lk" href={new URL(b.url).pathname + new URL(b.url).search}>{b.t}</A> : <button key={i} type="button" className="lk" onClick={(e) => { e.stopPropagation(); dispatchEvent(new CustomEvent<Exit>('sortie', { detail: { url: b.url!, chat } })); }}>{b.t}</button>))}</>;
export function Leaving() {
  const [x, setX] = useState<Exit>(), dlg = useRef<HTMLDialogElement>(null), close = () => dlg.current?.close();
  useEffect(() => { const f = (e: Event) => setX((e as CustomEvent<Exit>).detail); addEventListener('sortie', f); return () => removeEventListener('sortie', f); }, []);
  useEffect(() => { if (x && !dlg.current?.open) dlg.current?.showModal(); }, [x]);
  if (!x) return null; const u = new URL(x.url), rest = u.href.slice(u.href.indexOf(u.host) + u.host.length).replace(/^\/$/, '');
  return <dialog ref={dlg} className="sheet-l" aria-labelledby="exit-t" onClose={() => setX(undefined)} onClick={(e) => { if (e.target === dlg.current) close(); }}><div><Icon n="alert" /><h2 id="exit-t">{tr('Vous quittez 10-10')}</h2><p>{tr('Nous ne connaissons pas ce site. N’y entrez jamais votre mot de passe ni votre carte.')}</p><p className="url-l"><b>{u.host}</b>{rest.length > 80 ? `${rest.slice(0, 80)}…` : rest}</p>
    <button type="button" className="btn go" autoFocus onClick={close}>{tr('Rester sur 10-10')}</button><a className="btn line" href={x.url} target="_blank" rel="noopener noreferrer nofollow ugc" onClick={close}>{tr('Ouvrir quand même')}</a>{x.chat && <p className="tell-l"><Report kind="dm" id={x.chat} path="/moderation" label={tr('Signaler ce message')} /></p>}</div></dialog>;
}
