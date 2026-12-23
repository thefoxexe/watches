import { expect, test } from 'vitest';
import { pages, render } from '../../seo';

const list = pages(), urls = new Set(list.map((p) => p.url)), OPEN = ['/publier', '/explorer', '/compte/inscription'];
test('chaque lien des pages mène à une page qui existe', () => {
  const dead = list.flatMap((p) => [...p.html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]).filter((h) => !urls.has(h) && !OPEN.includes(h) && !(p.url.startsWith('/salons/') || p.url.startsWith('/modele/') || p.url === '/salons')).map((h) => `${p.url} → ${h}`));
  expect(dead).toEqual([]);
});
test('articles cachés : une page et le plan du site, aucun lien depuis les pages visibles', () => {
  const hid = Object.entries(import.meta.glob<string>('../journal/*.md', { query: '?raw', import: 'default', eager: true })).filter(([, t]) => /^cache: oui$/m.test(t)).map(([p]) => `/journal/${p.replace(/^.*\/|\.md$/g, '')}`);
  expect(hid.length).toBeGreaterThanOrEqual(20); expect(hid.filter((u) => !urls.has(u))).toEqual([]);
  expect(list.filter((p) => !hid.includes(p.url)).flatMap((p) => hid.filter((u) => p.html.includes(`"${u}"`)).map((u) => `${p.url} → ${u}`))).toEqual([]);
});
test('adresses et titres uniques, textes échappés', () => {
  expect(urls.size).toBe(list.length); expect(new Set(list.map((p) => p.title)).size).toBe(list.length);
  const h = render('<!--tete-->x<!--/tete--><div id="root"></div>', { url: '/x', title: 'a "b" <c>', text: '$& &', html: '<p>$1</p>', ld: [{ name: '</script>' }] });
  expect(h).toContain('<title>a &quot;b&quot; &lt;c&gt;</title>'); expect(h).toContain('$&amp; &amp;'); expect(h).toContain('<p>$1</p>'); expect(h.match(/<\/script>/g)).toHaveLength(1);
});
test('chaque photo citée a ses fichiers, sa source et sa licence', async () => {
  const { pics } = await import('./photos'), fs = await import('node:fs'), all = pics(fs.readFileSync('src/data/photos.txt', 'utf8')), names = new Set(all.map((p) => p.wide));
  expect(names.size).toBe(all.length); expect(all.filter((p) => !p.label || !p.from.startsWith('https://') || !p.licence || !fs.existsSync(`public${p.wide}`) || !fs.existsSync(`public${p.tall}`)).map((p) => p.name)).toEqual([]);
  expect(list.filter((p) => p.image && !names.has(p.image)).map((p) => p.url)).toEqual([]);
});
