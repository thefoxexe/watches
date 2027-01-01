/* Ce qui mérite un avertissement dans un message : un lien vers ailleurs, une vente qui sortirait de la plateforme. */
export interface Bit { t: string; url?: string; own?: boolean }
const TLD = 'com|net|org|info|biz|shop|store|online|site|app|io|co|me|ly|gg|xyz|top|link|live|watch|eu|ch|fr|de|it|at|be|lu|li|uk|es|pt|nl|us|ru|cn';
const LINK = new RegExp(`https?:\\/\\/[^\\s<>"]+|(?<![\\w@.-])(?:[\\p{L}\\d](?:[\\p{L}\\d-]*[\\p{L}\\d])?\\.)+(?:${TLD})(?![\\p{L}\\d.@-]*@)(?![\\p{L}\\d-])(?:[/?#:][^\\s<>"]*)?`, 'giu');
/** Le texte, découpé autour de ses liens. Seul 10-10.watch est chez nous ; l'adresse lue est celle que le navigateur ouvrira. */
export function bits(text: string): Bit[] {
  const out: Bit[] = []; let at = 0;
  for (const m of text.matchAll(LINK)) {
    const raw = m[0].replace(/[.,;:!?'’»)\]]+$/, ''); let u: URL;
    try { u = new URL(/^https?:/i.test(raw) ? raw : `https://${raw}`); } catch { continue; }
    if (m.index > at) out.push({ t: text.slice(at, m.index) });
    out.push({ t: raw, url: u.href, own: /^(www\.)?10-10\.watch$/.test(u.hostname) }); at = m.index + raw.length;
  }
  if (at < text.length) out.push({ t: text.slice(at) }); return out;
}
const PAY = /\b(iban|pay ?pal|virement|virer|revolut|western union|moneygram|venmo|zelle|cash app|twint|bitcoin|usdt|whats ?app|telegram|bank ?transfer|wire transfer|überweis\w*|ueberweis\w*|bonifico|postepay)(?![\p{L}\d])/iu;
const IBAN = /\b[A-Z]{2}\d{2}(?: ?[A-Z\d]{4}){3,7}(?: ?[A-Z\d]{1,3})?\b/, PHONE = /(?:\+|\b00)\d[\d .()/-]{7,}\d/;
const PRICE = /\d[\d'’ .,]*\s?(?:k\s?)?(?:€|\$|£|(?:eur|euros?|chf|usd|gbp|fr|francs?|balles|franken|stutz|dollars?|pounds?)(?![\p{L}\d]))|(?:€|\$|£|\b(?:chf|eur|usd))\s?\d/iu;
const DEAL = /(?<![\p{L}\d])(?:(?:je|tu|vous|j|te|la|le|l|à|a|en)[ '’]+(?:la |le |te la |te le |me la |l['’])?(?:vends?|vendre|vendez|achète|achètes|acheter|vente|rachète)|(?:for|to) sale|sell(?:ing)?|buy(?:ing)?|(?:zu )?verkauf\w*|kauf(?:e|en|st)|vendo|vendi|vendere|vendita|compro|compri|comprare|ton prix|votre prix|your price|dein preis|prezzo|how much|combien tu|tu en veux combien)(?![\p{L}])/iu;
/** Parle-t-on d'acheter ou de payer une montre ici ? Un prix seul, comme « payée 900 € », ne suffit pas. */
export const dealing = (t: string) => PAY.test(t) || IBAN.test(t) || PHONE.test(t) || (DEAL.test(t) && (PRICE.test(t) || /\b(vends?|vendre|à vendre|for sale|selling|verkauf\w*|vendo|ton prix|votre prix|your price|dein preis)\b/iu.test(t)));
