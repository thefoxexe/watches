// Plan du site des contenus publics : profils, publications et sujets. Un profil n'y est que s'il est public, garni, et si son membre le veut bien.
import { esc, listed, photo } from './page.js';
const DB = 'https://qgubcnffsmnbbdblgolf.supabase.co', KEY = 'sb_publishable_Umyy_kFI5R9EWSPGNOKpbw_f8XHjKnC', SITE = `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL || 'www.10-10.watch'}`;
const ask = async (q) => { const r = await fetch(`${DB}/rest/v1/${q}`, { headers: { apikey: KEY } }); if (!r.ok) throw new Error(`base ${r.status}`); return r.json(); };
export default async function membres(_, res) {
  try {
    const [who, own, threads, posts, ads] = await Promise.all([ask('profiles?select=id,handle,posts,bio,hidden,findable,created_at&hidden=is.false&findable=is.true&order=created_at.desc&limit=5000'), ask('watches?select=owner&limit=5000'), ask('threads?select=id,last_at&order=last_at.desc&limit=1000'), ask('posts?select=id,author,created_at,photo,more&order=created_at.desc&limit=1000'), ask('listings?select=id,created_at,photos&status=eq.active&order=created_at.desc&limit=5000')]);
    const has = new Set(own.map((w) => w.owner)), last = new Map(posts.map((x) => [x.author, x.created_at]).reverse()), people = who.filter((x) => listed(x) && (x.posts || x.bio || has.has(x.id))), quiet = new Set(who.map((x) => x.id)), url = (p, d, pics = []) => `<url><loc>${SITE}${p}</loc><lastmod>${d.slice(0, 10)}</lastmod>${pics.map((x) => `<image:image><image:loc>${esc(photo(x))}</image:loc></image:image>`).join('')}</url>`;
    res.setHeader('content-type', 'application/xml; charset=utf-8'); res.setHeader('cache-control', 'public, s-maxage=3600');
    res.status(200).send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${[...people.map((x) => url(`/m/${x.handle}`, last.get(x.id) ?? x.created_at, posts.filter((p) => p.author === x.id).slice(0, 24).map((p) => p.photo))), ...ads.map((x) => url(`/marketplace/annonce/${x.id}`, x.created_at, x.photos.map((y) => y.p))), ...threads.map((t) => url(`/sujet/${t.id}`, t.last_at)), ...posts.filter((p) => quiet.has(p.author)).map((p) => url(`/photo/${p.id}`, p.created_at, [p.photo, ...p.more.map((x) => x.p)]))].join('\n')}\n</urlset>\n`);
  } catch (e) { console.error(e); res.status(503).send(''); }
}
