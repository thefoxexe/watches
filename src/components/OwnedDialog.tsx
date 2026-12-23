import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { WATCHES, dateToT, findWatch, slug, type Watch } from '../data/watches';
import { newId, useStore } from '../lib/store';
import { approx, dateLabel, money, todayISO, valueAt, type Owned } from '../lib/value';
import { ALL_BRANDS } from '../data/brands';
import { currency, rate } from '../lib/currency';
import { shrink } from '../lib/photo';
import { WatchArt } from './WatchArt';

export const search = (list: Watch[], q: string) => {
  const words = slug(q).split('-').filter(Boolean);
  return words.length ? list.filter((w) => { const hay = slug(`${w.brand} ${w.model} ${w.ref} ${w.metal} ${w.cat}`); const flat = hay.replace(/-/g, ''); return words.every((x) => hay.includes(x) || flat.includes(x)); }) : list;
};
const blank = (w: Watch | null): Owned => ({
  id: newId(), watchId: w?.id ?? null, brand: w?.brand ?? '', model: w?.model ?? '', ref: w?.ref ?? '',
  purchaseDate: '', purchasePrice: 0, paid: null, photo: null, valuations: [], note: '',
});

/** Ajout ou modification d'une montre possédée. */
export function OwnedDialog({ watch, owned, custom, onClose, onSaved }: { watch?: Watch; owned?: Owned; custom?: { brand: string; model: string }; onClose: () => void; onSaved?: () => void }) {
  const cur = currency();
  const s = useStore(), ref = useRef<HTMLDialogElement>(null);
  const [o, setO] = useState<Owned | null>(owned ?? (watch ? blank(watch) : custom ? { ...blank(null), ...custom } : null));
  const [price, setPrice] = useState(owned ? String(owned.paid?.currency === cur ? owned.paid.amount : Math.round(owned.purchasePrice * rate())) : '');
  const [start] = useState(price); // prix inchangé : on garde le montant d'origine
  const [q, setQ] = useState('');
  const [vd, setVd] = useState(todayISO()), [vv, setVv] = useState('');
  const [err, setErr] = useState('');
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); }, []);
  const found = useMemo(() => search(WATCHES, q).slice(0, 30), [q]);
  const w = findWatch(o?.watchId);
  const max = todayISO();
  const hint = w && o?.purchaseDate && dateToT(o.purchaseDate) >= w.points[0].t ? valueAt(w.points, dateToT(o.purchaseDate)) : null;

  const pickPhoto = async (file?: File) => {
    if (!file) return;
    try { const photo = await shrink(file); setErr(''); setO((x) => x && { ...x, photo }); } catch { setErr('Cette image est illisible. Essayez un fichier JPEG ou PNG.'); }
  };
  const addVal = () => {
    const v = Number(vv);
    if (!vd || vd > max || !(v > 0)) return setErr('Indiquez une date passée et un montant supérieur à zéro.');
    setErr('');
    setO({ ...o!, valuations: [...o!.valuations.filter((x) => x.date !== vd), { date: vd, value: v / rate() }].sort((a, b) => (a.date < b.date ? -1 : 1)) });
    setVv('');
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (vv) return setErr('Cliquez sur « Ajouter l’estimation » ou videz le montant avant d’enregistrer.');
    s.saveOwned({ ...o!, brand: o!.brand.trim(), model: o!.model.trim(), ref: o!.ref.trim(), ...(owned && price === start ? {} : { purchasePrice: Number(price) / rate(), paid: { amount: Number(price), currency: cur } }) });
    onSaved?.(); onClose();
  };

  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => e.target === ref.current && ref.current?.close()} aria-labelledby="dlg-title">
      <div className="dlg">
        <header><h2 id="dlg-title">{owned ? 'Modifier la montre' : 'Ajouter une montre'}</h2><button type="button" className="x" aria-label="Fermer" onClick={() => ref.current?.close()}>×</button></header>
        {!o ? (
          <div>
            <label htmlFor="pick">Marque, modèle ou référence</label>
            <input id="pick" type="search" autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Submariner 126610LN" />
            <ul className="pick">
              {found.map((x) => <li key={x.id}><button type="button" onClick={() => setO(blank(x))}><span className="mini"><WatchArt art={x.art} metal={x.metal} /></span><span><b>{x.brand}</b> {x.model}<small>{x.ref}</small></span></button></li>)}
              {!found.length && <li className="hint">Aucune référence ne correspond.</li>}
            </ul>
            <button type="button" className="btn ghost" onClick={() => setO({ ...blank(null), model: q })}>Saisir une montre hors catalogue</button>
          </div>
        ) : (
          <form onSubmit={submit}>
            {w ? (
              <div className="chosen"><span className="mini"><WatchArt art={w.art} metal={w.metal} /></span><span><b>{w.brand}</b> {w.model}<small>{w.ref}</small></span></div>
            ) : (
              <div className="two">
                <div><label htmlFor="o-brand">Marque</label><input id="o-brand" list="brands" required maxLength={80} value={o.brand} onChange={(e) => setO({ ...o, brand: e.target.value })} /></div>
                <div><label htmlFor="o-model">Modèle</label><input id="o-model" required maxLength={120} value={o.model} onChange={(e) => setO({ ...o, model: e.target.value })} /></div>
                <div className="full"><label htmlFor="o-ref">Référence (facultatif)</label><input id="o-ref" maxLength={60} value={o.ref} onChange={(e) => setO({ ...o, ref: e.target.value })} /></div>
              </div>
            )}
            <div className="two">
              <div><label htmlFor="o-date">Date d’achat</label><input id="o-date" type="date" required min="1900-01-01" max={max} value={o.purchaseDate} onChange={(e) => setO({ ...o, purchaseDate: e.target.value })} /></div>
              <div><label htmlFor="o-price">Prix payé, en {cur}</label><input id="o-price" type="number" inputMode="decimal" required min="0" max="999999999" step="any" value={price} onChange={(e) => setPrice(e.target.value)} /></div>
            </div>
            <div className="photo">{o.photo && <img src={o.photo} alt="Votre photo" />}<div><label htmlFor="o-photo">Votre photo (facultatif)</label><input id="o-photo" type="file" accept="image/*" onChange={(e) => void pickPhoto(e.target.files?.[0])} />{o.photo && <button type="button" className="link" onClick={() => setO({ ...o, photo: null })}>Retirer la photo</button>}</div></div>
            <datalist id="brands">{ALL_BRANDS.map((b) => <option key={b} value={b} />)}</datalist>
            {hint && <p className="hint">Valeur indicative à cette date : {approx(hint)}.</p>}
            <fieldset>
              <legend>Vos estimations</legend>
              <p className="hint">{w ? 'Une offre de marchand, une expertise ? Elle remplace l’estimation du catalogue à partir de sa date.' : 'Hors catalogue, la courbe se construit avec vos propres estimations.'}</p>
              {o.valuations.map((v) => <p className="val" key={v.date}><span>{dateLabel(v.date)}</span><b>{money(v.value)}</b><button type="button" className="link" onClick={() => setO({ ...o, valuations: o.valuations.filter((x) => x !== v) })}>Retirer</button></p>)}
              <div className="two">
                <div><label htmlFor="v-date">Date</label><input id="v-date" type="date" max={max} value={vd} onChange={(e) => setVd(e.target.value)} /></div>
                <div><label htmlFor="v-val">Montant, en {cur}</label><input id="v-val" type="number" inputMode="decimal" min="0" max="999999999" step="any" value={vv} onChange={(e) => setVv(e.target.value)} /></div>
              </div>
              <button type="button" className="btn ghost" onClick={addVal}>Ajouter l’estimation</button>
            </fieldset>
            <label htmlFor="o-note">Note (facultatif)</label>
            <textarea id="o-note" rows={2} maxLength={1000} value={o.note} onChange={(e) => setO({ ...o, note: e.target.value })} placeholder="Boîte et papiers, révision, numéro de facture" />
            {err && <p className="err" role="alert">{err}</p>}
            <div className="row"><button className="btn">{owned ? 'Enregistrer' : 'Ajouter à mon coffre'}</button>{!owned && !watch && <button type="button" className="btn ghost" onClick={() => setO(null)}>Choisir une autre montre</button>}</div>
          </form>
        )}
      </div>
    </dialog>
  );
}
