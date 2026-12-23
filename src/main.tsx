import { Component, StrictMode, useEffect, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/jost';
import './styles.css';
import { A, AppProvider, go, useApp, usePath } from './lib/app';
import { configured } from './lib/db';
import { Avatar, Icon, Logo, Missing, Wait } from './ui';
import { Account, Charter, Settings } from './pages/Account';
import { ContestPage, Contests, Market } from './pages/Contests';
import { Home, Search } from './pages/Feed';
import { Activity, Member, Moderation } from './pages/Member';
import { PhotoPage } from './pages/Photo';
import { Publish } from './pages/Publish';
import { Salon, Salons, ThreadPage } from './pages/Salons';

const UUID = /^[0-9a-f-]{36}$/;
const TITLES: Record<string, string> = { salons: 'Salons', concours: 'Concours', marketplace: 'Marketplace', explorer: 'Explorer', publier: 'Publier', activite: 'Activité', compte: 'Compte', charte: 'Charte', moderation: 'Modération', photo: 'Photo', sujet: 'Discussion', m: 'Membre' };
function Page() {
  const [, a = '', b = ''] = usePath().split('/'), { me, ready } = useApp();
  useEffect(() => { document.title = a ? `${TITLES[a] ?? 'Page introuvable'}, 10-10` : '10-10, le réseau des passionnés d’horlogerie'; }, [a]);
  const member = (el: ReactNode) => (me ? el : <Account mode="connexion" />);
  if (!configured) return <div className="empty page"><h1>Base de données non reliée</h1><p>Renseignez VITE_SUPABASE_URL et VITE_SUPABASE_KEY, puis reconstruisez le site.</p></div>;
  if (!ready) return <Wait />; // sinon un membre qui clique trop vite serait pris pour un visiteur
  switch (a) {
    case '': return <Home />;
    case 'photo': return UUID.test(b) ? <PhotoPage key={b} id={b} /> : <Missing what="Cette photo" />;
    case 'sujet': return UUID.test(b) ? <ThreadPage key={b} id={b} /> : <Missing what="Ce sujet" />;
    case 'm': return <Member key={b} handle={b} />;
    case 'salons': return b ? <Salon key={b} slug={b} /> : <Salons />;
    case 'concours': return b ? <ContestPage key={b} id={b} /> : <Contests />;
    case 'marketplace': return <Market />;
    case 'explorer': return <Search />;
    case 'charte': return <Charter />;
    case 'publier': return member(<Publish />);
    case 'activite': return member(<Activity />);
    case 'moderation': return member(me?.role === 'equipe' ? <Moderation /> : <Missing />);
    case 'compte': return b === 'reglages' ? member(<Settings />) : b === 'mot-de-passe' ? member(<Account mode="mot-de-passe" />) : b === 'inscription' || b === 'oubli' ? <Account mode={b} /> : b ? <Missing /> : <Account mode="connexion" />;
    default: return <Missing />;
  }
}
function Shell() {
  const path = usePath(), { me, ready, gate, unseen } = useApp(), cur = (p: string) => (p === '/' ? path === '/' : path.startsWith(p)) ? ('page' as const) : undefined;
  const publish = () => gate('Créez un compte pour publier vos photos') && go('/publier');
  const mine = me ? `/m/${me.handle}` : '/compte';
  const NAV: [string, string, Parameters<typeof Icon>[0]['n']][] = [['/', 'Fil', 'home'], ['/explorer', 'Explorer', 'find'], ['/salons', 'Salons', 'chat'], ['/concours', 'Concours', 'trophy'], ['/marketplace', 'Marketplace', 'box']];
  const bell = me && <A href="/activite" aria-current={cur('/activite')} aria-label={unseen ? `Activité, ${unseen} nouvelles` : 'Activité'}><span className="ic"><Icon n="bell" />{unseen > 0 && <i>{unseen > 9 ? '9+' : unseen}</i>}</span><span>Activité</span></A>;
  return <>
    <a className="skip" href="#main">Aller au contenu</a>
    <header className="rail">
      <A className="brand" href="/" aria-label="10-10, accueil"><Logo /></A>
      <nav aria-label="Navigation principale">{NAV.map(([h, l, n]) => <A key={h} href={h} aria-current={cur(h)}><Icon n={n} /><span>{l}{n === 'box' && <small>bientôt</small>}</span></A>)}{bell}{me && <A href={mine} aria-current={cur(mine)}><Avatar who={me} size={26} /><span>Profil</span></A>}</nav>
      <div className="end"><button type="button" className="btn" onClick={publish}><Icon n="plus" /><span>Publier</span></button>{ready && !me && <A className="in" href="/compte">Se connecter</A>}</div>
    </header>
    <main id="main" tabIndex={-1}><Page /></main>
    <nav className="bar" aria-label="Navigation mobile"><A href="/" aria-label="Fil" aria-current={cur('/')}><Icon n="home" /></A><A href="/explorer" aria-label="Explorer" aria-current={cur('/explorer')}><Icon n="find" /></A><button type="button" onClick={publish} aria-label="Publier"><Icon n="plus" /></button><A href="/salons" aria-label="Salons" aria-current={cur('/salons')}><Icon n="chat" /></A><A href={mine} aria-label="Profil" aria-current={cur(mine)}>{me ? <Avatar who={me} size={28} /> : <Icon n="user" />}</A></nav>
  </>;
}
class Guard extends Component<{ children: ReactNode }, { bad: boolean }> {
  state = { bad: false };
  static getDerivedStateFromError() { return { bad: true }; }
  render() { return this.state.bad ? <div className="empty page"><h1>La page s’est arrêtée</h1><p>Rechargez-la, vos publications ne sont pas perdues.</p><button className="btn" onClick={() => location.reload()}>Recharger</button></div> : this.props.children; }
}
createRoot(document.getElementById('root')!).render(<StrictMode><Guard><AppProvider><Shell /></AppProvider></Guard></StrictMode>);
