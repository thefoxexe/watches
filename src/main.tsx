import { StrictMode, useEffect, useLayoutEffect } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/instrument-sans';
import './styles.css';
import { StoreProvider, useStore } from './lib/store';
import { CURRENCIES, refreshRates, setCurrency, useCurrency } from './lib/currency';
import { askLogin, go, useRoute } from './lib/nav';
import { usePhotoFailures } from './data/photos';
import { Home } from './pages/Home';
import { Catalogue } from './pages/Catalogue';
import { Detail } from './pages/Detail';
import { Login } from './pages/Login';
import { Vault } from './pages/Vault';
import { Credits } from './pages/Credits';
import { Method } from './pages/Method';

function App() {
  const route = useRoute(), s = useStore(), cur = useCurrency(); // changer de devise redessine toute la page
  usePhotoFailures();
  const locked = route === 'coffre' && s.ready && !s.session;
  useEffect(() => { if (locked) askLogin('coffre'); }, [locked]);
  useEffect(() => { if (s.recovering) go('connexion'); }, [s.recovering]);
  useLayoutEffect(() => { scrollTo(0, 0); }, [route]);
  const page = route === 'montres' ? <Catalogue /> : route.startsWith('montre-') ? <Detail key={route} id={route.slice(7)} />
    : route === 'connexion' || locked ? <Login /> : route === 'coffre' ? <Vault /> : route === 'methode' ? <Method /> : route === 'credits' ? <Credits /> : <Home />;
  const home = !['montres', 'connexion', 'coffre', 'methode', 'credits'].includes(route) && !route.startsWith('montre-');
  return (
    <>
      <header className={`nav band${home ? ' over' : ''}`}>
        <a className="logo" href="#accueil">La Cote</a>
        <nav aria-label="Principale"><a href="#montres" aria-current={route === 'montres' ? 'page' : undefined}>Montres</a><a href="#methode" aria-current={route === 'methode' ? 'page' : undefined}>Méthode</a><a href="#coffre" aria-current={route === 'coffre' ? 'page' : undefined}>Mon coffre</a></nav>
        <select id="currency" aria-label="Devise" value={cur} onChange={(e) => setCurrency(e.target.value)}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select>
      </header>
      <main>{page}</main>
      <footer className="band"><p className="logo">La Cote</p><nav aria-label="Pied de page"><a href="#montres">Montres</a><a href="#coffre">Mon coffre</a><a href="#methode">Méthode</a><a href="#credits">Crédits</a></nav><p>Valeurs indicatives. Sans affiliation avec les maisons citées.</p></footer>
    </>
  );
}
void refreshRates();
createRoot(document.getElementById('root')!).render(<StrictMode><StoreProvider><App /></StoreProvider></StrictMode>);
