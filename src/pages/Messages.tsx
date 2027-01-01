import { Fragment, useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { A, go, useApp, useData, useHead } from '../lib/app';
import { WHO, db, explain, get, house, type Who } from '../lib/db';
import { ask as rpc, direct, listen, tick, typing, write, type Dm, type Talk } from '../lib/dm';
import { locale, tr } from '../lib/i18n';
import { offer } from '../lib/keep';
import { ago, shrink } from '../lib/util';
import { dealing } from '../lib/wary';
import { Words } from '../links';
import { At, Avatar, Icon, Missing, Report, Wait } from '../ui';

const UUID = /^[0-9a-f-]{36}$/;
const brief = (t: Talk, me: string) => (!t.last ? '' : t.last.gone ? tr('Message retiré') : `${t.last.author === me ? `${tr('Vous :')} ` : ''}${t.last.kind === 'photo' ? tr('Photo') : t.last.body}`);
const Line = ({ t, at, me }: { t: Talk; at: string; me: string }) => <li data-new={t.fresh > 0}><A href={`/messages/${t.id}`} aria-current={at === t.id ? 'page' : undefined}><span className="face-d" data-here={t.here}><Avatar who={t.who} size={52} /></span><span><b><At who={t.who} /></b><small>{brief(t, me)}</small></span><time>{t.last_at && ago(t.last_at)}</time>{t.fresh > 0 && <i aria-label={tr('Non lu')} />}</A></li>;

/** La liste à gauche, la conversation à droite. Sur téléphone, l'une ou l'autre. */
export function Messages({ id }: { id: string }) {
  const { me } = useApp(), [as, setAs] = useState<Who>(), asks = id === 'demandes', slot = id.startsWith('compte-') ? id.slice(7) : '', open = !!id && !asks && !slot;
  const desk = useData(async () => (me?.team ? get<(Who & { fresh: number })[]>(db.rpc('dm_desk')) : []), [me?.id]), pick = desk.data?.find((w) => w.handle === slot), on = slot ? pick : open ? as : undefined;
  const q = useData(async () => (slot && !pick ? undefined : get<Talk[]>(rpc('dm_list', {}, on?.id))), [on?.id, slot]), again = async () => { await Promise.all([q.load(), desk.load()]); };
  useEffect(() => { if (!open) setAs(pick); }, [open, pick?.id]);
  useHead(`${tr('Messages')} | 10-10`, undefined, true);
  useEffect(() => { const off = listen(() => again()), t = setInterval(() => { if (!document.hidden && !direct()) again(); }, 8000); return () => { off(); clearInterval(t); }; }, [q.load, desk.load]); // eslint-disable-line
  if (!me) return null; if ((open && !UUID.test(id)) || (slot && desk.data && !pick)) return <Missing what={tr('Cette conversation')} />;
  const all = q.data ?? [], wait = all.filter((t) => t.asked), list = asks ? wait : all.filter((t) => !t.asked);
  return <div className="dm" data-open={open}>
    <section className="list-d"><header>{on && <A className="round" href="/messages" aria-label={tr('Messages')}><Icon n="left" /></A>}<h1>{on ? `@${on.handle}` : tr('Messages')}</h1></header>
      {!on && <nav className="tabs-d"><A href="/messages" aria-current={!asks ? 'page' : undefined}>{tr('Messages')}</A><A href="/messages/demandes" aria-current={asks ? 'page' : undefined}>{tr('Demandes')}{wait.length > 0 && <b>{wait.length}</b>}</A></nav>}
      {asks ? <p className="mut">{tr('Ces membres ne font pas partie de vos abonnements. Ils ne savent pas que vous avez lu leur message tant que vous n’avez pas accepté.')}</p> : on ? <p className="mut">Vous répondez au nom de ce compte.</p> : <Find all={all} />}
      {!asks && !on && !!desk.data?.length && <nav className="desk-d" aria-label="Mes comptes">{desk.data.map((w) => <A key={w.id} href={`/messages/compte-${w.handle}`}><Avatar who={w} size={44} /><span>{w.handle}</span>{w.fresh > 0 && <i aria-label={tr('Non lu')}>{w.fresh}</i>}</A>)}</nav>}
      {!q.data ? <Wait slim error={q.error} /> : <>{list.length ? <ul className="rows-d">{list.map((t) => <Line key={t.id} t={t} at={id} me={on?.id ?? me.id} />)}</ul> : <div className="empty none-d"><Icon n="send" /><h2>{asks ? tr('Aucune demande') : tr('Écrivez votre premier message')}</h2>{!asks && <p>{tr('Cherchez un membre ci-dessus, ou ouvrez son profil et touchez Message.')}</p>}</div>}</>}</section>
    {open ? <Thread key={id} id={id} changed={again} as={as} setAs={setAs} desk={desk.data} /> : <section className="void-d"><Icon n="send" /><p>{tr('Choisissez une conversation.')}</p></section>}</div>;
}
function Find({ all }: { all: Talk[] }) {
  const { me, attempt, has } = useApp(), [s, setS] = useState(''), [got, setGot] = useState<Who[]>(), k = s.trim().replace(/^@/, '').replace(/[^\p{L}\d _-]/gu, '');
  useEffect(() => { if (k.length < 2) { setGot(undefined); return; } let live = true; const t = setTimeout(() => get<Who[]>(db.from('profiles').select(WHO).or(`handle.ilike.%${k}%,name.ilike.%${k}%`).limit(20)).then((r) => { if (live) setGot(r.filter((w) => w.id !== me!.id && !has('blocks', w.id)).slice(0, 8)); }, () => {}), 220); return () => { live = false; clearTimeout(t); }; }, [k]); // eslint-disable-line
  return <div className="find-d"><label><Icon n="find" /><input id="d-find" type="search" value={s} onChange={(e) => setS(e.target.value)} placeholder={tr('Rechercher un membre')} aria-label={tr('Rechercher un membre')} autoComplete="off" /></label>
    {got && <ul className="rows-d">{got.map((w) => <li key={w.id}><button type="button" onClick={() => attempt(async () => { await write(w.id); setS(''); })}><Avatar who={w} size={52} /><span><b><At who={w} /></b><small>{all.some((t) => t.who.id === w.id) ? tr('Reprendre la conversation') : w.name !== w.handle ? w.name : tr('Écrire')}</small></span></button></li>)}{!got.length && <li className="mut">{tr('Aucun membre à ce nom.')}</li>}</ul>}</div>;
}
type Local = Dm & { state?: 'part' | 'rate'; file?: Blob };
const day = (iso: string) => { const d = new Date(iso), n = new Date(), gap = Math.round((new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime() - new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()) / 864e5); return gap < 1 ? tr('Aujourd’hui') : gap === 1 ? tr('Hier') : d.toLocaleDateString(locale(), { weekday: gap < 7 ? 'long' : undefined, day: 'numeric', month: 'long', year: gap > 300 ? 'numeric' : undefined }); };
const hour = (iso: string) => new Date(iso).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' });
const DM = 'id,author,kind,body,heart,gone,created_at', PAGE = 60;
function Thread({ id, changed, as, setAs, desk }: { id: string; changed: () => void; as?: Who; setAs: (w?: Who) => void; desk?: Who[] }) {
  const app = useApp(), me = as ?? app.me, { attempt, toast, has, toggle } = app, [far, setFar] = useState(PAGE), [mine, setMine] = useState<Local[]>([]), [text, setText] = useState(''), [pick, setPick] = useState(''), [him, setHim] = useState(false), [big, setBig] = useState(''), [hush, setHush] = useState(false);
  const urls = useRef(new Map<string, string>()), log = useRef<HTMLDivElement>(null), low = useRef(true), line = useRef<ReturnType<typeof typing>>(undefined), menu = useRef<HTMLDialogElement>(null), view = useRef<HTMLDialogElement>(null), box = useRef<HTMLTextAreaElement>(null);
  const q = useData(async () => {
    if (!as && app.me?.team && !(await get<Talk | null>(db.rpc('dm_one', { c: id })))) { const o = await get<string | null>(db.rpc('dm_whose', { c: id })), w = o && (desk?.find((y) => y.id === o) ?? await get<Who | null>(db.from('profiles').select(WHO).eq('id', o).maybeSingle())); if (w) { setAs(w); return undefined; } }
    const [t, m] = await Promise.all([get<Talk | null>(rpc('dm_one', { c: id }, as?.id)), get<Dm[]>(db.from('dm_messages').select(DM).eq('chat', id).order('created_at', { ascending: false }).limit(far))]); if (!t) return null;
    const need = m.filter((x) => x.kind === 'photo' && !x.gone && !urls.current.has(x.id)); // une photo qu'on vient d'envoyer a déjà son image
    if (need.length) { const r = (await db.storage.from('messages').createSignedUrls(need.map((x) => x.body), 86400)).data ?? []; for (const x of need) { const u = r.find((s) => s.path === x.body)?.signedUrl; if (u) urls.current.set(x.id, u); } }
    setMine((l) => l.filter((x) => !m.some((y) => y.id === x.id)));
    if (!document.hidden) rpc('dm_seen', { c: id }, as?.id).then(() => { if (t.fresh) { tick(); changed(); } }); // lu, et toujours là : pas d'alerte sur le téléphone
    return { t, list: m.reverse() };
  }, [id, far, as?.id]);
  useEffect(() => { const off = listen((c) => { if (!c || c === id) q.load(); }); let n = 0; const t = setInterval(() => { if (!document.hidden && (!direct() || ++n % 4 === 0)) q.load(); }, 4000); return () => { off(); clearInterval(t); }; }, [q.load, id]);
  const ok = !!q.data?.t.ok; useEffect(() => { if (!ok) return; line.current = typing(id, me!.id, setHim); return () => { line.current?.stop(); line.current = undefined; }; }, [id, ok, as?.id]); // eslint-disable-line
  const list: Local[] = q.data ? [...q.data.list, ...mine] : [], tail = list.at(-1)?.id, stick = () => { const e = log.current; if (e && low.current) e.scrollTop = e.scrollHeight; };
  useLayoutEffect(stick, [tail, him, q.data?.list.length]); useEffect(() => { if (list.at(-1)?.author !== me!.id) setHim(false); }, [tail]); // eslint-disable-line
  // Clavier du téléphone ouvert : la conversation occupe juste la place qui reste au-dessus.
  const [room, setRoom] = useState<{ top: number; height: number }>();
  useEffect(() => { const v = window.visualViewport; if (!v || !matchMedia('(pointer: coarse)').matches) return; const f = () => setRoom(v.scale === 1 && innerHeight - v.height > 120 ? { top: v.offsetTop, height: v.height } : undefined); v.addEventListener('resize', f); v.addEventListener('scroll', f); return () => { v.removeEventListener('resize', f); v.removeEventListener('scroll', f); }; }, []);
  useLayoutEffect(stick, [room?.height]);
  useLayoutEffect(() => { const b = box.current; if (b) { b.style.height = 'auto'; b.style.height = `${Math.min(b.scrollHeight, 132)}px`; } }, [text]);
  if (q.data === undefined) return <section className="talk-d"><Wait slim error={q.error} /></section>; if (!q.data) return <section className="talk-d"><Missing what={tr('Cette conversation')} /></section>;
  const { t } = q.data, o = t.who, ask = t.asked, first = !t.ok && !ask, sent = list.filter((x) => x.author === me!.id).length, full = first && sent >= 3, fresh = Date.now() - Date.parse(t.since) < 14 * 864e5;
  const push = async (x: Local) => {
    low.current = true; setMine((l) => [...l.filter((y) => y.id !== x.id), { ...x, state: 'part' }]);
    try { if (x.file) { const up = await db.storage.from('messages').upload(x.body, x.file, { contentType: 'image/jpeg', upsert: false }); if (up.error && !/exist/i.test(up.error.message)) throw new Error(tr('La photo n’a pas pu être envoyée.')); }
      const { error } = await rpc('dm_say', { c: id, m: x.id, what: x.body, pic: x.kind === 'photo' }, as?.id); if (error) throw new Error(explain(error)); await q.load(); changed(); offer('mot');
    } catch (e) { toast((e as Error).message); setMine((l) => l.map((y) => (y.id === x.id ? { ...y, state: 'rate' } : y))); }
  };
  const make = (kind: Dm['kind'], body: string, file?: Blob): Local => ({ id: crypto.randomUUID(), author: me!.id, kind, body, heart: false, gone: false, created_at: new Date().toISOString(), file });
  const say = (e?: FormEvent) => { e?.preventDefault(); const b = text.trim(); if (!b) return; setText(''); line.current?.say(false); push(make('mot', b)); box.current?.focus(); };
  const pic = (f?: File) => f && attempt(async () => { const s = await shrink(f, 1600), x = make('photo', '', s.blob); x.body = `${me!.id}/${id}_${x.id}.jpg`; urls.current.set(x.id, URL.createObjectURL(s.blob)); push(x); });
  const heart = (x: Dm) => { if (x.author === me!.id || x.gone || !t.ok) return; q.set((d) => d && { ...d, list: d.list.map((y) => (y.id === x.id ? { ...y, heart: !x.heart } : y)) }); setPick(''); attempt(() => get(rpc('dm_heart', { m: x.id, yes: !x.heart }, as?.id))); };
  const pull = (x: Dm) => { setPick(''); attempt(async () => { await get(rpc('dm_remove', { m: x.id }, as?.id)); if (x.kind === 'photo') await db.storage.from('messages').remove([x.body]); await q.load(); changed(); }); };
  const answer = (yes: boolean) => attempt(async () => { await get(db.rpc('dm_accept', { c: id, yes })); changed(); tick(); if (yes) await q.load(); else go('/messages', true); });
  const sale = hush ? undefined : list.filter((x) => x.kind === 'mot' && !x.gone && dealing(x.body)).at(-1)?.id, last = list.filter((x) => x.author === me!.id && !x.gone && !x.state).at(-1), read = !!last && !!t.seen && t.seen >= last.created_at && list.at(-1)?.id === last.id;
  return <section className="talk-d" data-as={!!as} data-keys={!!room} style={room && { top: room.top, height: room.height }}>
    <header><A className="round" href={as ? `/messages/compte-${as.handle}` : ask ? '/messages/demandes' : '/messages'} aria-label={tr('Messages')}><Icon n="left" /></A><A className="who-d" href={`/m/${o.handle}`}><span className="face-d" data-here={t.here}><Avatar who={o} size={40} /></span><span><b><At who={o} /></b><small>{him ? tr('écrit…') : t.here ? tr('En ligne') : fresh ? tr('Inscrit {0}', ago(t.since)) : o.name !== o.handle ? o.name : ''}</small></span></A>
      <button type="button" className="round" aria-label={tr('Options')} onClick={() => menu.current?.showModal()}><Icon n="dots" /></button></header>
    {as && <p className="as-d" role="status"><Avatar who={as} size={28} /><span>Ici, vous êtes <b>{as.name !== as.handle ? `${as.name} (@${as.handle})` : `@${as.handle}`}</b></span></p>}
    <div className="log-d" ref={log} role="log" aria-label={tr('Conversation avec @{0}', o.handle)} onScroll={(e) => { const c = e.currentTarget; low.current = c.scrollHeight - c.scrollTop - c.clientHeight < 90; }}>
      {q.data.list.length >= far ? <button type="button" className="text more-d" onClick={() => { low.current = false; setFar(far + PAGE); }}>{tr('Messages précédents')}</button> : <A className="top-d" href={`/m/${o.handle}`}><Avatar who={o} size={84} /><b><At who={o} /></b><small>{tr('Voir le profil')}</small></A>}
      {list.map((x, i) => { const me1 = x.author === me!.id, p = list[i - 1], nx = list[i + 1], split = !p || day(p.created_at) !== day(x.created_at), near = (y?: Local) => !!y && y.author === x.author && Math.abs(Date.parse(y.created_at) - Date.parse(x.created_at)) < 3e5 && day(y.created_at) === day(x.created_at), src = urls.current.get(x.id);
        return <Fragment key={x.id}>{split && <p className="day-d">{day(x.created_at)}</p>}
          <div className="msg-d" data-mine={me1} data-kind={x.gone ? 'gone' : x.kind} data-up={near(p)} data-down={near(nx)} data-state={x.state}>
            <div className="bub-d" onClick={() => !x.gone && setPick(pick === x.id ? '' : x.id)} onDoubleClick={() => heart(x)}>{x.gone ? tr('Message retiré') : x.kind === 'photo' ? <button type="button" className="pic-d" onClick={(e) => { e.stopPropagation(); if (src) { setBig(src); view.current?.showModal(); } }}>{src && <img src={src} alt={tr('Photo envoyée dans la conversation')} onLoad={stick} />}</button> : <Words t={x.body} chat={id} />}{x.heart && <span className="love-d" aria-label={tr('J’aime')}><Icon n="heart" fill /></span>}</div>
            {x.state === 'rate' ? <p className="act-d"><button type="button" onClick={() => push(x)}>{tr('Non envoyé. Réessayer')}</button></p> : pick === x.id && !x.state ? <p className="act-d"><time>{hour(x.created_at)}</time>{!me1 && t.ok && <button type="button" onClick={() => heart(x)}>{x.heart ? tr('Je n’aime plus') : tr('J’aime')}</button>}{x.kind === 'mot' && <button type="button" onClick={() => { navigator.clipboard?.writeText(x.body).then(() => toast(tr('Copié.')), () => {}); setPick(''); }}>{tr('Copier')}</button>}{me1 && <button type="button" onClick={() => pull(x)}>{tr('Retirer')}</button>}</p> : null}
          </div>
          {x.id === sale && <aside className="sale-d"><h2>{tr('Vous parlez d’une vente ?')}</h2><p>{tr('Passez par 10-10 : l’argent reste bloqué jusqu’à ce que la montre soit arrivée. Ailleurs, vous n’êtes pas protégé.')}</p><A className="btn" href="/marketplace">{tr('Continuer sur la marketplace')}</A><button type="button" className="text" onClick={() => setHush(true)}>{tr('Masquer')}</button></aside>}</Fragment>; })}
      {read && <p className="read-d">{tr('Vu')}</p>}{him && <div className="msg-d" role="status" aria-label={tr('@{0} écrit…', o.handle)}><div className="bub-d dots"><i /><i /><i /></div></div>}</div>
    {t.shut ? <footer className="stop-d"><p className="mut">{has('blocks', o.id) ? tr('Vous avez masqué ce membre.') : tr('Ce membre ne reçoit pas vos messages.')}</p></footer>
    : ask ? <footer className="stop-d"><p>{tr('@{0} veut vous écrire.', o.handle)}</p><div className="row"><button type="button" className="btn" onClick={() => answer(true)}>{tr('Accepter')}</button><button type="button" className="btn line" onClick={() => answer(false)}>{tr('Supprimer')}</button></div><p className="row"><button type="button" className="text" onClick={async () => { if (!has('blocks', o.id)) await toggle('blocks', o.id); await answer(false); }}>{tr('Masquer ce membre')}</button><Report kind="dm" id={id} path="/moderation" /></p></footer>
    : full ? <footer className="stop-d"><p className="mut">{tr('Votre demande est envoyée. Vous pourrez continuer dès que @{0} aura accepté.', o.handle)}</p></footer>
    : <footer>{first && <p className="mut">{tr('@{0} ne vous suit pas encore : votre message arrivera dans ses demandes.', o.handle)}</p>}<form onSubmit={say}>{!first && <label className="round" aria-label={tr('Envoyer une photo')}><Icon n="camera" /><input type="file" accept="image/*" className="hid" onChange={(e) => { pic(e.target.files?.[0]); e.target.value = ''; }} /></label>}
      <textarea id="d-say" ref={box} rows={1} value={text} maxLength={2000} placeholder={as ? `Écrire comme ${as.name}` : tr('Votre message')} aria-label={tr('Votre message')} enterKeyHint="send" onChange={(e) => { setText(e.target.value); line.current?.say(!!e.target.value); }} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); say(); } }} /><button className="round send-d" disabled={!text.trim()} aria-label={tr('Envoyer')}><Icon n="send" /></button></form></footer>}
    <dialog ref={menu} className="sheet-l" aria-label={tr('Options')} onClick={(e) => { if (e.target === menu.current) menu.current.close(); }}><div><A className="btn line" href={`/m/${o.handle}`} onClick={() => menu.current?.close()}>{tr('Voir le profil')}</A>{!as && <button type="button" className="btn line" onClick={async () => { menu.current?.close(); await toggle('blocks', o.id); await q.load(); changed(); }}>{has('blocks', o.id) ? tr('Ne plus masquer') : tr('Masquer ce membre')}</button>}<p className="tell-l"><Report kind="dm" id={id} path="/moderation" label={tr('Signaler la conversation')} /></p><p className="mut">{as || house(o.id) ? tr('Si vous signalez, l’équipe voit les derniers messages de cette conversation.') : tr('L’équipe ne lit pas vos messages. Si vous signalez, elle voit les derniers de cette conversation.')}</p><button type="button" className="text" onClick={() => menu.current?.close()}>{tr('Fermer')}</button></div></dialog>
    <dialog ref={view} className="view-d" aria-label={tr('Photo')} onClick={() => view.current?.close()} onClose={() => setBig('')}>{big && <img src={big} alt={tr('Photo envoyée dans la conversation')} />}</dialog></section>;
}
/** Pour l'équipe : ce qu'une conversation signalée disait au moment du signalement. */
export function Told({ id }: { id: string }) {
  const [l, setL] = useState<{ id: string; by: string; kind: string; body: string; gone: boolean; created_at: string }[]>(), { attempt } = useApp(), [pics, setPics] = useState<Record<string, string>>({});
  const open = () => attempt(async () => { const r = await get<NonNullable<typeof l>>(db.rpc('dm_told', { r: id })), need = r.filter((x) => x.kind === 'photo' && !x.gone).map((x) => x.body); if (need.length) setPics(Object.fromEntries(((await db.storage.from('messages').createSignedUrls(need, 3600)).data ?? []).map((s) => [s.path, s.signedUrl]))); setL(r); });
  return l ? <ol className="told-d">{l.map((x) => <li key={x.id}><b>@{x.by}</b> {x.gone ? <i>message retiré</i> : x.kind === 'photo' ? <img src={pics[x.body]} alt="" /> : x.body}<time>{ago(x.created_at)}</time></li>)}</ol> : <button type="button" className="btn line" onClick={open}>Lire la conversation</button>;
}
