// Les taux du jour de la Banque centrale européenne : combien vaut un euro ailleurs. Sert à afficher un prix, jamais à payer.
export default async function taux(_, res) {
  try {
    const r = await fetch('https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml', { signal: AbortSignal.timeout(6000) }), x = r.ok ? await r.text() : '';
    const list = Object.fromEntries([...x.matchAll(/currency=['"]([A-Z]{3})['"] rate=['"]([\d.]+)['"]/g)].map((m) => [m[1], +m[2]])); if (!(list.CHF > 0)) throw new Error('vide');
    res.setHeader('cache-control', 'public, max-age=3600, s-maxage=21600, stale-while-revalidate=604800'); return res.status(200).json({ EUR: 1, ...list });
  } catch { res.setHeader('cache-control', 'no-store'); return res.status(502).json({}); }
}
