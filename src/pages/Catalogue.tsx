import { useEffect, useMemo, useState } from 'react';
import { search } from '../components/OwnedDialog';
import { WatchCard, last, trend } from '../components/WatchCard';
import { BRANDS, CATEGORIES, WATCHES } from '../data/watches';
import { takeBrand } from '../lib/nav';

const SORTS = {
  marque: 'Par maison', cher: 'Valeur décroissante', abordable: 'Valeur croissante', hausse: 'Plus forte hausse récente', baisse: 'Plus forte baisse récente', recent: 'Plus récentes',
};
const start = { q: '', brand: '', cat: '', sort: 'marque' as keyof typeof SORTS, n: 24 };
let kept = start; // conserve les filtres au retour d'une fiche

export function Catalogue() {
  const [f, setF] = useState(() => { const b = takeBrand(); return b ? { ...start, brand: b } : kept; });
  useEffect(() => { kept = f; }, [f]);
  const list = useMemo(() => {
    const l = search(WATCHES, f.q).filter((w) => (!f.brand || w.brand === f.brand) && (!f.cat || w.cat === f.cat));
    const by: Record<string, (a: typeof l[0], b: typeof l[0]) => number> = {
      cher: (a, b) => last(b) - last(a), abordable: (a, b) => last(a) - last(b),
      hausse: (a, b) => (trend(b) ?? -9) - (trend(a) ?? -9), baisse: (a, b) => (trend(a) ?? 9) - (trend(b) ?? 9), recent: (a, b) => b.from - a.from,
    };
    return by[f.sort] ? [...l].sort(by[f.sort]) : l;
  }, [f.q, f.brand, f.cat, f.sort]);
  const set = (p: Partial<typeof f>) => setF({ ...f, n: 24, ...p });
  return (
    <section className="band">
      <h1>Les montres</h1>
      <div className="filters">
        <div className="grow"><label htmlFor="f-q">Rechercher</label><input id="f-q" type="search" value={f.q} onChange={(e) => set({ q: e.target.value })} placeholder="Marque, modèle ou référence" /></div>
        <div><label htmlFor="f-b">Maison</label><select id="f-b" value={f.brand} onChange={(e) => set({ brand: e.target.value })}><option value="">Toutes</option>{BRANDS.map((b) => <option key={b}>{b}</option>)}</select></div>
        <div><label htmlFor="f-c">Genre</label><select id="f-c" value={f.cat} onChange={(e) => set({ cat: e.target.value })}><option value="">Tous</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></div>
        <div><label htmlFor="f-s">Trier</label><select id="f-s" value={f.sort} onChange={(e) => set({ sort: e.target.value as keyof typeof SORTS })}>{Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
      </div>
      <p className="hint" aria-live="polite">{list.length} montre{list.length > 1 ? 's' : ''}. Valeurs indicatives à mi-2026 ; variation depuis le relevé précédent.</p>
      {list.length ? <div className="grid">{list.slice(0, f.n).map((w) => <WatchCard key={w.id} w={w} back="montres" />)}</div>
        : <div className="empty"><h2>Aucune montre ne correspond</h2><p>Vous pouvez l’ajouter vous-même depuis votre coffre.</p><button type="button" className="btn ghost" onClick={() => setF(start)}>Effacer les filtres</button></div>}
      {list.length > f.n && <button type="button" className="btn ghost more" onClick={() => setF({ ...f, n: f.n + 24 })}>Afficher plus de montres</button>}
    </section>
  );
}
