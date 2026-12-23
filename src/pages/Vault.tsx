import { useMemo, useState } from 'react';
import { LineChart } from '../components/LineChart';
import { OwnedDialog } from '../components/OwnedDialog';
import { WatchImage } from '../components/Photo';
import { WatchArt } from '../components/WatchArt';
import { WatchCard } from '../components/WatchCard';
import { example } from '../data/example';
import { findWatch } from '../data/watches';
import { currency, rate } from '../lib/currency';
import { newId, supabase, useStore } from '../lib/store';
import { currentValue, dateLabel, money, paidLabel, pct, portfolioSeries, signed, type Owned } from '../lib/value';

const NEUTRAL = 'r,p,#dcdcd9,b,0,l:#33363b';
const PERIODS = [['Tout', 0], ['5 ans', 5], ['1 an', 1]] as const;

export function Vault() {
  const s = useStore();
  const [dlg, setDlg] = useState<Owned | 'new' | null>(null);
  const [ask, setAsk] = useState<string | null>(null);
  const [per, setPer] = useState(0);
  const [copied, setCopied] = useState('');
  const { owned } = s.data;
  const rows = useMemo(() => owned.map((o) => ({ o, w: findWatch(o.watchId), v: currentValue(o) })).sort((a, b) => b.v - a.v), [owned]);
  const all = useMemo(() => portfolioSeries(owned), [owned]);
  const total = rows.reduce((n, r) => n + r.v, 0), paid = owned.reduce((n, o) => n + o.purchasePrice, 0), diff = total - paid;
  const shown = useMemo(() => {
    if (!per || !all.length) return all;
    const cut = all.filter((p) => p.t >= all[all.length - 1].t - per);
    return cut.length > 1 ? cut : all;
  }, [all, per]);
  const brands = useMemo(() => { const m = new Map<string, number>(); rows.forEach((r) => m.set(r.o.brand, (m.get(r.o.brand) ?? 0) + r.v)); return [...m].sort((a, b) => b[1] - a[1]); }, [rows]);
  const favs = s.data.favs.flatMap((id) => findWatch(id) ?? []);

  const copy = async () => {
    // Guillemets doublés, et apostrophe devant = + - @ pour qu'un tableur n'y lise pas une formule.
    const c = (x: string | number) => { const t = String(x); return `"${(typeof x === 'string' && /^[=+\-@]/.test(t) ? `'${t}` : t).replace(/"/g, '""')}"`; };
    const csv = [['Marque', 'Modèle', 'Référence', 'Date d’achat', `Prix payé ${currency()}`, `Valeur estimée ${currency()}`, 'Note'], ...rows.map(({ o, v }) => [o.brand, o.model, o.ref, o.purchaseDate, Math.round(o.purchasePrice * rate()), Math.round(v * rate()), o.note])].map((r) => r.map(c).join(';')).join('\n');
    try { await navigator.clipboard.writeText(csv); setCopied('Liste copiée, prête à coller dans un tableur.'); } catch { setCopied('Le navigateur a refusé la copie.'); }
  };

  if (!s.ready) return <section className="band empty"><p>Ouverture du coffre…</p></section>;
  return (
    <>
      <section className="band vault top">
        {s.error && <p className="notice" role="alert">{s.error} <button type="button" className="link" onClick={s.clearError}>Fermer</button></p>}
        {owned.length ? (
          <>
            <div className="sum">
              <div><h1>Mon coffre</h1><strong>{money(total)}</strong><p>{signed(diff)} {paid > 0 && `(${pct(diff / paid)})`} par rapport à {money(paid)} payés</p></div>
              <button type="button" className="btn light" onClick={() => setDlg('new')}>Ajouter une montre</button>
            </div>
            {all.length > 1 && <>
              <div className="seg" role="group" aria-label="Période">{PERIODS.map(([l, y]) => <button type="button" key={l} aria-pressed={per === y} onClick={() => setPer(y)}>{l}</button>)}</div>
              <LineChart points={shown} zero={!per} label="Valeur de ma collection" height={340} />
            </>}
          </>
        ) : (
          <div className="start"><div><h1>Votre coffre est vide</h1><p>Ajoutez une première montre avec sa date d’achat et son prix. La courbe de votre collection apparaîtra ici.</p>
            <div className="row"><button type="button" className="btn light" onClick={() => setDlg('new')}>Ajouter une montre</button><button type="button" className="btn ghost" onClick={() => s.addMany(example().map((o) => ({ ...o, id: newId() })))}>Remplir avec un exemple</button></div></div>
            <WatchArt art="r,p,#24375c,b,S,l:#0f1a36" /></div>
        )}
      </section>

      {owned.length > 0 && (
        <section className="band">
          <div className="head"><h2>{owned.length === 1 ? 'Ma montre' : `Mes ${owned.length} montres`}</h2></div>
          <ul className="mine">
            {rows.map(({ o, w, v }) => {
              const d = v - o.purchasePrice;
              return (
                <li key={o.id}>
                  <span className="mini">{o.photo ? <img src={o.photo} alt="" /> : w ? <WatchImage w={w} /> : <WatchArt art={NEUTRAL} />}</span>
                  <div className="who"><p className="brand">{o.brand}</p><h3>{w ? <a href={`#montre-${w.id}`}>{o.model}</a> : o.model}</h3><p className="ref">{o.ref || 'Hors catalogue'}{o.note && `, ${o.note}`}</p></div>
                  <p className="buy">Achetée le {dateLabel(o.purchaseDate)}<br />{paidLabel(o)}</p>
                  <p className="val2"><b>{money(v)}</b><span className={d < 0 ? 'down' : 'up'}>{signed(d)}{o.purchasePrice > 0 && ` (${pct(d / o.purchasePrice)})`}</span></p>
                  <div className="acts">
                    {ask === o.id ? <><span>Supprimer ?</span><button type="button" className="link" onClick={() => { s.removeOwned(o.id); setAsk(null); }}>Oui, supprimer</button><button type="button" className="link" onClick={() => setAsk(null)}>Garder</button></>
                      : <><button type="button" className="link" onClick={() => setDlg(o)} aria-label={`Modifier ou réévaluer ${o.brand} ${o.model}`}>Réévaluer</button><button type="button" className="link" onClick={() => setAsk(o.id)} aria-label={`Supprimer ${o.brand} ${o.model}`}>Supprimer</button></>}
                  </div>
                </li>
              );
            })}
          </ul>
          {brands.length > 1 && <><h2 className="gap">Répartition par maison</h2><ul className="bars">{brands.map(([b, v]) => <li key={b}><span>{b}</span><i><u style={{ width: `${(v / brands[0][1]) * 100}%` }} /></i><b>{money(v)}</b><em>{Math.round((v / total) * 100)} %</em></li>)}</ul></>}
        </section>
      )}

      <section className="band">
        <div className="head"><h2>Mes favoris</h2></div>
        {favs.length ? <div className="grid">{favs.map((w) => <WatchCard key={w.id} w={w} back="coffre" />)}</div> : <p>Touchez le cœur d’une montre pour la surveiller ici, sans la posséder. <a href="#montres">Parcourir les montres</a></p>}
        <div className="row foot">{owned.length > 0 && <button type="button" className="btn ghost" onClick={copy}>Copier ma liste</button>}<button type="button" className="btn ghost" onClick={() => void s.signOut()}>{supabase ? 'Me déconnecter' : 'Fermer le coffre'}</button><span role="status">{copied}</span></div>
      </section>
      {dlg && <OwnedDialog owned={dlg === 'new' ? undefined : dlg} onClose={() => setDlg(null)} />}
    </>
  );
}
