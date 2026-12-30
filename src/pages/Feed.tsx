import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { A, go, useApp, useData } from '../lib/app';
import { OFFICIAL, POST, THREAD, db, get, type Post, type Thread, type Who, WHO } from '../lib/db';
import { FAMOUS, fame } from '../lib/shelf';
import { plural, near, slugify } from '../lib/util';
import { nav } from '../lib/nav';
import { Ink, usePull } from '../motion';
import { Logo, hasLogo } from '../logo';
import { At, Avatar, Feed, Follow, Heard, Icon } from '../ui';
import { Nudge } from '../install';
import { Tongue } from './Account';
import { Models } from './Model';
import { Moments } from './Moment';
import { MAIL } from './Privacy';
import { mark, tr } from '../lib/i18n';
import { Start, Welcome, Win } from '../welcome';

type Tab = 'tout' | 'suivi';
let kept: Tab = 'tout'; // on retrouve son filtre en revenant d'un profil
/** Le fil affiché, dans un menu déroulant : tout le monde, ou seulement ses abonnements. */
function Which({ value, pick }: { value: Tab; pick: (k: Tab) => void }) {
  const [open, setOpen] = useState(false), box = useRef<HTMLDivElement>(null), btn = useRef<HTMLButtonElement>(null);
  const L: [Tab, string, string][] = [['tout', tr('Tout le monde'), tr('Toutes les publications')], ['suivi', tr('Abonnements'), tr('Les membres et les marques que vous suivez')]];
  useEffect(() => {
    if (!open) return;
    box.current?.querySelector<HTMLElement>('[aria-checked=true]')?.focus({ preventScroll: true });
    const out = (e: Event) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setOpen(false); btn.current?.focus(); }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const all = [...box.current!.querySelectorAll<HTMLElement>('[role=menuitemradio]')]; all[(all.indexOf(document.activeElement as HTMLElement) + 1) % all.length]?.focus(); }
    };
    addEventListener('pointerdown', out); addEventListener('focusin', out); addEventListener('keydown', key);
    return () => { removeEventListener('pointerdown', out); removeEventListener('focusin', out); removeEventListener('keydown', key); };
  }, [open]);
  return <div className="filter home" ref={box}><button ref={btn} type="button" className="which" aria-haspopup="menu" aria-expanded={open} aria-label={`${tr('Choisir le fil')} : ${L.find(([k]) => k === value)![1]}`} onClick={() => setOpen(!open)}>{L.find(([k]) => k === value)![1]}<Icon n="right" /></button>
    {open && <div className="which-list" role="menu" aria-label={tr('Choisir le fil')}>{L.map(([k, l, d]) => <button key={k} type="button" role="menuitemradio" aria-checked={value === k} onClick={() => { setOpen(false); btn.current?.focus({ preventScroll: true }); pick(k); }}><span><b>{l}</b><small>{d}</small></span>{value === k && <Icon n="check" />}</button>)}</div>}</div>;
}
export function Home() {
  const { me, gate, list } = useApp(), [tab, setTab] = useState<Tab>(kept), shown = me ? tab : 'tout', none = !list('follows').length && !list('brand_follows').length;
  const pick = (k: Tab) => { if (k === 'suivi' && !gate(tr('Créez un compte pour vous abonner à des membres'))) return; nav.back = false; kept = k; setTab(k); scrollTo(0, 0); };
  const [fresh, setFresh] = useState(0), again = useCallback(() => setFresh((n) => n + 1), []), pull = usePull(again);
  useEffect(() => { addEventListener('encore', again); return () => removeEventListener('encore', again); }, [again]);
  const read = async (fn: 'all_feed' | 'my_feed', before: string | null, n: number) => {
    const rows = await get<{ post: string; at: string }[]>(db.rpc(fn, { before, n }));
    if (!rows.length) return [];
    const posts = await get<Post[]>(db.from('posts').select(POST).in('id', rows.map((r) => r.post)));
    return rows.flatMap((r) => { const p = posts.find((x) => x.id === r.post); return p ? [{ ...p, at: r.at }] : []; });
  };
  return <>
    <h1 className="skip">{tr('10-10, le réseau des passionnés d’horlogerie')}</h1>
    <Which value={shown} pick={pick} />
    {pull.hint}<div className="insta" ref={pull.body}><div>{!me && <Welcome />}<Win /><Moments fresh={fresh} followed={shown === 'suivi'} />{me && !me.posts ? <Start people={() => pick('suivi')} /> : me && <Nudge home />}{shown === 'suivi' ? <Feed big fresh={fresh} key="s" k={`s${none}`} query={(b, n) => read('my_feed', b, n)} empty={<Suggest />} />
      : <Feed big fresh={fresh} key="t" k="t" empty={<First />} query={(b, n) => read('all_feed', b, n)} />}</div><Side /></div>
  </>;
}
/** La colonne tient toujours dans l'écran et ne défile pas : on retire des lignes, une liste après l'autre, jusqu'à ce que tout entre. */
function useFit(col: RefObject<HTMLElement | null>, full: number[], key: unknown) {
  const [cut, setCut] = useState(0), [, turn] = useState(0), lines = [...full]; let left = cut;
  while (left && lines.some((n) => n > 1)) { const k = lines.indexOf(Math.max(...lines)); lines[k]--; left--; }
  const bare = left > 0; if (bare) lines[2] = 0; if (left > 1) lines[1] = 0;
  useLayoutEffect(() => { setCut(0); }, [key]);
  useLayoutEffect(() => { const el = col.current; if (el?.clientHeight && el.scrollHeight > el.clientHeight + 1 && left < 3) setCut((n) => n + 1); });
  useEffect(() => { let h = innerHeight; const f = () => { if (innerHeight !== h) { h = innerHeight; setCut(0); turn((n) => n + 1); } }; addEventListener('resize', f); document.fonts?.ready.then(() => turn((n) => n + 1)); return () => removeEventListener('resize', f); }, []);
  return lines;
}
/** À droite du fil : soi, des membres et des salons à suivre, les discussions du moment. */
function Side() {
  const { me, brands } = useApp(), d = useData(() => Promise.all([
    get<Who[]>(db.from('profiles').select(WHO).gt('posts', 0).order('followers', { ascending: false }).limit(6)), get<Thread[]>(db.from('threads').select(THREAD).order('last_at', { ascending: false }).limit(4)),
  ]), []).data, people = (d?.[0] ?? []).filter((p) => p.id !== me?.id).slice(0, 5), salons = ['rolex', 'omega', 'seiko', 'cartier', 'vintage'].flatMap((s) => brands.filter((b) => b.slug === s));
  const col = useRef<HTMLElement>(null), [np, nt, ns] = useFit(col, [people.length, d?.[1].length ?? 0, salons.length], `${people.length}-${d?.[1].length}-${salons.length}-${me?.id}`);
  return <aside className="side" ref={col}>
    {me ? <A className="by" href={`/m/${me.handle}`}><Avatar who={me} size={44} /><span><b><At who={me} /></b><small>{tr('Voir mon profil')}</small></span></A> : null}
    {!!people.length && <><h3>{tr('Membres à suivre')}</h3><ul>{people.slice(0, np).map((p) => <li key={p.id}><A className="by" href={`/m/${p.handle}`}><Avatar who={p} size={38} /><b><At who={p} /></b></A><Follow slim kind="follows" id={p.id} /></li>)}</ul></>}
    {!!d && nt > 0 && <><h3>{tr('Ça discute')}</h3><ul>{d[1].slice(0, nt).map((t) => <li key={t.id}><A className="hot" href={`/sujet/${t.id}`}><Heard t={t} part="title" /><small>{t.replies ? plural(t.replies, 'réponse') : tr('Soyez le premier à répondre')}</small></A></li>)}</ul></>}
    {ns > 0 && <><h3>{tr('Salons à suivre')}</h3><ul>{salons.slice(0, ns).map((b) => <li key={b.slug}><A className="by" href={`/salons/${b.slug}`}>{hasLogo(b.slug) ? <span className="av spot" style={{ width: 38, height: 38 }}><Logo brand={b.slug} /></span> : <span className="av" style={{ width: 38, height: 38 }}>{b.name[0]}</span>}<span><b>{b.name}</b>{b.followers > 0 && <small>{plural(b.followers, 'abonné')}</small>}</span></A><Follow slim kind="brand_follows" id={b.slug} /></li>)}</ul></>}
    <p className="legal"><A href="/le-10-10">{tr('Le 10-10')}</A><A href="/comment-ca-marche">{tr('Comment ça marche')}</A><A href="/journal">{tr('Le Journal')}</A><A href="/fondateurs">{tr('Les 100 fondateurs')}</A><A href="/charte">{tr('Charte')}</A><A href="/confidentialite">{tr('Confidentialité')}</A><a href={`mailto:${MAIL}`}>{tr('Contact')}</a><A href="/credits">{tr('Photos et crédits')}</A><A href="/plan-du-site">{tr('Plan du site')}</A><span>{tr('10-10 est indépendant des marques.')}</span></p>
    <Tongue />
  </aside>;
}
/** Personne n'a encore publié : une invitation, pas une page blanche. */
function First() {
  const { gate } = useApp();
  return <section className="first"><img src="/photos/site/ouverture.jpg" alt="" width={1080} height={1350} /><div><h2>{tr('La première photo sera la vôtre.')}</h2><p>{tr('10-10 est le réseau social des passionnés de montres. Publiez ce que vous avez au poignet, les autres vous suivent.')}</p><p className="row"><button type="button" className="btn" onClick={() => gate(tr('Créez un compte pour publier vos photos')) && go('/publier')}>{tr('Publier une photo')}</button><A className="btn line" href="/salons">{tr('Ouvrir une discussion')}</A></p></div></section>;
}
/** Fil des abonnements encore vide : des membres à suivre, tout de suite. */
function Suggest() {
  const { me } = useApp(), r = useData(() => get<(Who & { posts: number })[]>(db.from('profiles').select(`${WHO},posts`).neq('id', me!.id).gt('posts', 0).order('followers', { ascending: false }).order('posts', { ascending: false }).limit(6)), []);
  return <><h2>{tr('Abonnez-vous à quelqu’un')}</h2><p>{tr('Ici, vous ne verrez que les membres et les salons auxquels vous êtes abonné.')}</p><ul className="people suggest">{r.data?.map((p) => <li key={p.id}><A className="by" href={`/m/${p.handle}`}><Avatar who={p} size={48} /><span><b><At who={p} /></b><small>{plural(p.posts, 'photo')}</small></span></A><Follow kind="follows" id={p.id} /></li>)}</ul></>;
}
const HUBS = [['/calibres', mark('Par calibre'), mark('Quel mouvement, dans quelle montre')], ['/tailles', mark('Par diamètre'), mark('De 28 à 46 mm, à votre poignet')], ['/pays', mark('Par pays'), mark('Suisse, Japon, Allemagne et les autres')], ['/glossaire', mark('Glossaire'), mark('Les mots de l’horlogerie, sans jargon')], ['/journal', mark('Le Journal'), mark('Guides et histoires de montres')]] as const;
export function Search() {
  const { brands } = useApp(), [az, setAz] = useState(false), [sort, setSort] = useState<'new' | 'top'>('new'), [q, setQ] = useState(new URLSearchParams(location.search).get('q') ?? ''), [term, setTerm] = useState(q), box = useRef<HTMLInputElement>(null);
  const s = term.trim().replace(/[%_,()\\"*:]/g, ' ').trim(), like = `%${s}%`, at = (b: { name: string }) => ` ${b.name.toLowerCase()}`.indexOf(` ${s.toLowerCase()}`),
    exact = s ? brands.filter((b) => b.name.toLowerCase().includes(s.toLowerCase()) || b.slug.includes(slugify(s) || ' ')) : [], hit = (exact.length || !s ? exact : brands.filter((b) => near(s, b.name))).sort((a, b) => Number(at(b) === 0) - Number(at(a) === 0) || Number(at(b) > 0) - Number(at(a) > 0) || fame(a.slug) - fame(b.slug) || Number(hasLogo(b.slug)) - Number(hasLogo(a.slug)));
  const put = (v: string) => { setTerm(v); history.replaceState(history.state, '', location.pathname + (v.trim() ? '?q=' + encodeURIComponent(v.trim()) : '')); };
  useEffect(() => { if (q === term) return; const t = setTimeout(() => put(q), 220); return () => clearTimeout(t); }, [q]); // eslint-disable-line
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === '/' && !/^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement).tagName)) { e.preventDefault(); box.current?.focus(); } }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, []);
  const r = useData(async () => (s.length < 2 ? null : Promise.all([
    get<{ id: string; handle: string; name: string; avatar: string | null; city: string }[]>(db.from('profiles').select('id,handle,name,avatar,city').ilike('handle', like.replace('%@', '%')).limit(12)),
    get<Thread[]>(db.from('threads').select(THREAD).ilike('title', like).order('last_at', { ascending: false }).limit(12)),
  ])), [s]);
  const [people, threads] = r.data ?? [[], []];
  return <div className="wrap page search"><h1 aria-label={tr('Explorer les photos de montres')}>{tr('Explorer')}</h1>
    <form className="seek-top" role="search" onSubmit={(e) => { e.preventDefault(); put(q); box.current?.blur(); }}><Icon n="find" /><input ref={box} id="q" type="search" enterKeyHint="search" autoComplete="off" autoCapitalize="off" spellCheck={false} value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr('Marque, modèle ou référence')} aria-label={tr('Rechercher')} />{q ? <button type="button" onClick={() => { setQ(''); box.current?.focus(); }} aria-label={tr('Effacer')}><Icon n="x" /></button> : <kbd aria-hidden="true">/</kbd>}</form>
    {s.length >= 2 && <>
      {!!hit.length && <section><h2>{tr('Marques')}</h2><ul className="marks">{hit.slice(0, 8).map((b) => <li key={b.slug}><A href={`/salons/${b.slug}`}>{hasLogo(b.slug) && <span className="spot"><Logo brand={b.slug} /></span>}<b>{b.name}{b.followers > 0 && <small>{plural(b.followers, 'abonné')}</small>}</b><Icon n="right" /></A></li>)}</ul></section>}
      <Models q={s} />
      {!!people.length && <section><h2>{tr('Membres')}</h2><ul className="people">{people.map((p) => <li key={p.id}><A className="by" href={`/m/${p.handle}`}><Avatar who={p} /><span><b><At who={p} /></b>{p.city && <small>{p.city}</small>}</span></A></li>)}</ul></section>}
      {!!threads.length && <section><h2>{tr('Discussions')}</h2><ul className="lines">{threads.map((t) => <li key={t.id}><A href={`/sujet/${t.id}`}><b><Heard t={t} part="title" /></b><small>{plural(t.replies, 'réponse')}</small></A></li>)}</ul></section>}
      <section><h2>{tr('Photos')}</h2>
      <Feed k={s} empty={<p>{tr('Aucune photo pour « {0} ».', s)}</p>} query={(before, n) => { let x = db.from('posts').select(POST).neq('author', OFFICIAL).or([`model.ilike."${like}"`, `caption.ilike."${like}"`, hit.length && `brand.in.(${hit.map((b) => b.slug)})`].filter(Boolean).join(',')).order('created_at', { ascending: false }).limit(n); if (before) x = x.lt('created_at', before); return get<Post[]>(x); }} /></section>
    </>}
    {s.length < 2 && <>
      <ul className="grid-l" aria-label={tr('Marques')}>{FAMOUS.slice(0, 12).map((k) => <li key={k}><A href={`/salons/${k}`} aria-label={brands.find((b) => b.slug === k)?.name ?? k}><Logo brand={k} /></A></li>)}</ul>
      <button type="button" className="all-l" aria-expanded={az} onClick={() => setAz(!az)}><b>{tr('Toutes les marques')}</b><span>{tr('A à Z')}</span></button>
      {az && <ul className="az-l">{brands.filter((b) => b.salon && !['horlogerie', 'vintage', 'autres'].includes(b.slug)).sort((a, b) => a.name.localeCompare(b.name, 'fr')).map((b) => <li key={b.slug}><A href={`/salons/${b.slug}`}>{b.name}</A></li>)}</ul>}
      <h2>{tr('Le catalogue')}</h2><ul className="hubs">{HUBS.map(([h, t, d]) => <li key={h}><A href={h}><b>{tr(t)}</b><small>{tr(d)}</small></A></li>)}</ul>
      <div className="head"><h2>{tr('Photos des membres')}</h2><div className="tabs" role="group" aria-label={tr('Trier')}>{([['new', tr('Récentes')], ['top', tr('Les plus aimées')]] as [typeof sort, string][]).map(([k, l]) => <button key={k} type="button" aria-pressed={sort === k} onClick={() => { nav.back = false; setSort(k); }}>{l}</button>)}<Ink /></div></div>
      <Feed key={sort} k={sort} empty={<p>{tr('Aucune photo pour l’instant.')}</p>} query={async (before, n) => { let x = db.from('posts').select(POST).neq('author', OFFICIAL); if (sort === 'top') { if (before) return []; return get<Post[]>(x.order('likes', { ascending: false }).order('created_at', { ascending: false }).limit(80)); } if (before) x = x.lt('created_at', before); return get<Post[]>(x.order('created_at', { ascending: false }).limit(n)); }} />
    </>}
  </div>;
}
