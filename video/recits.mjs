// Usage : node video/recits.mjs <images> <écrans> <montage> <sortie> <clé> [auto|t1,t2…]   (avec « auto » ou des instants : simples captures)
import { createRequire } from 'node:module'; import { createServer } from 'node:http'; import { spawn } from 'node:child_process'; import { once } from 'node:events'; import fs from 'node:fs'; import path from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright'), here = import.meta.dirname, [imgs, scr, cut, out, key, at] = process.argv.slice(2), mod = `${here}/../node_modules/`, FPS = 30;
const file = (u) => (u === '/' ? `${here}/recits.html` : u === '/font.woff2' ? `${mod}@fontsource-variable/hanken-grotesk/files/hanken-grotesk-latin-wght-normal.woff2` : u === '/titre.woff2' ? `${mod}@fontsource/libre-caslon-display/files/libre-caslon-display-latin-400-normal.woff2` : path.join(u.startsWith('/t/') ? scr : imgs, path.basename(u)));
const srv = createServer((q, r) => { const f = file(q.url); if (!fs.existsSync(f)) { r.writeHead(404).end(); return; } r.writeHead(200, { 'content-type': f.endsWith('.html') ? 'text/html' : f.endsWith('.jpg') ? 'image/jpeg' : 'font/woff2' }); fs.createReadStream(f).pipe(r); }).listen(0); await once(srv, 'listening');
fs.mkdirSync(out, { recursive: true }); const b = await chromium.launch();
for (const k of key.split('+')) {
  const film = JSON.parse(fs.readFileSync(`${cut}/${k}.json`)), want = new Set(['fin', 'couchant', ...film.p.flatMap((p) => p.im.map((n) => n.split('#')[0]))]), tels = new Set(film.p.flatMap((p) => (p.tel ? [p.tel.split('+')[0]] : [])).flatMap((n) => [n, n + '-haut', n + '-bas']));
  const list = [...[...want].filter((n) => fs.existsSync(`${imgs}/${n}.jpg`)).map((n) => [n, `/i/${n}.jpg`]), ...[...tels].filter((n) => fs.existsSync(`${scr}/${n}.jpg`)).map((n) => ['tel-' + n, `/t/${n}.jpg`])]; const miss = [...want].filter((n) => n[0] !== '@' && !fs.existsSync(`${imgs}/${n}.jpg`)); if (miss.length) console.log(k, 'sans', miss.join(' '));
  const p = await b.newPage(); p.on('pageerror', (e) => console.log('ERREUR', e.message)); await p.goto(`http://localhost:${srv.address().port}/`); await p.evaluate(([f, l]) => load(f, l), [film, list]);
  const grab = async (t) => Buffer.from((await p.evaluate((t) => { draw(t); return c.toDataURL('image/jpeg', .93); }, t)).slice(23), 'base64');
  if (at) { for (const t of at === 'auto' ? [...film.p.map((p) => +(p.a + (p.b - p.a) * .62).toFixed(2)), film.end + 1.6] : at.split(',').map(Number)) fs.writeFileSync(`${out}/${k}-${t.toFixed(2).padStart(5, '0')}.jpg`, await grab(t)); await p.close(); continue; }
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-i', `${cut}/${k}.wav`, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '21', '-maxrate', '9M', '-bufsize', '18M', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', `${out}/${k}.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = 0; i < film.d * FPS; i++) if (!ff.stdin.write(await grab(i / FPS))) await once(ff.stdin, 'drain');
  ff.stdin.end(); await once(ff, 'close'); await p.close(); console.log(k, 'ok');
}
await b.close(); srv.close();
