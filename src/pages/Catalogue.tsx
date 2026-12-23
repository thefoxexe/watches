import { useEffect, useMemo, useState } from 'react';
import { OwnedDialog, search } from '../components/OwnedDialog';
import { WatchCard, last, trend } from '../components/WatchCard';
import { ALL_BRANDS } from '../data/brands';
import { photoOf } from '../data/photos';
import { CATEGORIES, WATCHES, isReal, type Watch } from '../data/watches';
import { askLogin, go, takeBrand } from '../lib/nav';
import { useStore } from '../lib/store';

const SORTS = {
  photo: 'Photos d’abord', marque: 'Par maison', cher: 'Valeur décroissante', abordable: 'Valeur croissante', hausse: 'Plus forte hausse récente', baisse: 'Plus forte baisse récente', recent: 'Plus récentes',
};
const start = { q: '', brand: '', cat: '', real: false, sort: 'photo' as keyof typeof SORTS, n: 24 };
const rank = (w: Watch) => { const p = photoOf(w); return p ? (p.exact ? 2 : 1) : 0; };
let kept = start; // conserve les filtres au retour d'une fiche

export function Catalogue() {
  const [f, setF] = useState(() => { const b = takeBrand(); return b ? { ...start, brand: b } : kept; });
  useEffect(() => { kept = f; }, [f]);
  const list = useMemo(() => {
    const l = search(WATCHES, f.q).filter((w) => (!f.brand || w.brand === f.brand) && (!f.cat || w.cat === f.cat) && (!f.real || isReal(w)));
    const by: Record<string, (a: typeof l[0], b: typeof l[0]) => number> = {
      photo: (a, b) => rank(b) - rank(a),
      cher: (a, b) => (last(b) ?? -1) - (last(a) ?? -1), abordable: (a, b) => (last(a) ?? 1e12) - (last(b) ?? 1e12),
      hausse: (a, b) => (trend(b) ?? -9) - (trend(a) ?? -9), baisse: (a, b) => (trend(a) ?? 9) - (trend(b) ?? 9), recent: (a, b) => (b.from ?? 0) - (a.from ?? 0),
    };
    return by[f.sort] ? [...l].sort(by[f.sort]) : l;
  }, [f.q, f.brand, f.cat, f.real, f.sort]);
  const s = useStore(), [adding, setAdding] = useState(false);
  const addOwn = () => (s.session ? setAdding(true) : askLogin('montres'));
  const set = (p: Partial<typeof f>) => setF({ ...f, n: 24, ...p });
  return (
    <section className="band page">
      <div className="sum"><h1>Les montres</h1><button type="button" className="btn" onClick={addOwn}>Ajouter une montre absente</button></div>
      <div className="filters">
        <div className="grow"><label htmlFor="f-q">Rechercher</label><input id="f-q" type="search" value={f.q} onChange={(e) => set({ q: e.target.value })} placeholder="Marque, modèle ou référence" /></div>
        <div><label htmlFor="f-b">Maison</label><select id="f-b" value={f.brand} onChange={(e) => set({ brand: e.target.value })}><option value="">Toutes</option>{ALL_BRANDS.map((b) => <option key={b}>{b}</option>)}</select></div>
        <div><label htmlFor="f-c">Genre</label><select id="f-c" value={f.cat} onChange={(e) => set({ cat: e.target.value })}><option value="">Tous</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></div>
        <div><label htmlFor="f-s">Trier</label><select id="f-s" value={f.sort} onChange={(e) => set({ sort: e.target.value as keyof typeof SORTS })}>{Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
      </div>
      <label className="check" htmlFor="f-r"><input id="f-r" type="checkbox" checked={f.real} onChange={(e) => set({ real: e.target.checked })} />Prix relevés seulement</label>
      <p className="hint" aria-live="polite">{list.length} montre{list.length > 1 ? 's' : ''}.</p>
      {list.length ? <div className="grid">{list.slice(0, f.n).map((w) => <WatchCard key={w.id} w={w} back="montres" />)}</div>
        : <div className="empty"><h2>{f.brand && !f.q ? `Pas encore de ${f.brand} au catalogue` : 'Aucune montre ne correspond'}</h2><p>Ajoutez-la vous-même, avec sa photo et votre estimation.</p><button type="button" className="btn" onClick={addOwn}>Ajouter cette montre</button><button type="button" className="btn ghost" onClick={() => setF(start)}>Effacer les filtres</button></div>}
      {list.length > f.n && <button type="button" className="btn ghost more" onClick={() => setF({ ...f, n: f.n + 24 })}>Afficher plus de montres</button>}
      {adding && <OwnedDialog custom={{ brand: f.brand, model: f.q }} onClose={() => setAdding(false)} onSaved={() => go('coffre')} />}
    </section>
  );
}
