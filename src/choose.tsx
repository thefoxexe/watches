import { useEffect, useLayoutEffect, useMemo, useRef, useState, type FormEvent, type MouseEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useApp, useData } from './lib/app';
import { catalog } from './lib/catalog';
import { photoUrl, type Watch } from './lib/db';
import { plural } from './lib/util';
import { flat, idOf, keyOf, range, type Line, type Model } from './lib/watches';
import { HORS, hint, specs, useHunt, type Sort } from './models';
import { Burst, buzz, calm } from './motion';
import { useFaces } from './shots';
import { Icon } from './ui';
import { tr } from './lib/i18n';

export const NONE: Sort = { brand: '', model: '', ref: '' };
export type Step = 'brand' | 'model' | 'ref';
const TOP = 'rolex omega seiko tudor cartier tissot patek-philippe breitling audemars-piguet casio longines hamilton citizen tag-heuer nomos-glashutte iwc zenith grand-seiko panerai timex jaeger-lecoultre oris swatch hublot'.split(' ');

/** Le nom posé sur la photo : marque, modèle, référence si elle ajoute quelque chose. */
export function Name({ v }: { v: Sort }) {
  const { brandName } = useApp(); return <><b>{brandName(v.brand)}</b>{v.model && <span>{v.model}</span>}{v.ref && !keyOf(v.model).includes(keyOf(v.ref)) && <small>{v.ref}</small>}</>;
}
/** L'étiquette de la montre, à toucher pour la changer. */
export const Tag = ({ v, onClick, empty = tr('Ajouter la marque') }: { v: Sort; onClick: () => void; empty?: string }) => <button type="button" className="tag" data-on={!!v.brand} onClick={onClick}>{v.brand ? <><span className="plate" key={v.brand + v.model + v.ref}><Name v={v} /></span><i>{tr('Changer')}</i></> : <><Icon n="plus" />{empty}</>}</button>;

/** Un cadran pour déclencheur : on le touche, les aiguilles font un tour, l'appareil photo s'ouvre. */
export const Shutter = ({ onClick, children }: { onClick: () => void; children: ReactNode }) => <button type="button" className="dial-b" onClick={() => { buzz(); onClick(); }}>
  <svg viewBox="-100 -100 200 200" aria-hidden="true"><defs><radialGradient id="db-f" cx=".36" cy=".2" r=".95"><stop stopColor="#3a2f1c" /><stop offset=".5" stopColor="#17130c" /><stop offset="1" stopColor="#0b0a08" /></radialGradient><linearGradient id="db-r" x2=".7" y2="1"><stop stopColor="#fff0cf" /><stop offset=".5" stopColor="#c79a57" /><stop offset="1" stopColor="#5b4322" /></linearGradient></defs>
    <circle r="97" fill="url(#db-f)" stroke="url(#db-r)" strokeWidth="2.4" /><circle className="t" r="87" pathLength="600" strokeDasharray="1.4 8.6" strokeDashoffset=".7" strokeWidth="5" transform="rotate(-90)" /><circle className="t big" r="83" pathLength="120" strokeDasharray=".9 9.1" strokeDashoffset=".45" strokeWidth="13" transform="rotate(-90)" />
    <path className="h" d="M0 9-3.400 0 0-44 3.400 0Z" /><path className="m" d="M0 11-2.800 0 0-70 2.800 0Z" /><path className="s" d="M-.5 16h1L.4-76h-.8Z" /><circle className="cap" r="3.600" /></svg>
  <span><Icon n="camera" />{children}</span></button>;

const Tile = ({ name, img, by, onClick }: { name: string; img?: string; by?: string; onClick: (e: MouseEvent<HTMLElement>) => void }) => <li><button type="button" className="tile" data-pic={!!img} onClick={onClick}>{img && <img src={img} alt="" width={560} height={700} loading="lazy" decoding="async" draggable={false} />}<b data-fly>{name}</b>{by && <i className="sig">@{by}</i>}</button></li>;

