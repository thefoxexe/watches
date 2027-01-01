import { Founders } from './pages/Founders';
import { Component, StrictMode, Suspense, lazy, useEffect, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/archivo/wdth.css';
import './styles.css';
import { A, AppProvider, go, useApp, useHead, usePath } from './lib/app';
import { configured } from './lib/db';
import { settle, startNav } from './lib/nav';
import { Guide } from './pages/Guide';
import { Ink } from './motion';
import { Again, Avatar, Broken, Icon, Missing, Wait } from './ui';
import { Account, Charter } from './pages/Account';
import { Settings } from './pages/Settings';
import { Brands } from './pages/Brands';
import { Home, Search } from './pages/Feed';
import { Activity, Member, Moderation } from './pages/Member';
import { MomentPage } from './pages/Moment';
import { ModelPage } from './pages/Model';
import { PhotoPage } from './pages/Photo';
import { Privacy } from './pages/Privacy';
import { Publish } from './pages/Publish';
import { Salon, Salons, ThreadPage } from './pages/Salons';
import { WatchPage } from './pages/Watch';
import { Credits } from './shots';
import { mark, startLang, tr } from './lib/i18n';
import { Unsubscribe, startApp, Offer } from './install';
import { Analytics, type BeforeSendEvent } from '@vercel/analytics/react';
import { startSource } from './lib/source';
import { Pick } from './google';
import { Stick } from './join';
import { Leaving } from './links';
import { connect, useMail } from './lib/dm';
import { keepFriend, useFriend } from './lib/game';

import { soon } from './lib/ten';
import { TenPage } from './pages/Ten';
const GamePage = lazy(() => import('./pages/Game')), Journal = lazy(() => import('./pages/Journal')), Stats = lazy(() => import('./pages/Stats').then((m) => ({ default: m.Stats }))), Shop = lazy(() => import('./pages/Shop').then((m) => ({ default: m.Shop }))), Mail = lazy(() => import('./pages/Messages').then((m) => ({ default: m.Messages }))), Desk = lazy(() => import('./pages/Desk').then((m) => ({ default: m.Desk })));
// Le site a été mis à jour pendant que l'appli était ouverte : ses anciens morceaux n'existent plus, on la recharge une fois.
addEventListener('vite:preloadError', () => { try { const k = 'recharge', t = Date.now(); if (t - +(sessionStorage.getItem(k) ?? 0) < 60000) return; sessionStorage.setItem(k, String(t)); location.reload(); } catch { /* sans stockage, on n'insiste pas */ } });
const UUID = /^[0-9a-f-]{36}$/;
const TITLES: Record<string, string> = { explorer: mark('Explorer les photos de montres'), publier: mark('Publier'), now: mark('What are you wearing?'), activite: mark('Activité'), compte: mark('Compte'), charte: mark('Charte'), confidentialite: mark('Confidentialité'), fondateurs: mark('Les 100 fondateurs'), desabonner: mark('Me désinscrire'), moderation: mark('À valider') }; // les autres pages se nomment elles-mêmes
function Page() {
  const [, a = '', b = '', c = ''] = usePath().split('/'), { me, ready } = useApp();
  useHead(a ? TITLES[a] && `${tr(TITLES[a])} | 10-10` : tr('10-10, le réseau social des passionnés de montres'), a ? undefined : tr('Publiez vos montres, ajoutez votre collection, retrouvez les membres qui ont la même et discutez marque par marque. Gratuit, de Citizen à Patek Philippe.'));
  const member = (el: ReactNode) => (me ? el : <Account mode="connexion" />);
  if (a === 'journal' && !c) return <Suspense fallback={<Wait />}><Journal key={b} slug={b} /></Suspense>;
  if (!configured) return <div className="empty page"><h1>{tr('Base de données non reliée')}</h1><p>{tr('Renseignez VITE_SUPABASE_URL et VITE_SUPABASE_KEY, puis reconstruisez le site.')}</p></div>;
  if (!ready) return <Wait />; // sinon un membre qui clique trop vite serait pris pour un visiteur
  switch (a) {
    case '': return <Home />;
    case 'photo': return UUID.test(b) ? <PhotoPage key={b} id={b} /> : <Missing what={tr('Cette photo')} />;
    case 'sujet': return UUID.test(b) ? <ThreadPage key={b} id={b} /> : <Missing what={tr('Ce sujet')} />;
    case 'm': return <Member key={b} handle={b} />;
    case 'montre': return UUID.test(b) ? <WatchPage key={b} id={b} /> : <Missing what={tr('Cette montre')} />;
    case 'modele': return b && /^[a-z0-9-]+$/.test(c) ? <ModelPage key={b + c} brand={b} id={c} /> : <Missing what={tr('Cette référence')} />;
    case 'salons': return b ? <Salon key={b} slug={b} /> : <Salons />;
    case 'marketplace': return <Suspense fallback={<Wait />}><Shop b={b} c={c} /></Suspense>;
    case 'explorer': return <Search />;
    case 'charte': return <Charter />;
    case 'confidentialite': return <Privacy />;
    case 'desabonner': return <Unsubscribe />;
    case 'fondateurs': return <Founders />;
    case 'le-10-10': return <TenPage />;
    case 'concours': return <Suspense fallback={<Wait />}><GamePage /></Suspense>;
    case 'credits': return <Credits />;
    case 'plan-du-site': case 'calibres': case 'tailles': case 'pays': case 'glossaire': case 'collection-de-montres': case 'reseau-social-montres': case 'wrist-check': case 'acheter-vendre-montre': case 'comment-ca-marche': return c ? <Missing /> : <Guide key={a + b} />;
    case 'publier': return member(<Publish />);
    case 'now': return soon() ? <TenPage /> : member(<MomentPage />);
    case 'activite': return member(<Activity />);
    case 'messages': return member(<Suspense fallback={<Wait />}><Mail id={b} /></Suspense>);
    case 'moderation': return member(me?.team ? <Moderation /> : <Missing />);
    case 'comptes': return member(me?.team ? <Suspense fallback={<Wait />}><Desk /></Suspense> : <Missing />);
    case 'statistiques': return member(me?.team ? <Suspense fallback={<Wait />}><Stats /></Suspense> : <Missing />);
    case 'compte': return b === 'pseudo' ? <Pick /> : b === 'reglages' ? member(<Settings part={c} />) : b === 'notifications' ? member(<Settings part="notifications" />) : b === 'marques' ? member(<Brands />) : b === 'mot-de-passe' ? member(<Account mode="mot-de-passe" />) : b === 'inscription' || b === 'oubli' ? <Account mode={b} /> : b ? <Missing /> : <Account mode="connexion" />;
    default: return <Missing />;
  }
}
const held = () => { try { return Object.keys(localStorage).some((k) => /^sb-.*-auth-token$/.test(k)); } catch { return false; } };
/** Deux fois par jour, il est 10 h 10. */
const tenTen = () => { const d = new Date(); return d.getHours() % 12 === 10 && d.getMinutes() === 10; };
function Shell() {
  useFriend();
  const [ten, setTen] = useState(tenTen); useEffect(() => { const t = setInterval(() => setTen(tenTen()), 5000); return () => clearInterval(t); }, []);
  const path = usePath(), { me, ready, gate, unseen } = useApp(), mail = useMail(), brand = path.startsWith('/salons/'), cur = (p: string) => (p === '/' ? path === '/' : brand ? p === '/explorer' : path.startsWith(p)) ? ('page' as const) : undefined;
  const own = me?.id ?? null; useEffect(() => { if (ready) connect(own); }, [ready, own]);
  const publish = () => (!ready || gate(tr('Créez un compte pour publier vos photos'))) && go('/publier');
  // Pas de compte : « Rejoindre » à la place de « Publier ». Une session gardée sur l'appareil évite que le bouton change pendant le chargement.
  const guest = !me && (ready || !held()), post = guest ? () => go('/compte/inscription') : publish, face = <><Icon n={guest ? 'watch' : 'plus'} /><span>{guest ? tr('Rejoindre') : tr('Publier')}</span></>;
  const mine = me ? `/m/${me.handle}` : '/compte';
  const NAV = [['/', tr('Accueil'), 'home'], ['/explorer', tr('Explorer'), 'find'], ['/salons', tr('Forum'), 'chat'], ['/marketplace', tr('Marketplace'), 'bag']] as const;
  const tabOf = ([h, l, i]: (typeof NAV)[number]) => <A key={h} href={h} aria-current={cur(h)}><Icon n={i} /><span>{l}</span></A>;
  return <>
    <a className="skip" href="#main">{tr('Aller au contenu')}</a>
    <header className="rail">
      <A className="brand" href="/" data-ten={ten} title={ten ? tr('Il est 10 h 10.') : undefined} aria-label={tr('10-10, accueil')}><img src="/marque/aiguilles.webp" width={62} height={25} alt="" /></A>
      <nav aria-label={tr('Navigation principale')}>{NAV.map(tabOf)}<Ink /></nav>
      <button type="button" className="btn post" onClick={post}>{face}</button>
      <div className="end"><A className="mob" href="/marketplace" aria-current={cur('/marketplace')} aria-label={tr('Marketplace')}><Icon n="bag" /></A>{me ? <><A href="/messages" aria-current={cur('/messages')} aria-label={mail ? tr('Messages, {0} non lus', mail) : tr('Messages')}><Icon n="send" /><span>{tr('Messages')}</span>{mail > 0 && <i className="badge">{mail > 9 ? '9+' : mail}</i>}</A><A href="/activite" aria-current={cur('/activite')} aria-label={unseen ? tr('Activité, {0} nouvelles', unseen) : tr('Activité')}><Icon n="bell" /><span>{tr('Activité')}</span>{unseen > 0 && <i className="badge">{unseen > 9 ? '9+' : unseen}</i>}</A><A className="own" href={mine} aria-label={tr('Mon profil')} aria-current={cur(mine)}><Avatar who={me} size={28} /><span>{tr('Profil')}</span></A></> : ready && <A className="in" href="/compte"><Icon n="user" /><span>{tr('Connexion')}</span></A>}</div>
    </header>
    <main id="main" tabIndex={-1}><Guard at={path}><Page /></Guard></main><Offer /><Stick /><Leaving />
    <nav className="bar" aria-label={tr('Navigation mobile')}>{NAV.slice(0, 2).map(tabOf)}<button type="button" onClick={post}>{face}</button>{NAV.slice(2, 3).map(tabOf)}<A href={mine} aria-current={cur(mine)}>{me ? <Avatar who={me} size={28} /> : <Icon n="user" />}<span>{me || !guest ? tr('Profil') : tr('Connexion')}</span></A><Ink /></nav>
  </>;
}
/** Une page qui plante ne casse qu'elle : le menu reste, et changer de page suffit à repartir. */
class Guard extends Component<{ children: ReactNode; at?: string }, { bad: boolean }> {
  state = { bad: false };
  componentDidUpdate(was: { at?: string }) { if (this.state.bad && was.at !== this.props.at) this.setState({ bad: false }); }
  static getDerivedStateFromError() { return { bad: true }; }
  render() { return this.state.bad ? <Broken title={tr('La page s’est arrêtée')} text={tr('Rechargez-la, vos publications ne sont pas perdues.')}><Again /></Broken> : this.props.children; }
}
/** Changer de langue redessine tout. */
const Root = () => <Shell key={useApp().lang} />;
startNav(); startApp(); startSource(!held()); keepFriend();
/** Mesure d'audience de Vercel : jamais les pages privées, et une adresse sans ses paramètres (sauf ceux des publicités). */
const count = (e: BeforeSendEvent) => { const u = new URL(e.url); if (/^(\/(en|de|it))?\/(compte|comptes|activite|messages|statistiques|moderation|publier|desabonner|now|marketplace\/.)/.test(u.pathname)) return null; for (const k of [...u.searchParams.keys()]) if (!/^(pub|utm_\w+)$/.test(k)) u.searchParams.delete(k); return { ...e, url: u.href }; };
startLang().then(settle).then(() => createRoot(document.getElementById('root')!).render(<StrictMode><Guard><AppProvider><Root /></AppProvider></Guard><Analytics beforeSend={count} /></StrictMode>));
