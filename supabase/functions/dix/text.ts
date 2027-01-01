// Le mail du premier 10-10, dans les quatre langues. Aucun suivi d'ouverture ni de clic.
export interface Job { member: string; to: string; handle: string; lang: string | null; token: string }
type T = { s: string; h: string; b: string[]; go: string; stop: string; off: string };
const SAY: Record<string, T> = {
  fr: { s: '⌚ Le 10\u201110 commence ce matin', h: 'Le 10\u201110 commence.', b: ['À 10\u00a0h\u00a010, montrez la montre que vous portez. Vous avez 5 minutes.', 'Pas de photo, et celles des autres restent floues.'], go: 'Activer l’alerte', stop: 'Ne plus recevoir de mails', off: 'Vous avez un compte sur 10\u201110.' },
  en: { s: '⌚ The 10\u201110 starts this morning', h: 'The 10\u201110 begins.', b: ['At 10:10, show the watch you’re wearing. You have 5 minutes.', 'No photo, and everyone else’s stay blurred.'], go: 'Turn on the alert', stop: 'Stop these emails', off: 'You have an account on 10\u201110.' },
  de: { s: '⌚ Das 10\u201110 startet heute Morgen', h: 'Das 10\u201110 startet.', b: ['Um 10:10 Uhr: Zeig die Uhr, die du gerade trägst. Du hast 5 Minuten.', 'Ohne Foto bleiben die der anderen unscharf.'], go: 'Mitteilung einschalten', stop: 'Diese Mails nicht mehr erhalten', off: 'Du hast ein Konto bei 10\u201110.' },
  it: { s: '⌚ Il 10\u201110 comincia stamattina', h: 'Il 10\u201110 comincia.', b: ['Alle 10:10 mostra l’orologio che porti. Hai 5 minuti.', 'Niente foto, e quelle degli altri restano sfocate.'], go: 'Attiva l’avviso', stop: 'Non ricevere più queste mail', off: 'Hai un account su 10\u201110.' },
};
const SITE = 'https://www.10-10.watch', SANS = "-apple-system,BlinkMacSystemFont,'Helvetica Neue',Helvetica,Arial,sans-serif";
export function write(j: Job, base: string) {
  const l = j.lang && j.lang in SAY ? j.lang : 'fr', t = SAY[l], url = `${SITE}/compte/notifications`, off = `${SITE}/desabonner?t=${j.token}&q=activite`, hey = `@${j.handle}`; // le pseudo n'a que des lettres simples, des chiffres et des tirets
  const row = (s: string, css: string) => `<tr><td align="center" style="${css}">${s}</td></tr>`;
  const body = [
    row(hey, `padding:30px 24px 8px;font:600 15px/1.4 ${SANS};color:#97969a`),
    row(t.h, `padding:0 20px 24px;font:800 38px/1.05 ${SANS};letter-spacing:-1.4px;color:#ffffff`),
    row(`<a href="${url}"><img src="${SITE}/marque/premier-dix.jpg" width="560" alt="10:10. What are you wearing?" style="display:block;width:100%;max-width:560px;height:auto;border:0;color:#ffffff;font:700 24px ${SANS}"></a>`, ''),
    row(t.b[0], `padding:26px 34px 8px;font:600 19px/1.45 ${SANS};color:#ffffff`),
    row(t.b[1], `padding:0 34px 26px;font:16px/1.5 ${SANS};color:#97969a`),
    row(`<a href="${url}" style="display:block;padding:18px 24px;border-radius:16px;background:#ffffff;color:#000000;font:700 18px ${SANS};text-decoration:none">${t.go}</a>`, 'padding:0 24px 38px'),
    row(`${t.off} <a href="${off}" style="color:#7d7c80;text-decoration:underline">${t.stop}</a>`, `padding:0 30px 40px;font:12px/1.7 ${SANS};color:#7d7c80`),
  ].join('');
  return { subject: t.s, text: [hey, t.h, ...t.b, `${t.go} : ${url}`, `${t.stop} : ${off}`, t.off].join('\n\n'), headers: { 'List-Unsubscribe': `<${base}/functions/v1/mail?stop=${j.token}&q=activite>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
    html: `<!doctype html><html lang="${l}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="dark"><title>${t.s}</title></head><body style="margin:0;background:#000000"><div style="display:none">${t.b[0]}</div><table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#000000"><tr><td align="center"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto">${body}</table></td></tr></table></body></html>` };
}
