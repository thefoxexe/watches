/** Le Journal : des fichiers texte (src/journal), quelques lignes d'en-tête, puis des paragraphes, des « ## », des « - », **gras** et [liens](/).
 * « cache: oui » : l’article a son adresse et figure dans le plan du site, mais rien n’y mène depuis l’application. */
export interface Article { slug: string; title: string; summary: string; image: string; date: string; html: string; minutes: number; hidden: boolean }
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const tight = (s: string) => s.replace(/ ([:;?!»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
const inline = (s: string) => esc(tight(s)).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\[([^\]]+)\]\((\/[^)\s]*)\)/g, '<a href="$2">$1</a>');
export function article(slug: string, text: string): Article {
  const cut = text.indexOf('\n\n'), head = Object.fromEntries(text.slice(0, cut).split('\n').map((l) => [l.slice(0, l.indexOf(':')), l.slice(l.indexOf(':') + 1).trim()])), body = text.slice(cut).trim();
  const html = body.split(/\n\n+/).map((b) => (b.startsWith('## ') ? `<h2>${inline(b.slice(3))}</h2>` : b.startsWith('- ') ? `<ul>${b.split('\n').map((l) => `<li>${inline(l.slice(2))}</li>`).join('')}</ul>` : `<p>${inline(b.replace(/\n/g, ' '))}</p>`)).join('\n');
  return { slug, title: tight(head.titre), summary: tight(head.resume), image: `/photos/montres/${head.image}.jpg`, date: head.date, html, hidden: head.cache === 'oui', minutes: Math.max(1, Math.round(body.split(/\s+/).length / 220)) };
}
export const sorted = (files: Record<string, string>) => Object.entries(files).map(([p, t]) => article(p.replace(/^.*\/|\.md$/g, ''), t)).sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title, 'fr'));
