import { expect, test } from 'vitest';
import { pages, render } from '../../seo';

const list = pages(), urls = new Set(list.map((p) => p.url)), OPEN = ['/publier', '/explorer', '/compte/inscription'];
test('chaque lien des pages mène à une page qui existe', () => {
  const dead = list.flatMap((p) => [...p.html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]).filter((h) => !urls.has(h) && !OPEN.includes(h) && !(p.url.startsWith('/salons/') || p.url.startsWith('/modele/') || p.url === '/salons')).map((h) => `${p.url} → ${h}`));
  expect(dead).toEqual([]);
});
test('adresses et titres uniques, textes échappés', () => {
  expect(urls.size).toBe(list.length); expect(new Set(list.map((p) => p.title)).size).toBe(list.length);
  const h = render('<!--tete-->x<!--/tete--><div id="root"></div>', { url: '/x', title: 'a "b" <c>', text: '$& &', html: '<p>$1</p>', ld: [{ name: '</script>' }] });
  expect(h).toContain('<title>a &quot;b&quot; &lt;c&gt;</title>'); expect(h).toContain('$&amp; &amp;'); expect(h).toContain('<p>$1</p>'); expect(h.match(/<\/script>/g)).toHaveLength(1);
});
