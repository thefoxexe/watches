import { expect, test } from 'vitest';
import { pages, render } from '../../seo';

const list = pages(), urls = new Set(list.map((p) => p.url)), OPEN = ['/publier', '/compte', '/compte/inscription'];
test('chaque lien des pages mène à une page qui existe', () => {
  const dead = list.flatMap((p) => [...p.html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]).filter((h) => !urls.has(h) && !OPEN.includes(h) && !/^https:\/\/(www\.loc\.gov|images\.nasa\.gov)\//.test(h)).map((h) => `${p.url} → ${h}`));
  expect(dead).toEqual([]);
});
test('articles cachés : une page et le plan du site, aucun lien depuis les pages visibles', () => {
  const hid = Object.entries(import.meta.glob<string>('../journal/*.md', { query: '?raw', import: 'default', eager: true })).filter(([, t]) => /^cache: oui$/m.test(t)).map(([p]) => `/journal/${p.replace(/^.*\/|\.md$/g, '')}`);
  expect(hid.filter((u) => !urls.has(u))).toEqual([]);
  expect(list.filter((p) => !hid.includes(p.url.replace(/^\/(en|de|it)/, '')) && !p.url.endsWith('/plan-du-site')).flatMap((p) => hid.filter((u) => p.html.includes(`${u}"`)).map((u) => `${p.url} → ${u}`))).toEqual([]);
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
test('chaque photo posée dans un article existe, et les quatre langues ont les mêmes', async () => {
  const { olds } = await import('./journal'), { pics } = await import('./photos'), fs = await import('node:fs'), old = olds(fs.readFileSync('src/data/archives.txt', 'utf8')), known = new Set([...old, ...pics(fs.readFileSync('src/data/photos.txt', 'utf8'))].map((x) => x.name));
  expect(old.filter((x) => !fs.existsSync(`public${x.src}`) || !x.from.startsWith('https://') || !x.w || !x.h).map((x) => x.name)).toEqual([]);
  const used = (dir: string) => Object.fromEntries(fs.readdirSync(dir).filter((f) => f.endsWith('.md')).map((f) => [f, [...fs.readFileSync(`${dir}/${f}`, 'utf8').matchAll(/^!\[([^|\]]+)\|.+\]$/gm)].map((m) => m[1])])), fr = used('src/journal');
  expect(Object.values(fr).flat().filter((n) => !known.has(n))).toEqual([]); for (const l of ['en', 'de', 'it']) expect(used(`src/journal/${l}`)).toEqual(fr);
});
test('chaque article invite à rejoindre 10-10, chaque fiche et chaque salon garde son texte à l’écran', () => {
  expect(list.filter((p) => p.type === 'article' && p.html.split('class="call"').length !== 2).map((p) => p.url)).toEqual([]);
  expect(list.filter((p) => /^(\/(en|de|it))?\/(modele|salons)\/./.test(p.url) && !p.html.includes('<section data-plus>')).map((p) => p.url)).toEqual([]);
});