/** La montre, du doigt : la marque, le modèle, puis la référence. Chaque nom choisi s'envole et se pose sur la photo. */
export function Choose({ photo, start = NONE, at = 'brand', mine = [], need, refs, done, close }: { photo?: string; start?: Sort; at?: Step; mine?: Watch[]; need?: boolean; refs?: boolean; done: (v: Sort, w?: Watch) => void; close: () => void }) {
  const { brands, brandName, list } = useApp(), face = useFaces(), dlg = useRef<HTMLDialogElement>(null), wall = useRef<HTMLDivElement>(null), title = useRef<HTMLHeadingElement>(null), plate = useRef<HTMLParagraphElement>(null), fly = useRef<DOMRect>(null), over = useRef(false);
  const [step, setStep] = useState<Step>(at), [dir, setDir] = useState(1), [v, setV] = useState<Sort>(at === 'brand' ? NONE : start), [q, setQ] = useState(''), [end, setEnd] = useState(false), all = useData(() => catalog(), []).data, hits = useHunt(step === 'brand' ? q : '', 6), text = q.trim(), f = flat(text);
  const lines = useMemo(() => (all && v.brand ? range(all, v.brand) : []), [all, v.brand]), line = lines.find((l) => flat(l.name) === flat(v.model));
  useEffect(() => { dlg.current?.showModal(); title.current?.focus(); const s = document.documentElement.style, was = s.overflow; s.overflow = 'hidden'; return () => { s.overflow = was; }; }, []);
  useEffect(() => { wall.current?.scrollTo(0, 0); if (!matchMedia('(pointer: coarse)').matches) return; title.current?.focus({ preventScroll: true }); }, [step]);
  // Le nom quitte la tuile touchée et rejoint sa place sur la photo.
  useLayoutEffect(() => {
    const r = fly.current, el = plate.current?.lastElementChild; fly.current = null; if (!r || !el || calm()) return; const t = el.getBoundingClientRect(), k = Math.min(1.6, Math.max(.4, r.height / t.height));
    el.animate([{ transform: `translate(${r.left - t.left}px, ${r.top - t.top}px) scale(${k})`, opacity: .7 }, { transform: 'none', opacity: 1 }], { duration: 560, easing: 'cubic-bezier(.3, .7, .15, 1)' });
  }, [v]);
  const from = (e?: MouseEvent<HTMLElement>) => { fly.current = e ? (e.currentTarget.querySelector('[data-fly]') ?? e.currentTarget).getBoundingClientRect() : null; };
  const to = (s: Step, d: number) => { setDir(d); setQ(''); setStep(s); };
  const finish = (x: Sort, w?: Watch) => { if (over.current) return; over.current = true; setV(x); if (!x.brand) return done(x, w); setEnd(true); buzz([10, 50, 18]); setTimeout(() => done(x, w), calm() ? 0 : 880); };
  const brand = (slug: string, e?: MouseEvent<HTMLElement>) => { from(e); buzz(); setV({ ...NONE, brand: slug }); to('model', 1); };
  const model = (l: Line, e?: MouseEvent<HTMLElement>) => { from(e); const x = { ...v, model: l.name, ref: '' }, one = l.refs.length === 1 && keyOf(l.name) === l.refs[0].key; if (one) return finish({ ...x, ref: l.refs[0].ref }); if (refs && l.refs.length) { buzz(); setV(x); to('ref', 1); } else finish(x); };
  const whole = (m: Model, e?: MouseEvent<HTMLElement>) => { from(e); finish({ brand: m.brand, model: m.name, ref: m.ref }); };
  /** Texte libre : la marque est reconnue si elle y figure. */
  const keep = () => {
    if (!text) return; if (step === 'ref') return finish({ ...v, ref: text.toUpperCase().slice(0, 40) }); if (step === 'model') return finish({ ...v, model: text.slice(0, 60), ref: '' });
    const b = [...brands].sort((x, y) => y.name.length - x.name.length).find((x) => !HORS.includes(x.slug) && ` ${f} `.includes(` ${flat(x.name)} `)), rest = b ? text.split(/\s+/).filter((w) => !` ${flat(b.name)} `.includes(` ${flat(w)} `)).join(' ') : text;
    if (b && !rest) return brand(b.slug); finish({ brand: b?.slug ?? 'autres', model: rest.slice(0, 60), ref: '' });
  };
  const back = () => (step === at || step === 'brand' ? dlg.current?.close() : (setV(step === 'ref' ? { ...v, model: '', ref: '' } : NONE), to(step === 'ref' ? 'model' : 'brand', -1)));
  const own = [...new Set([...mine.map((w) => w.brand), ...list('brand_follows')])].filter((b) => !HORS.includes(b)), tiles = [...new Set([...own, ...TOP])].map((s) => brands.find((b) => b.slug === s)).filter((b) => !!b).slice(0, 24);
  const named = f ? brands.filter((b) => !HORS.includes(b.slug) && ` ${flat(b.name)}`.includes(` ${f}`)).slice(0, 8) : [], some = lines.filter((l) => !f || ` ${flat(`${l.name} ${l.nick}`)}`.includes(` ${f}`) || (keyOf(text).length > 2 && l.refs.some((r) => r.key.startsWith(keyOf(text))))), rows = (line?.refs ?? []).filter((m) => !f || m.key.includes(keyOf(text)));
  const cover = photo ?? (v.brand ? face(v.brand)?.tall : undefined);
  const enter = (e: FormEvent) => { e.preventDefault(); e.stopPropagation(); // la page qui l'ouvre est aussi un formulaire
    if (!text) return; if (step === 'brand') { if (named[0] && flat(named[0].name).startsWith(f)) brand(named[0].slug); else if (hits[0]) whole(hits[0]); else keep(); } else if (step === 'model') { const l = some.find((x) => flat(x.name) === f) ?? (some.length === 1 ? some[0] : undefined); if (l) model(l); else keep(); } else if (rows.length === 1) whole(rows[0]); else keep(); };
  const ask = step === 'brand' ? tr('Quelle marque ?') : step === 'model' ? tr('Quel modèle ?') : tr('Laquelle exactement ?');
  const free = text.length > 1 && <li><button type="button" className="line-c" onClick={keep}><span>{tr('Garder « {0} »', text)}</span><small>{step === 'brand' ? tr('Elle n’est pas dans la liste') : tr('Écrit par vous')}</small></button></li>;
  return createPortal(<dialog ref={dlg} className="choose" data-end={end} aria-labelledby="choose-t" onClose={(e) => e.target === e.currentTarget && !over.current && close()}>
    <div className="look" data-blank={!cover}><div className="frame-c">{cover && <img key={cover} src={cover} alt="" />}</div>
      <div className="between"><button type="button" className="round" onClick={back} aria-label={step === at || step === 'brand' ? tr('Fermer') : tr('Revenir en arrière')}><Icon n={step === at || step === 'brand' ? 'x' : 'left'} /></button>{step === 'brand' && !need && <button type="button" className="round wide" onClick={() => finish(NONE)}>{tr('Sans marque')}</button>}</div>
      <p ref={plate} className="plate" role="status">{v.brand && <Name v={v} />}</p>{end && <Burst />}</div>
    <div ref={wall} className="wall" key={step} style={{ '--d': dir } as React.CSSProperties}>
      <h2 id="choose-t" ref={title} tabIndex={-1}>{ask}</h2>
      <form className="seek" onSubmit={enter}><Icon n="find" /><input id="w-find" type="text" value={q} maxLength={60} onChange={(e) => setQ(e.target.value)} autoComplete="off" autoCapitalize="off" spellCheck={false} enterKeyHint="search" placeholder={step === 'brand' ? tr('Ou tapez : Speedmaster, Hulk, 5711…') : step === 'model' ? tr('Chercher ou écrire le modèle') : tr('Chercher ou écrire la référence')} aria-label={ask} />{q && <button type="button" onClick={() => setQ('')} aria-label={tr('Effacer')}><Icon n="x" /></button>}</form>
      {step === 'brand' && (f ? <ul className="found">{named.map((b) => <li key={b.slug}><button type="button" className="line-c" onClick={(e) => brand(b.slug, e)}><b data-fly>{b.name}</b></button></li>)}{hits.map((m) => <li key={m.brand + idOf(m)}><button type="button" className="line-c" onClick={(e) => whole(m, e)}><span data-fly><b>{brandName(m.brand)}</b> {m.name}</span><small>{[m.ref, hint(m)].filter(Boolean).join(', ')}</small></button></li>)}{!named.some((b) => flat(b.name) === f) && free}</ul>
        : <>{!!mine.length && <><h3>{tr('Dans votre collection')}</h3><ul className="reel">{mine.map((w) => <li key={w.id}><button type="button" onClick={(e) => { from(e); finish({ brand: w.brand, model: w.model, ref: w.ref }, w); }}><span className="disc">{w.photos[0] ? <img src={photoUrl(w.photos[0].p)} alt="" loading="lazy" /> : <i>{brandName(w.brand)[0]}</i>}</span><span data-fly>{w.model}</span></button></li>)}</ul></>}
          <ul className="tiles">{tiles.map((b) => <Tile key={b.slug} name={b.name} img={face(b.slug)?.tall} by={face(b.slug)?.by} onClick={(e) => brand(b.slug, e)} />)}</ul>
          <h3>{tr('De A à Z')}</h3><Index names={brands.filter((b) => !HORS.includes(b.slug))} pick={brand} />
          <ul className="pills">{HORS.slice(1).map((s) => <li key={s}><button type="button" onClick={(e) => brand(s, e)}>{brandName(s)}</button></li>)}</ul></>)}
      {step === 'model' && <><ul className="found names">{some.map((l) => <li key={l.name}><button type="button" className="line-c" onClick={(e) => model(l, e)}><span data-fly>{l.name}</span>{l.refs.length > 1 && <small>{plural(l.refs.length, 'référence')}</small>}</button></li>)}{!some.some((l) => flat(l.name) === f) && free}</ul>
        {all && !lines.length && !text && <p className="mut">{need ? tr('Écrivez son nom juste au-dessus.') : tr('Écrivez son nom juste au-dessus, ou gardez seulement la marque.')}</p>}</>}
      {step === 'ref' && <><p className="mut">{tr('La référence est sur la carte ou entre les cornes. Le numéro de série, lui, reste secret.')}</p><ul className="found">{rows.map((m) => <li key={m.key}><button type="button" className="line-c" onClick={(e) => whole(m, e)}><b data-fly>{m.ref}</b><small>{specs(m)}</small></button></li>)}{!rows.some((m) => m.key === keyOf(text)) && free}</ul></>}
    </div>
    {!end && ((step === 'model' && !need) || step === 'ref') && <div className="foot"><button type="button" className="btn line" onClick={() => finish(step === 'ref' ? { ...v, ref: '' } : { ...v, model: '', ref: '' })}>{step === 'ref' ? tr('Je ne sais pas') : tr('Juste {0}', brandName(v.brand))}</button></div>}
  </dialog>, document.body);
}
/** Toutes les marques, comme l'index d'un beau livre. */
function Index({ names, pick }: { names: { slug: string; name: string }[]; pick: (slug: string, e: MouseEvent<HTMLElement>) => void }) {
  const by = useMemo(() => { const m = new Map<string, typeof names>(); for (const b of [...names].sort((x, y) => flat(x.name).localeCompare(flat(y.name)))) { const k = /^[a-z]/.test(flat(b.name)) ? flat(b.name)[0].toUpperCase() : '0-9'; m.set(k, [...(m.get(k) ?? []), b]); } return [...m]; }, [names]);
  return <dl className="index">{by.map(([k, l]) => <div key={k}><dt>{k}</dt><dd>{l.map((b) => <button key={b.slug} type="button" onClick={(e) => pick(b.slug, e)}>{b.name}</button>)}</dd></div>)}</dl>;
}
