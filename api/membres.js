// Plan du site des contenus publics : publications et sujets.
const DB = 'https://qgubcnffsmnbbdblgolf.supabase.co', KEY = 'sb_publishable_Umyy_kFI5R9EWSPGNOKpbw_f8XHjKnC', SITE = `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL || 'watches-two-ebon.vercel.app'}`;
const ask = async (q) => { const r = await fetch(`${DB}/rest/v1/${q}`, { headers: { apikey: KEY } }); if (!r.ok) throw new Error(`base ${r.status}`); return r.json(); };
export default async function membres(_, res) {
  try {
    const [threads, posts] = await Promise.all([ask('threads?select=id,last_at&order=last_at.desc&limit=1000'), ask('posts?select=id,created_at&order=created_at.desc&limit=1000')]);
    const url = (p, d) => `<url><loc>${SITE}${p}</loc><lastmod>${d.slice(0, 10)}</lastmod></url>`;
    res.setHeader('content-type', 'application/xml; charset=utf-8'); res.setHeader('cache-control', 'public, s-maxage=3600');
    res.status(200).send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[...threads.map((t) => url(`/sujet/${t.id}`, t.last_at)), ...posts.map((p) => url(`/photo/${p.id}`, p.created_at))].join('\n')}\n</urlset>\n`);
  } catch (e) { console.error(e); res.status(503).send(''); }
}
