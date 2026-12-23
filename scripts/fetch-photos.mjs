// Rapatrie dans public/photos les photos encore servies par Wikimedia Commons.
// À lancer depuis votre ordinateur : npm run photos (reprend où il s'est arrêté).
// Une image à la fois, avec les pauses que le serveur demande.
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const FILE = new URL('../src/data/photos.json', import.meta.url), DIR = new URL('../public/photos/', import.meta.url);
const UA = 'watch-catalogue-builder/1.0 (https://github.com/thefoxexe/watches)';
const wait = (s) => new Promise((r) => setTimeout(r, s * 1000));
const data = JSON.parse(await readFile(FILE, 'utf8'));
const todo = Object.entries(data.photos).filter(([, p]) => !p.f);
await mkdir(DIR, { recursive: true });
console.log(`${todo.length} photos à rapatrier`);
let refused = 0;
for (const [id, p] of todo) {
  const res = await fetch(p.url, { headers: { 'User-Agent': UA } });
  if (res.status === 429) {
    const s = Number(res.headers.get('retry-after')) || 60;
    if (++refused >= 5) { console.log('Trop de refus : relancez plus tard.'); break; }
    console.log(`Wikimedia demande ${s} s de pause ; cette photo sera reprise au prochain lancement`);
    await wait(s); continue;
  }
  const type = res.headers.get('content-type') ?? '';
  if (!res.ok || !type.startsWith('image/')) { console.log(`${id} ignorée (${res.status})`); await wait(2); continue; }
  p.f = `${id}.${type.includes('png') ? 'png' : type.includes('webp') ? 'webp' : 'jpg'}`;
  await writeFile(new URL(p.f, DIR), Buffer.from(await res.arrayBuffer()));
  await writeFile(FILE, JSON.stringify(data, null, 1)); // enregistré à chaque photo
  console.log(`${id} ${p.title}`);
  await wait(2);
}
console.log(`Restent ${Object.values(data.photos).filter((p) => !p.f).length} photos servies par Wikimedia`);
