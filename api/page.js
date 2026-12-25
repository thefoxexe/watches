// Une publication, un sujet, un membre ou une montre : la même page, avec son titre, son texte et sa photo, pour Google et les aperçus de partage.
const { VITE_SUPABASE_URL: DB, VITE_SUPABASE_KEY: KEY } = { VITE_SUPABASE_URL: 'https://qgubcnffsmnbbdblgolf.supabase.co', VITE_SUPABASE_KEY: 'sb_publishable_Umyy_kFI5R9EWSPGNOKpbw_f8XHjKnC' }; // valeurs publiques
const SITE = `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL || 'www.10-10.watch'}`, UUID = /^[0-9a-f-]{36}$/, HANDLE = /^[a-z0-9-]{3,20}$/;
export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const cut = (s, n = 155) => { const t = String(s).replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1).replace(/\s\S*$/, '') + '…' : t; };
const photo = (p) => (p ? (/^(site|montres)\//.test(p) ? `${SITE}/photos/${p}` : `${DB}/storage/v1/object/public/photos/${p.split('/').map(encodeURIComponent).join('/')}`) : `${SITE}/photos/site/partage.jpg`);
const ask = async (q) => { const r = await fetch(`${DB}/rest/v1/${q}`, { headers: { apikey: KEY }, signal: AbortSignal.timeout(4000) }); if (!r.ok) throw new Error(`base ${r.status}`); return r.json(); };
const p = (s) => (s ? `<p>${esc(s)}</p>` : '');
export async function describe(kind, id) {
  if (kind === 'photo' && UUID.test(id)) {
    const [x] = await ask(`posts?id=eq.${id}&select=photo,model,caption,created_at,brand,marque:brands!brand(name),author:profiles!author(handle),comments:comments!post(body,author:profiles!author(handle))&comments.limit=20`); if (!x) return null;
    const t = x.brand === 'horlogerie' && !x.model ? 'Montre' : [x.marque.name, x.model].filter(Boolean).join(' ');
    return { title: `${t}, photo de @${x.author.handle} | 10-10`, text: cut(x.caption || `La ${t} de @${x.author.handle} sur 10-10, le réseau des passionnés de montres.`), image: photo(x.photo), html: `<h1>${esc(t)}</h1><p>Par <a href="/m/${esc(x.author.handle)}">@${esc(x.author.handle)}</a></p><img src="${esc(photo(x.photo))}" alt="${esc(t)}">${p(x.caption)}${x.comments.map((c) => p(`@${c.author.handle} : ${c.body}`)).join('')}<p><a href="/salons/${esc(x.brand)}">${esc(x.marque.name)}</a></p>` };
  }
  if (kind === 'sujet' && UUID.test(id)) {
    const [x] = await ask(`threads?id=eq.${id}&select=title,body,photo,brand,created_at,replies,marque:brands!brand(name),author:profiles!author(handle),list:replies!thread(body,created_at,author:profiles!author(handle))&list.order=created_at&list.limit=50`); if (!x) return null;
    const who = (h) => ({ '@type': 'Person', name: `@${h}`, url: `${SITE}/m/${h}` });
    return { title: `${x.title} | ${x.marque.name} | 10-10`, text: cut(x.body || `${x.title} : ${x.replies} réponses dans le salon ${x.marque.name}.`), image: photo(x.photo), html: `<p><a href="/salons/${esc(x.brand)}">${esc(x.marque.name)}</a></p><h1>${esc(x.title)}</h1><p>Par @${esc(x.author.handle)}</p>${p(x.body)}${x.list.map((r) => `<div><b>@${esc(r.author.handle)}</b>${p(r.body)}</div>`).join('')}`,
      ld: { '@type': 'DiscussionForumPosting', headline: x.title, text: x.body || x.title, datePublished: x.created_at, author: who(x.author.handle), url: `${SITE}/sujet/${id}`, comment: x.list.map((r) => ({ '@type': 'Comment', text: r.body, datePublished: r.created_at, author: who(r.author.handle) })) } };
  }
  if (kind === 'm' && HANDLE.test(id)) {
    const [x] = await ask(`profiles?handle=eq.${id}&select=*`); if (!x) return null; const shots = x.hidden ? [] : await ask(`posts?author=eq.${x.id}&select=id,photo,model,caption,marque:brands!brand(name)&order=created_at.desc&limit=24`);
    return { title: `@${x.handle} | 10-10`, text: cut(x.bio || `Les montres de @${x.handle} sur 10-10.`), image: photo(x.avatar || shots[0]?.photo), html: `<h1>@${esc(x.handle)}</h1>${p(x.bio)}${shots.length ? `<h2>Ses montres</h2><ul>${shots.map((s) => `<li><a href="/photo/${s.id}">${esc([s.marque.name, s.model].filter(Boolean).join(' '))}</a>${p(s.caption)}</li>`).join('')}</ul>` : ''}`, ld: { '@type': 'ProfilePage', mainEntity: { '@type': 'Person', name: `@${x.handle}`, alternateName: x.handle, url: `${SITE}/m/${x.handle}` } }, noindex: !x.posts || !!x.hidden };
  }
  if (kind === 'montre' && UUID.test(id)) {
    const [x] = await ask(`watches?id=eq.${id}&select=model,ref,note,photos,brand,marque:brands!brand(name),who:profiles!owner(handle)`); if (!x) return null; const t = `${x.marque.name} ${x.model}`;
    return { title: `${t}${x.ref ? ` ${x.ref}` : ''} de @${x.who.handle} | 10-10`, text: cut(x.note || `Dans la collection de @${x.who.handle}.`), image: photo(x.photos[0]?.p), html: `<h1>${esc(t)}</h1>${p(x.ref)}${p(x.note)}`, noindex: true };
  }
  if (kind === 'salons' && /^[a-z0-9-]{1,60}$/.test(id)) { // une marque ajoutée après la mise en ligne
    const [x] = await ask(`brands?slug=eq.${id}&select=name`); if (!x) return null;
    return { title: `${x.name} : photos et avis de passionnés | 10-10`, text: `Le salon ${x.name} : photos des membres, discussions et références.`, image: photo(), html: `<h1>${esc(x.name)}</h1><p>Le salon ${esc(x.name)} : photos des membres, discussions et références.</p>` };
  }
  return null;
}
export function fill(shell, x, url) {
  const head = x ? `<title>${esc(x.title)}</title><meta name="description" content="${esc(x.text)}"><link rel="canonical" href="${SITE}${esc(url)}">${x.noindex ? '<meta name="robots" content="noindex">' : ''}
<meta property="og:site_name" content="10-10"><meta property="og:type" content="article"><meta property="og:url" content="${SITE}${esc(url)}"><meta property="og:title" content="${esc(x.title)}"><meta property="og:description" content="${esc(x.text)}"><meta property="og:image" content="${esc(x.image)}"><meta name="twitter:card" content="summary_large_image">${x.ld ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', ...x.ld }).replace(/</g, '\\u003c')}</script>` : ''}` : '<title>Page introuvable | 10-10</title><meta name="robots" content="noindex">';
  return shell.replace('<meta name="robots" content="noindex"><!--/tete-->', '<!--/tete-->').replace(/<!--tete-->[\s\S]*?<!--\/tete-->/, () => head).replace('<div id="root"></div>', () => `<div id="root">${x ? `<main class="wrap page prose plain">${x.html}</main>` : ''}</div>`).replace(/<link rel="preload"[^>]*>/g, '').replace('<div class="open" aria-hidden="true"><i></i></div>', '');
}
let shell;
export default async function page(req, res) {
  const { kind = '', id = '' } = req.query;
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL && process.env.VERCEL_ENV === 'production' ? process.env.VERCEL_PROJECT_PRODUCTION_URL : req.headers.host;
  for (let i = 0; i < 3 && !shell; i++) shell = await fetch(`https://${host}/app.html`, { signal: AbortSignal.timeout(3000) }).then((r) => (r.ok ? r.text() : undefined)).catch(() => undefined);
  if (!shell) { res.setHeader('content-type', 'text/html; charset=utf-8'); res.setHeader('cache-control', 'no-store'); res.setHeader('retry-after', '2'); return res.status(503).send('<!doctype html><meta http-equiv="refresh" content="2"><title>10-10</title><body style="background:#0a0908">'); } // pendant une mise en ligne : on réessaie tout seul
  let x, code = 200, html = shell; // la base ne répond pas : le site s'ouvre quand même
  try { x = await describe(String(kind), String(id)); code = x ? 200 : 404; html = fill(shell, x, `/${kind}/${id}`); } catch (e) { console.error(e); }
  res.setHeader('content-type', 'text/html; charset=utf-8'); res.setHeader('cache-control', 'public, max-age=0, s-maxage=120, stale-while-revalidate=600'); res.status(code).send(html);
}
