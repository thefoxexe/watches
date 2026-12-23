// Convertit les relevés Timepiece Hunter (CC BY 4.0) en CHF.
//   git clone --depth 1 https://github.com/timepiecehunter/used-rolex-prices <dossier>
//   node scripts/update-prices.mjs <dossier>
// Taux de change : paquet npm @fawazahmed0/currency-api (CC0), version du jour du relevé.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const dir = process.argv[2];
if (!dir) throw new Error('Usage : node scripts/update-prices.mjs <dossier used-rolex-prices>');

function usdToChf(date) {
  const tmp = mkdtempSync(join(tmpdir(), 'fx-'));
  try {
    const [y, m, d] = date.split('-').map(Number);
    execFileSync('npm', ['pack', `@fawazahmed0/currency-api@${y}.${m}.${d}`, '--silent', '--pack-destination', tmp], { stdio: ['ignore', 'ignore', 'inherit'] });
    const tgz = readdirSync(tmp).find((f) => f.endsWith('.tgz'));
    const json = JSON.parse(execFileSync('tar', ['-xzOf', join(tmp, tgz), 'package/v1/currencies/usd.min.json'], { encoding: 'utf8' }));
    if (json.date !== date) throw new Error(`Taux du ${json.date} reçu au lieu du ${date}`);
    const r = json.usd.chf;
    if (!(r > 0.3 && r < 3)) throw new Error(`Taux USD/CHF improbable : ${r}`);
    return r;
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}

const out = { source: 'Timepiece Hunter', url: 'https://github.com/timepiecehunter/used-rolex-prices', license: 'CC BY 4.0', rates: {}, models: {}, prices: {} };
for (const ed of readdirSync(dir).filter((f) => /^\d{4}-\d{2}$/.test(f)).sort()) {
  const file = join(dir, ed, 'reference_country_prices.csv');
  if (!existsSync(file)) continue;
  const [head, ...lines] = readFileSync(file, 'utf8').trim().split(/\r?\n/);
  const cols = head.split(',');
  const i = Object.fromEntries(['reference', 'model', 'listings', 'worldwide_median_usd', 'snapshot_date'].map((c) => {
    const n = cols.indexOf(c); if (n < 0) throw new Error(`Colonne absente : ${c}`); return [c, n];
  }));
  const seen = new Map();
  for (const l of lines) {
    const c = l.split(',');
    if (c.length !== cols.length) throw new Error(`Ligne illisible dans ${ed} : ${l}`);
    const e = seen.get(c[i.reference]) ?? { usd: Number(c[i.worldwide_median_usd]), n: 0, date: c[i.snapshot_date] };
    if (!(e.usd > 0) || !/^\d{4}-\d{2}-\d{2}$/.test(e.date)) throw new Error(`Valeur invalide : ${l}`);
    out.models[c[i.reference]] = c[i.model];
    e.n += Number(c[i.listings]); seen.set(c[i.reference], e);
  }
  for (const [ref, e] of seen) {
    out.rates[e.date] ??= usdToChf(e.date);
    (out.prices[ref] ??= []).push([e.date, Math.round((e.usd * out.rates[e.date]) / 10) * 10, e.n]);
  }
}
writeFileSync(new URL('../src/data/prices.json', import.meta.url), JSON.stringify(out, null, 1).replace(/\[\s+("[^"]+"),\s+(\d+),\s+(\d+)\s+\]/g, '[$1, $2, $3]') + '\n');
console.log(Object.keys(out.prices).length, 'références', out.rates);
