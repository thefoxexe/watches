// Une publication, un sujet, un membre ou une montre : la même page, avec son titre, son texte et sa photo, pour Google et les aperçus de partage.
const { VITE_SUPABASE_URL: DB, VITE_SUPABASE_KEY: KEY } = { VITE_SUPABASE_URL: 'https://qgubcnffsmnbbdblgolf.supabase.co', VITE_SUPABASE_KEY: 'sb_publishable_Umyy_kFI5R9EWSPGNOKpbw_f8XHjKnC' }; // valeurs publiques
const SITE = `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL || 'www.10-10.watch'}`, UUID = /^[0-9a-f-]{36}$/, HANDLE = /^[a-z0-9-]{3,20}$/;
export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const cut = (s, n = 155) => { const t = String(s).replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1).replace(/\s\S*$/, '') + '…' : t; };
export const photo = (p) => (p ? (/^(site|montres)\//.test(p) ? `${SITE}/photos/${p}` : `${DB}/storage/v1/object/public/photos/${p.split('/').map(encodeURIComponent).join('/')}`) : `${SITE}/photos/site/partage.jpg`);
const ask = async (q) => { const r = await fetch(`${DB}/rest/v1/${q}`, { headers: { apikey: KEY }, signal: AbortSignal.timeout(4000) }); if (!r.ok) throw new Error(`base ${r.status}`); return r.json(); };
/** Le profil d'un membre dans les moteurs : public, avec quelque chose à montrer, et seulement s'il le veut. Les comptes animés par 10-10 n'y sont pas. */
const official = (id) => id === '00000000-0000-4000-8000-1000000000ff';
export const listed = (x) => !x.hidden && x.findable !== false && (official(x.id) || !String(x.id).startsWith('00000000-0000-4000-8000-10000000'));
const named = (x) => (x.name && x.name !== x.handle ? `${x.name} (@${x.handle})` : `@${x.handle}`);
const full = (b, m) => (m && m.toLowerCase().startsWith(`${b.toLowerCase()} `) ? m : [b, m].filter(Boolean).join(' '));
const p = (s) => (s ? `<p>${esc(s)}</p>` : '');
const WANT = 'id,model,ref,budget,currency,body,status,brand,marque:brands!brand(name),member:profiles!member(handle)', sought = (x) => { const t = full(x.marque.name, x.model); return x.ref && !t.includes(x.ref) ? `${t} ${x.ref}` : t; };
export async function describe(kind, id) {
  if (kind === 'photo' && UUID.test(id)) {
    const [x] = await ask(`posts?id=eq.${id}&select=photo,more,model,caption,created_at,brand,marque:brands!brand(name),author:profiles!author(id,handle,name,hidden,findable),comments:comments!post(body,author:profiles!author(handle))&comments.limit=20`); if (!x) return null;
    const t = x.brand === 'horlogerie' && !x.model ? (official(x.author.id) ? cut(x.caption, 60) || 'Annonce' : 'Montre') : full(x.marque.name, x.model);
    return { title: `${t}, photo de @${x.author.handle} | 10-10`, text: cut(x.caption || `La ${t} de @${x.author.handle} sur 10-10, le réseau des passionnés de montres.`), image: photo(x.photo), html: `<h1>${esc(t)}</h1><p>Par <a href="/m/${esc(x.author.handle)}">${esc(named(x.author))}</a></p><img src="${esc(photo(x.photo))}" alt="${esc(`${t}, photo de @${x.author.handle}`)}">${x.more.map((s, i) => `<img src="${esc(photo(s.p))}" alt="${esc(`${t}, photo ${i + 2} de @${x.author.handle}`)}" loading="lazy">`).join('')}${p(x.caption)}${x.comments.map((c) => p(`@${c.author.handle} : ${c.body}`)).join('')}<p><a href="/salons/${esc(x.brand)}">${esc(x.marque.name)}</a></p>`, noindex: x.author.findable === false,
      ld: { '@type': 'ImageObject', contentUrl: photo(x.photo), name: t, caption: x.caption || t, uploadDate: x.created_at, creditText: `@${x.author.handle}`, creator: { '@type': official(x.author.id) ? 'Organization' : 'Person', name: named(x.author), url: `${SITE}/m/${x.author.handle}` } } };
  }
  if (kind === 'sujet' && UUID.test(id)) {
    const [x] = await ask(`threads?id=eq.${id}&select=title,body,photo,brand,created_at,replies,marque:brands!brand(name),author:profiles!author(handle),list:replies!thread(body,created_at,author:profiles!author(handle))&list.order=created_at&list.limit=50`); if (!x) return null;
    const who = (h) => ({ '@type': 'Person', name: `@${h}`, url: `${SITE}/m/${h}` });
    return { title: `${x.title} | ${x.marque.name} | 10-10`, text: cut(x.body || `${x.title} : ${x.replies} réponses dans le salon ${x.marque.name}.`), image: photo(x.photo), html: `<p><a href="/salons/${esc(x.brand)}">${esc(x.marque.name)}</a></p><h1>${esc(x.title)}</h1><p>Par @${esc(x.author.handle)}</p>${p(x.body)}${x.list.map((r) => `<div><b>@${esc(r.author.handle)}</b>${p(r.body)}</div>`).join('')}`,
      ld: { '@type': 'DiscussionForumPosting', headline: x.title, text: x.body || x.title, datePublished: x.created_at, author: who(x.author.handle), url: `${SITE}/sujet/${id}`, comment: x.list.map((r) => ({ '@type': 'Comment', text: r.body, datePublished: r.created_at, author: who(r.author.handle) })) } };
  }
  if (kind === 'm' && HANDLE.test(id)) {
    const [x] = await ask(`profiles?handle=eq.${id}&select=*`); if (!x) return null;
    const [shots, own] = x.hidden ? [[], []] : await Promise.all([ask(`posts?author=eq.${x.id}&select=id,photo,model,caption,brand,marque:brands!brand(name)&order=created_at.desc&limit=24`), ask(`watches?owner=eq.${x.id}&select=model,ref,brand,marque:brands!brand(name)&order=created_at.desc&limit=60`)]);
    const t = (s) => (s.brand === 'horlogerie' && !s.model ? (official(x.id) ? cut(s.caption, 60) || 'Annonce' : 'Montre') : full(s.marque.name, s.model)), n = named(x), many = (k, w) => (k ? `${k} ${w}${k > 1 ? 's' : ''}` : ''), what = [many(x.posts, 'photo'), own.length && `${many(own.length, 'montre')} en collection`].filter(Boolean).join(' et '), which = [...new Set([...own, ...shots].map(t))].slice(0, 4).join(', ');
    const face = x.avatar ? photo(x.avatar) : '';
    return { title: `${n} | 10-10`, type: 'profile', text: cut(`${n}${x.city ? `, ${x.city}` : ''}, sur 10-10, le réseau social des passionnés de montres.${what ? ` ${what}${which ? ` : ${which}` : ''}.` : ''}${x.bio ? ` ${x.bio}` : ''}`, 200), image: photo(x.avatar || shots[0]?.photo),
      html: `<h1>${esc(n)}</h1>${face ? `<img src="${esc(face)}" alt="${esc(n)}" width="150" height="150">` : ''}${p([x.city, x.since && `passionné depuis ${x.since}`].filter(Boolean).join(', '))}${p(x.bio)}${p(what && `Sur 10-10 : ${what}.`)}${x.dream ? p(`Rêve de ${x.dream}`) : ''}${own.length ? `<h2>Sa collection</h2><ul>${own.map((w) => `<li><a href="/salons/${esc(w.brand)}">${esc(t(w))}</a>${w.ref ? ` ${esc(w.ref)}` : ''}</li>`).join('')}</ul>` : ''}${shots.length ? `<h2>Ses photos</h2><ul>${shots.map((s) => `<li><a href="/photo/${s.id}"><img src="${esc(photo(s.photo))}" alt="${esc(`${t(s)}, photo de ${n}`)}" width="300" height="300" loading="lazy">${esc(t(s))}</a>${p(s.caption)}</li>`).join('')}</ul>` : ''}`,
      ld: { '@type': 'ProfilePage', dateCreated: x.created_at, mainEntity: { '@type': official(x.id) ? 'Organization' : 'Person', name: x.name || x.handle, alternateName: [`@${x.handle}`, x.handle], identifier: x.handle, url: `${SITE}/m/${x.handle}`, ...(face ? { image: face } : {}), ...(x.bio ? { description: x.bio } : {}), interactionStatistic: [{ '@type': 'InteractionCounter', interactionType: 'https://schema.org/FollowAction', userInteractionCount: x.followers }], agentInteractionStatistic: { '@type': 'InteractionCounter', interactionType: 'https://schema.org/WriteAction', userInteractionCount: x.posts } } }, noindex: !listed(x) || !(x.posts || own.length || x.bio) };
  }
  if (kind === 'montre' && UUID.test(id)) {
    const [x] = await ask(`watches?id=eq.${id}&select=model,ref,note,photos,brand,marque:brands!brand(name),who:profiles!owner(handle)`); if (!x) return null; const t = full(x.marque.name, x.model);
    return { title: `${t}${x.ref ? ` ${x.ref}` : ''} de @${x.who.handle} | 10-10`, text: cut(x.note || `Dans la collection de @${x.who.handle}.`), image: photo(x.photos[0]?.p), html: `<h1>${esc(t)}</h1>${p(x.ref)}${p(x.note)}`, noindex: true };
  }
  if (kind === 'annonce' && UUID.test(id)) {
    const [x] = await ask(`listings?id=eq.${id}&select=model,ref,year,state,price,currency,body,place,photos,status,created_at,brand,marque:brands!brand(name),seller:profiles!seller(handle)`); if (!x) return null;
    const t = full(x.marque.name, x.model), sum = `${x.price.toLocaleString('fr-CH')} ${x.currency}`, state = { neuve: 'neuve', excellent: 'excellent état', 'tres-bon': 'très bon état', bon: 'bon état', 'a-reviser': 'à réviser' }[x.state], on = x.status === 'active';
    return { title: `${t}${x.ref && !t.includes(x.ref) ? ` ${x.ref}` : ''} ${x.state === 'neuve' ? 'à vendre' : 'd’occasion'}, ${sum} | 10-10`, text: cut(`${t}, ${[state, x.year, x.place].filter(Boolean).join(', ')}. ${x.body || 'À vendre entre passionnés sur 10-10.'}`), image: photo(x.photos[0].p), url: `/marketplace/annonce/${id}`, noindex: !on,
      html: `<p><a href="/marketplace">Marketplace</a> <a href="/marketplace/marque/${esc(x.brand)}">${esc(x.marque.name)} d’occasion</a></p><h1>${esc(t)}</h1><p><b>${esc(sum)}</b></p><p>${esc([state, x.year, x.ref, x.place].filter(Boolean).join(', '))}</p>${x.photos.map((s, i) => `<img src="${esc(photo(s.p))}" alt="${esc(`${t} à vendre, photo ${i + 1}`)}"${i ? ' loading="lazy"' : ''}>`).join('')}${p(x.body)}<p>Vendue par <a href="/m/${esc(x.seller.handle)}">@${esc(x.seller.handle)}</a></p><p><a href="/salons/${esc(x.brand)}">${esc(x.marque.name)}</a></p>`,
      ld: { '@type': 'Product', name: t, ...(x.ref && { mpn: x.ref }), brand: { '@type': 'Brand', name: x.marque.name }, image: x.photos.map((s) => photo(s.p)), description: x.body || t, offers: { '@type': 'Offer', price: x.price, priceCurrency: x.currency, availability: `https://schema.org/${on ? 'InStock' : 'SoldOut'}`, itemCondition: `https://schema.org/${x.state === 'neuve' ? 'NewCondition' : 'UsedCondition'}`, url: `${SITE}/marketplace/annonce/${id}`, seller: { '@type': 'Person', name: `@${x.seller.handle}` } } } };
  }
  if (kind === 'recherche' && UUID.test(id)) { // un membre cherche une montre précise
    const [x] = await ask(`wants?id=eq.${id}&select=${WANT}`); if (!x) return null;
    const t = sought(x), sum = `${x.budget.toLocaleString('fr-CH')} ${x.currency}`, on = x.status === 'active';
    return { title: `Recherche ${t}, jusqu’à ${sum} | 10-10`, text: cut(`Un passionné cherche une ${t}, budget ${sum}. ${x.body || 'Vous l’avez ? Écrivez-lui sur 10-10.'}`), image: photo(), url: `/marketplace/recherche/${id}`, noindex: !on,
      html: `<p><a href="/marketplace">Marketplace</a> <a href="/marketplace/recherches">Montres recherchées</a></p><h1>Recherche ${esc(t)}</h1><p><b>Budget : ${esc(sum)}</b></p>${p(x.body)}<p>Recherchée par <a href="/m/${esc(x.member.handle)}">@${esc(x.member.handle)}</a></p><p><a href="/marketplace/marque/${esc(x.brand)}">${esc(x.marque.name)} d’occasion</a> <a href="/salons/${esc(x.brand)}">${esc(x.marque.name)}</a></p>`,
      ld: { '@type': 'Demand', name: `Recherche ${t}`, url: `${SITE}/marketplace/recherche/${id}`, itemOffered: { '@type': 'Product', name: t, ...(x.ref && { mpn: x.ref }), brand: { '@type': 'Brand', name: x.marque.name } }, priceSpecification: { '@type': 'PriceSpecification', maxPrice: x.budget, priceCurrency: x.currency } } };
  }
  if (kind === 'recherches') {
    const list = await ask(`wants?status=eq.active&select=${WANT}&order=created_at.desc&limit=100`), n = list.length;
    return { title: 'Montres recherchées par des passionnés | 10-10', text: cut(`Les montres que les membres de 10-10 cherchent, avec leur budget.${n ? ` En ce moment : ${list.slice(0, 4).map(sought).join(', ')}.` : ' Vous en avez une ? Écrivez-leur.'}`), image: photo(), type: 'website', url: '/marketplace/recherches', noindex: !n,
      html: `<p><a href="/marketplace">Marketplace</a></p><h1>Montres recherchées par des passionnés</h1><ul>${list.map((x) => `<li><a href="/marketplace/recherche/${x.id}">${esc(sought(x))}</a>, jusqu’à ${esc(`${x.budget.toLocaleString('fr-CH')} ${x.currency}`)}</li>`).join('')}</ul>` };
  }
  if (kind === 'marque' && /^[a-z0-9-]{1,60}$/.test(id)) { // les montres d'une marque en vente : dans les moteurs dès qu'il y en a une
    const [[b], list] = await Promise.all([ask(`brands?slug=eq.${id}&select=name`), ask(`listings?brand=eq.${id}&status=eq.active&select=id,model,ref,year,price,currency,place,photos&order=created_at.desc&limit=60`)]); if (!b) return null;
    const n = list.length, one = (x) => `${b.name} ${x.model}${x.ref && !x.model.includes(x.ref) ? ` ${x.ref}` : ''}`;
    return { title: `${b.name} d’occasion entre passionnés${n ? `, ${n} en vente` : ''} | 10-10`, text: cut(`Montres ${b.name} d’occasion vendues par des passionnés, avec leur profil et leur collection.${n ? ` En ce moment : ${list.slice(0, 4).map((x) => x.model).join(', ')}.` : ''}`), image: photo(list[0]?.photos[0].p), type: 'website', url: `/marketplace/marque/${id}`, noindex: !n,
      html: `<p><a href="/marketplace">Marketplace</a></p><h1>${esc(b.name)} d’occasion</h1><ul>${list.map((x) => `<li><a href="/marketplace/annonce/${x.id}"><img src="${esc(photo(x.photos[0].p))}" alt="${esc(`${one(x)} d’occasion`)}" width="300" height="300" loading="lazy">${esc(one(x))}</a> ${esc([`${x.price.toLocaleString('fr-CH')} ${x.currency}`, x.year, x.place].filter(Boolean).join(', '))}</li>`).join('')}</ul><p><a href="/salons/${id}">${esc(b.name)} : histoire, modèles et photos</a></p>`,
      ld: { '@type': 'ItemList', itemListElement: list.map((x, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE}/marketplace/annonce/${x.id}`, name: one(x) })) } };
  }
  if (kind === 'salons' && /^[a-z0-9-]{1,60}$/.test(id)) { // une marque ajoutée après la mise en ligne
    const [x] = await ask(`brands?slug=eq.${id}&select=name`); if (!x) return null;
    return { title: `${x.name} : histoire, modèles et photos | 10-10`, text: `${x.name} sur 10-10 : les modèles et les photos des membres.`, image: photo(), html: `<h1>${esc(x.name)}</h1><p>${esc(x.name)} sur 10-10 : les modèles et les photos des membres.</p>` };
  }
  return null;
}
export function fill(shell, x, url) {
  const head = x ? `<title>${esc(x.title)}</title><meta name="description" content="${esc(x.text)}"><link rel="canonical" href="${SITE}${esc(url)}">${x.noindex ? '<meta name="robots" content="noindex">' : '<meta name="robots" content="index, follow, max-image-preview:large">'}
<meta property="og:site_name" content="10-10"><meta property="og:type" content="${x.type || 'article'}"><meta property="og:url" content="${SITE}${esc(url)}"><meta property="og:title" content="${esc(x.title)}"><meta property="og:description" content="${esc(x.text)}"><meta property="og:image" content="${esc(x.image)}"><meta name="twitter:card" content="summary_large_image">${x.ld ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', ...x.ld }).replace(/</g, '\\u003c')}</script>` : ''}` : '<title>Page introuvable | 10-10</title><meta name="robots" content="noindex">';
  return shell.replace('<meta name="robots" content="noindex"><!--/tete-->', '<!--/tete-->').replace(/<!--tete-->[\s\S]*?<!--\/tete-->/, () => head).replace('<div id="root"></div>', () => `<div id="root">${x ? `<main class="wrap page prose plain">${x.html}</main>` : ''}</div>`).replace(/<link rel="preload"[^>]*>/g, '').replace('<div class="open" aria-hidden="true"><i></i></div>', '');
}
let shell;
export default async function page(req, res) {
  const { kind = '', id = '' } = req.query;
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL && process.env.VERCEL_ENV === 'production' ? process.env.VERCEL_PROJECT_PRODUCTION_URL : req.headers.host;
  for (let i = 0; i < 3 && !shell; i++) shell = await fetch(`https://${host}/app.html`, { signal: AbortSignal.timeout(3000) }).then((r) => (r.ok ? r.text() : undefined)).catch(() => undefined);
  if (!shell) { res.setHeader('content-type', 'text/html; charset=utf-8'); res.setHeader('cache-control', 'no-store'); res.setHeader('retry-after', '2'); return res.status(503).send('<!doctype html><meta http-equiv="refresh" content="2"><title>10-10</title><body style="background:#0b0b0c">'); } // pendant une mise en ligne : on réessaie tout seul
  let x, code = 200, html = shell; // la base ne répond pas : le site s'ouvre quand même
  try { x = await describe(String(kind), String(id)); code = x ? 200 : 404; html = fill(shell, x, x?.url ?? `/${kind}/${id}`); } catch (e) { console.error(e); }
  res.setHeader('content-type', 'text/html; charset=utf-8'); res.setHeader('cache-control', 'public, max-age=0, s-maxage=120, stale-while-revalidate=600'); res.status(code).send(html);
}
