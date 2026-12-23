import { useState } from 'react';
import { A, useApp, useData } from '../lib/app';
import { POST, db, get, type Post, type Thread, type Who, WHO } from '../lib/db';
import { plural } from '../lib/util';
import { Avatar, Feed, Follow } from '../ui';

export const THREAD = `id,brand,title,body,replies,last_at,created_at,author:profiles!author(${WHO})`;
type Tab = 'tout' | 'suivi';
let kept: Tab = 'tout'; // on retrouve son filtre en revenant d'un profil
export function Home() {
  const { me, gate, list } = useApp(), [tab, setTab] = useState<Tab>(kept), shown = me ? tab : 'tout', none = !list('follows').length && !list('brand_follows').length;
  const pick = (k: Tab) => { if (k === 'suivi' && !gate('Créez un compte pour vous abonner à des membres')) return; kept = k; setTab(k); scrollTo(0, 0); };
  const followed = async (before: string | null, n: number) => {
    const rows = await get<{ post: string; reposter: string | null; at: string }[]>(db.rpc('my_feed', { before, n }));
    if (!rows.length) return [];
    const by = [...new Set(rows.flatMap((r) => r.reposter ?? []))];
    const [posts, who] = await Promise.all([get<Post[]>(db.from('posts').select(POST).in('id', rows.map((r) => r.post))), by.length ? get<Who[]>(db.from('profiles').select(WHO).in('id', by)) : []]);
    return rows.flatMap((r) => { const p = posts.find((x) => x.id === r.post); return p ? [{ ...p, at: r.at, by: who.find((w) => w.id === r.reposter) }] : []; });
  };
  return <>
    <h1 className="skip">10-10, le réseau des passionnés d’horlogerie</h1>
    <div className="filter" role="group" aria-label="Choisir le fil">{([['tout', 'Tout le monde'], ['suivi', 'Abonnements']] as [Tab, string][]).map(([k, l]) => <button key={k} type="button" aria-pressed={shown === k} onClick={() => pick(k)}>{l}</button>)}</div>
    {shown === 'suivi' ? <Feed big key="s" k={`s${none}`} query={followed} empty={<Suggest />} />
      : <Feed big key="t" k="t" empty={<h2>Aucune photo pour l’instant</h2>} query={(before, n) => { let q = db.from('posts').select(POST).order('created_at', { ascending: false }).limit(n); if (before) q = q.lt('created_at', before); return get<Post[]>(q); }} />}
    <footer className="legal"><p><A href="/concours">Concours</A><A href="/salons">Salons</A><A href="/marketplace">Marketplace, bientôt</A><A href="/charte">Charte et données</A></p><small style={{ color: 'inherit' }}>10-10 est indépendant des marques.</small></footer>
  </>;
}
/** Fil des abonnements encore vide : des membres à suivre, tout de suite. */
function Suggest() {
  const { me } = useApp(), r = useData(() => get<(Who & { posts: number })[]>(db.from('profiles').select(`${WHO},posts`).neq('id', me!.id).gt('posts', 0).order('followers', { ascending: false }).order('posts', { ascending: false }).limit(6)), []);
  return <><h2>Abonnez-vous à quelqu’un</h2><p>Ici, vous ne verrez que les membres et les salons auxquels vous êtes abonné, avec leurs reposts.</p><ul className="people suggest">{r.data?.map((p) => <li key={p.id}><A className="by" href={`/m/${p.handle}`}><Avatar who={p} size={52} /><span><b>{p.name}</b><small>{plural(p.posts, 'photo')}</small></span></A><Follow kind="follows" id={p.id} /></li>)}</ul></>;
}
export function Search() {
  const { brands } = useApp(), [sort, setSort] = useState<'new' | 'top'>('new'), [q, setQ] = useState(new URLSearchParams(location.search).get('q') ?? ''), [term, setTerm] = useState(q);
  const s = term.trim().replace(/[%_,()\\"*:]/g, ' ').trim(), like = `%${s}%`, hit = brands.filter((b) => s && b.name.toLowerCase().includes(s.toLowerCase()));
  const r = useData(async () => (s.length < 2 ? null : Promise.all([
    get<{ id: string; handle: string; name: string; avatar: string | null; city: string }[]>(db.from('profiles').select('id,handle,name,avatar,city').or(`handle.ilike."${like}",name.ilike."${like}"`).limit(12)),
    get<Thread[]>(db.from('threads').select(THREAD).ilike('title', like).order('last_at', { ascending: false }).limit(12)),
  ])), [s]);
  const [people, threads] = r.data ?? [[], []];
  return <div className="wrap page">
    <form className="find" role="search" onSubmit={(e) => { e.preventDefault(); setTerm(q); history.replaceState(null, '', '/explorer?q=' + encodeURIComponent(q)); }}><input id="q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Une marque, un modèle, un membre, un sujet" aria-label="Rechercher" /><button className="btn">Chercher</button></form>
    {s.length >= 2 && <>
      {!!hit.length && <><h2>Salons</h2><nav className="chips">{hit.map((b) => <A key={b.slug} href={`/salons/${b.slug}`}>{b.name}</A>)}</nav></>}
      {!!people.length && <><h2>Membres</h2><ul className="people">{people.map((p) => <li key={p.id}><A className="by" href={`/m/${p.handle}`}><Avatar who={p} /><span><b>{p.name}</b><small>@{p.handle}{p.city && `, ${p.city}`}</small></span></A></li>)}</ul></>}
      {!!threads.length && <><h2>Sujets</h2><ul className="threads">{threads.map((t) => <li key={t.id}><A href={`/sujet/${t.id}`}><b>{t.title}</b><small>{plural(t.replies, 'réponse')}</small></A></li>)}</ul></>}
      <h2>Photos</h2>
      <Feed k={s} empty={<p>Aucune photo pour « {s} ».</p>} query={(before, n) => { let x = db.from('posts').select(POST).or([`model.ilike."${like}"`, `caption.ilike."${like}"`, hit.length && `brand.in.(${hit.map((b) => b.slug)})`].filter(Boolean).join(',')).order('created_at', { ascending: false }).limit(n); if (before) x = x.lt('created_at', before); return get<Post[]>(x); }} />
    </>}
    {s.length < 2 && <>
      <div className="head"><nav className="chips" aria-label="Marques">{[...brands].filter((b) => b.posts).sort((a, b) => b.posts - a.posts).slice(0, 12).map((b) => <A key={b.slug} href={`/salons/${b.slug}`}>{b.name}</A>)}</nav><div className="tabs" role="group" aria-label="Trier">{([['new', 'Récentes'], ['top', 'Les plus aimées']] as [typeof sort, string][]).map(([k, l]) => <button key={k} type="button" aria-pressed={sort === k} onClick={() => setSort(k)}>{l}</button>)}</div></div>
      <Feed key={sort} k={sort} empty={<p>Aucune photo pour l’instant.</p>} query={async (before, n) => { let x = db.from('posts').select(POST); if (sort === 'top') { if (before) return []; return get<Post[]>(x.order('likes', { ascending: false }).order('created_at', { ascending: false }).limit(80)); } if (before) x = x.lt('created_at', before); return get<Post[]>(x.order('created_at', { ascending: false }).limit(n)); }} />
    </>}
  </div>;
}
