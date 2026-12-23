// Usage : node video/pubs.mjs <images fixes> <sortie> [pub] [t1,t2…]   (avec des instants : simples captures)
import { createRequire } from 'node:module'; import { createServer } from 'node:http'; import { spawn } from 'node:child_process'; import { once } from 'node:events'; import fs from 'node:fs'; import path from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright'), here = import.meta.dirname, [still, out, only, at] = process.argv.slice(2);
const files = (u) => (u === '/' ? `${here}/pubs.html` : u === '/serie.js' ? `${here}/serie.js` : u === '/font.woff2' ? `${here}/../node_modules/@fontsource-variable/hanken-grotesk/files/hanken-grotesk-latin-wght-normal.woff2` : u === '/titre.woff2' ? `${here}/../node_modules/@fontsource/libre-caslon-display/files/libre-caslon-display-latin-400-normal.woff2` : u.startsWith('/fixe/') ? path.join(still, path.basename(u)) : `${here}/ecrans/${path.basename(u)}`);
const srv = createServer((q, r) => { const f = files(q.url); if (!fs.existsSync(f)) { r.writeHead(404).end(); return; } r.writeHead(200, { 'content-type': f.endsWith('.html') ? 'text/html' : f.endsWith('.js') ? 'text/javascript' : f.endsWith('.jpg') ? 'image/jpeg' : 'font/woff2' }); fs.createReadStream(f).pipe(r); }).listen(0); await once(srv, 'listening');
const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', (e) => console.log('ERREUR', e.message)); await p.goto(`http://localhost:${srv.address().port}/`);
const from = (d, u) => fs.readdirSync(d).filter((f) => f.endsWith('.jpg')).map((f) => [f.slice(0, -4), `/${u}/${f}`]), list = [...from(still, 'fixe'), ...from(`${here}/ecrans`, 'ecran')];
await p.evaluate((l) => load(l), list);
fs.mkdirSync(out, { recursive: true });
for (const n of only ? only.split('+') : ['lancement', 'debat', 'wearing']) {
  const { d, cues, style } = await p.evaluate((n) => ({ d: PUBS[n].d, cues: PUBS[n].cues, style: PUBS[n].style }), n); fs.writeFileSync(`${out}/${n}.json`, JSON.stringify({ d, cues, style }));
  const grab = async (t) => Buffer.from((await p.evaluate(([n, t]) => { draw(n, t); return c.toDataURL('image/jpeg', .95); }, [n, t])).slice(23), 'base64');
  if (at) { for (const t of at === 'auto' ? [.12, .3, .45, .6, .74, .97].map((x) => +(x * d).toFixed(2)) : at.split(',')) fs.writeFileSync(`${out}/${n}-${t}.jpg`, await grab(+t)); continue; }
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '24', '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', process.env.CRF ?? '17', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', `${out}/${n}-muet.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = 0; i < d * 24; i++) if (!ff.stdin.write(await grab(i / 24))) await once(ff.stdin, 'drain');
  ff.stdin.end(); await once(ff, 'close'); console.log(n, 'image ok');
}
await b.close(); srv.close();
