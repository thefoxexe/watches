/** À la construction : une vraie page HTML par article, par marque et par référence, plus le plan du site. Le site React prend ensuite le relais. */
import fs from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';
import { sorted } from './src/lib/journal';
import { cover, credit, under, pics, pictured, type Pic } from './src/lib/photos';
import { idOf, made, parse, type Model } from './src/lib/watches';

/** Vercel donne l'adresse de production : le jour où 10-10.watch est relié, tout suit. */
export const SITE = `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL || 'www.10-10.watch'}`;
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const read = (f: string) => fs.readFileSync(path.join(import.meta.dirname, f), 'utf8');

export function pages() {
  const all = parse(read('src/data/montres.txt'), read('src/data/lignes.txt')), sql = read('supabase/migrations/0002_depart.sql') + read('supabase/migrations/0007_marques.sql') + read('supabase/migrations/0014_marques_de_niche.sql'), names = new Map([...sql.matchAll(/\('([a-z0-9-]+)', '((?:[^']|'')+)'(?=\)|, false\))/g)].map((m) => [m[1], m[2].replace(/''/g, "'")]));
  const list = sorted(Object.fromEntries(fs.readdirSync(path.join(import.meta.dirname, 'src/journal')).map((f) => [f, read(`src/journal/${f}`)]))), out: Page[] = [], li = (h: string, t: string) => `<li><a href="${h}">${esc(t)}</a></li>`;
  const shots = pics(read('src/data/photos.txt')), shot = (p?: Pic, note = '') => (p ? `<figure><img src="${p.wide}" alt="${esc(p.label)}" width="1200" height="800"><figcaption>${note}${esc(p.label)}. ${esc(under(p))}</figcaption></figure>` : '');
  const next = (a: (typeof list)[number]) => { const l = list.filter((x) => x.hidden), i = l.indexOf(a); return [...l, ...l].slice(i + 1, i + 4); };
  const crumb = (...l: [string, string][]) => ({ '@type': 'BreadcrumbList', itemListElement: l.map(([name, u], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + u })) });
  const at = (m: Model) => `/modele/${m.brand}/${idOf(m)}`, full = (m: Model) => `${names.get(m.brand)} ${m.name}${m.ref && !m.name.includes(m.ref) ? ` ${m.ref}` : ''}`;
  const org = { '@type': 'Organization', name: '10-10', url: SITE + '/', logo: `${SITE}/marque/appli-512.png` };
  out.push({ url: '/', title: '10-10, le réseau social des passionnés de montres', text: 'Publiez vos montres, ajoutez votre collection, retrouvez les membres qui ont la même et discutez marque par marque. Gratuit, de Citizen à Patek Philippe.', ld: [{ '@type': 'WebSite', name: '10-10', url: SITE + '/', inLanguage: 'fr' }, org],
    html: `<h1>10-10, le réseau social des passionnés de montres</h1><p>Publiez vos montres, ajoutez votre collection et retrouvez les membres qui ont la même.</p><ul>${li('/salons', 'Discussions')}${li('/explorer', 'Explorer les photos')}${li('/journal', 'Le Journal')}${li('/compte/inscription', 'Créer un compte')}</ul>` });
  out.push({ url: '/journal', title: 'Le Journal : guides et histoires de montres | 10-10', text: 'Guides d’achat, références, entretien et histoires : le journal de 10-10, le réseau des passionnés de montres.', ld: [crumb(['10-10', '/'], ['Le Journal', '/journal'])], html: `<h1>Le Journal</h1><ul>${list.filter((a) => !a.hidden).map((a) => `${li(`/journal/${a.slug}`, a.title).slice(0, -5)}<p>${esc(a.summary)}</p></li>`).join('')}</ul>` });
  for (const a of list) out.push({ url: `/journal/${a.slug}`, title: `${a.title} | 10-10`, text: a.summary, image: a.image, date: a.date, type: 'article', html: `<article><h1>${esc(a.title)}</h1><p>${esc(a.summary)}</p>${shot(shots.find((p) => p.wide === a.image))}${a.html}</article>${a.hidden ? `<h2>À lire ensuite</h2><ul>${next(a).map((x) => li(`/journal/${x.slug}`, x.title)).join('')}</ul>` : ''}<p><a href="/journal">Tous les articles</a></p>`,
    ld: [{ '@type': 'Article', headline: a.title, description: a.summary, image: SITE + a.image, datePublished: a.date, inLanguage: 'fr', author: org, publisher: org, mainEntityOfPage: `${SITE}/journal/${a.slug}` }, crumb(['10-10', '/'], ['Le Journal', '/journal'], [a.title, `/journal/${a.slug}`])] });
  const brands = [...names.keys()].map((slug) => ({ slug, name: names.get(slug)!, list: all.filter((m) => m.brand === slug) })).sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  out.push({ url: '/salons', title: 'Discussions sur les montres, marque par marque | 10-10', text: 'Questions, avis et débats entre passionnés de montres, rangés par marque : Rolex, Citizen, Seiko, Omega, Casio, Tissot et des centaines d’autres.', html: `<h1>Discussions</h1><ul>${brands.map((b) => li(`/salons/${b.slug}`, b.name)).join('')}</ul>`, ld: [] });
  for (const b of brands) if (b.list.length) {
    const lines = [...new Set(b.list.map((m) => m.name))];
    out.push({ url: `/salons/${b.slug}`, title: `${b.name} : modèles, photos et avis de passionnés | 10-10`, image: cover(shots, b.slug)?.wide, text: `${b.name} sur 10-10 : ${lines.slice(0, 5).join(', ')}. Photos de membres, discussions et références.`, ld: [crumb(['10-10', '/'], ['Discussions', '/salons'], [b.name, `/salons/${b.slug}`])],
      html: `<h1>${esc(b.name)}</h1>${shot(cover(shots, b.slug))}<p>Photos, discussions et références ${esc(b.name)}.</p><h2>Modèles</h2><ul>${b.list.map((m) => li(at(m), full(m))).join('')}</ul>` });
  }
  out.push({ url: '/marketplace', title: 'Marketplace de montres entre passionnés | 10-10', text: 'Bientôt sur 10-10 : acheter et vendre des montres entre passionnés, avec un chat, des offres et un paiement gardé jusqu’à la réception.', ld: [crumb(['10-10', '/'], ['Marketplace', '/marketplace'])], html: '<h1>Marketplace</h1><p>Bientôt disponible. L’acheteur paie tout de suite, le vendeur touche l’argent une fois la montre reçue et vérifiée. Chat, offres et suivi du colis au même endroit.</p>' });
  out.push({ url: '/fondateurs', title: 'Les 100 membres fondateurs | 10-10', text: 'Les 100 premiers membres de 10-10 reçoivent un numéro à vie, entrent dans la marketplace avant les autres et auront leur groupe privé.', ld: [], html: '<h1>Les 100 fondateurs</h1><p>Un numéro à vie, la marketplace avant les autres et un groupe privé à venir pour les 100 premiers passionnés de montres.</p>' });
  out.push({ url: '/confidentialite', title: 'Confidentialité | 10-10', text: 'Ce que 10-10 garde sur vous, qui peut le voir et comment l’effacer. Données hébergées à Zurich, compte privé, aucune revente.', ld: [], html: '<h1>Confidentialité</h1><p>Vos données ne sont ni vendues ni louées. La base de données et les photos sont hébergées à Zurich, en Suisse. Vous pouvez passer votre compte ou votre collection en privé, et tout effacer depuis les réglages.</p><p>Contact : contact@10-10.watch</p>' });
  out.push({ url: '/credits', title: 'Photos et crédits | 10-10', text: 'Les photographes et les licences des photos de montres utilisées par 10-10.', ld: [], html: `<h1>Photos et crédits</h1><ul>${shots.map((p) => `<li>${esc(p.label)}. ${esc(credit(p))}</li>`).join('')}</ul>` });
  // Seules les références qui ont une fiche ont leur page : une page vide ne sert ni au lecteur ni à Google.
  for (const m of all) if (m.key && m.mm && (m.cal || m.years)) {
    const facts = [['Marque', names.get(m.brand)!], ['Modèle', m.name], ['Référence', m.ref], ['Diamètre', `${m.mm.replace('.', ',')} mm`], ['Calibre', m.cal], ['Production', made(m.years)]].filter(([, v]) => v), kin = all.filter((x) => x !== m && x.brand === m.brand && x.key && x.name.split(' ')[0] === m.name.split(' ')[0]).slice(0, 12), t = full(m);
    const pic = pictured(shots, m.brand, m.name, m.ref);
    out.push({ url: at(m), image: pic?.wide, title: `${t} : fiche, photos et propriétaires | 10-10`, text: `${t} : ${facts.slice(3).map(([k, v]) => `${k.toLowerCase()} ${v}`).join(', ')}. Voyez les membres qui la possèdent et leurs photos.`, ld: [crumb(['10-10', '/'], [names.get(m.brand)!, `/salons/${m.brand}`], [t, at(m)])],
      html: `<h1>${esc(t)}</h1>${shot(pic, 'Photo d’illustration : ')}<dl>${facts.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>${kin.length ? `<h2>Références proches</h2><ul>${kin.map((x) => li(at(x), full(x))).join('')}</ul>` : ''}<p><a href="/salons/${m.brand}">Tout ${esc(names.get(m.brand)!)}</a></p>` });
  }
  return out;
}
export interface Page { url: string; title: string; text: string; html: string; image?: string; date?: string; type?: string; ld: object[] }
export function render(shell: string, p: Page) {
  const image = SITE + (p.image ?? '/photos/site/partage.jpg'), meta = `<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.text)}"><link rel="canonical" href="${SITE}${p.url}">
<meta property="og:site_name" content="10-10"><meta property="og:locale" content="fr_CH"><meta property="og:type" content="${p.type ?? 'website'}"><meta property="og:url" content="${SITE}${p.url}"><meta property="og:title" content="${esc(p.title)}"><meta property="og:description" content="${esc(p.text)}"><meta property="og:image" content="${image}"><meta name="twitter:card" content="summary_large_image">
${p.ld.length ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': p.ld }).replace(/</g, '\\u003c')}</script>` : ''}`;
  let h = shell.replace(/<!--tete-->[\s\S]*?<!--\/tete-->/, () => meta).replace('<div id="root"></div>', () => `<div id="root"><main class="wrap page prose plain">${p.html}</main></div>`);
  if (p.url !== '/') h = h.replace(/<link rel="preload"[^>]*>/g, '').replace('<div class="open" aria-hidden="true"><i></i></div>', '');
  return h;
}
export function seo(): Plugin {
  return { name: 'dix-dix-seo', apply: 'build', closeBundle() {
    const out = path.resolve(import.meta.dirname, (this as unknown as { environment: { config: { build: { outDir: string } } } }).environment.config.build.outDir), shell = fs.readFileSync(`${out}/index.html`, 'utf8'), list = pages();
    fs.writeFileSync(`${out}/app.html`, shell); // la coquille nue, pour toutes les autres adresses
    for (const p of list) { const f = p.url === '/' ? `${out}/index.html` : `${out}${p.url}.html`; fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, render(shell, p)); }
    const xml = (tag: string, l: string[]) => `<?xml version="1.0" encoding="UTF-8"?>\n<${tag} xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${l.join('\n')}\n</${tag}>\n`;
    fs.writeFileSync(`${out}/pages.xml`, xml('urlset', list.map((p) => `<url><loc>${SITE}${p.url}</loc>${p.date ? `<lastmod>${p.date}</lastmod>` : ''}</url>`)));
    fs.writeFileSync(`${out}/sitemap.xml`, xml('sitemapindex', ['pages.xml', 'membres.xml'].map((f) => `<sitemap><loc>${SITE}/${f}</loc></sitemap>`)));
    fs.writeFileSync(`${out}/robots.txt`, `User-agent: *\nDisallow: /compte/reglages\nDisallow: /activite\nDisallow: /moderation\nDisallow: /statistiques\nDisallow: /publier\nDisallow: /now\n\nSitemap: ${SITE}/sitemap.xml\n`);
    console.log(`${list.length} pages pour les moteurs de recherche`);
  } };
}
