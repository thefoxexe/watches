// Le rappel du 10-10, dans les quatre langues. Aucun suivi d'ouverture ni de clic.
export interface Job { member: string; day?: string; to: string; handle: string; lang: string | null; token: string }
type T = { s: string; h: string; q: string; go: string; b: string; stop: string };
const SAY: Record<string, T> = {
  fr: { s: '⌚ Il est 10 h 10. Vous portez quoi ?', h: 'Il est 10\u00a0h\u00a010.', q: 'Vous portez quoi\u00a0?', go: 'Prendre ma photo', b: 'Une fois la vôtre prise, vous voyez celles des autres.', stop: 'Ne plus recevoir ce rappel' },
  en: { s: '⌚ It’s 10:10. What are you wearing?', h: 'It’s 10:10.', q: 'What are you wearing?', go: 'Take my photo', b: 'Once yours is in, you see everyone else’s.', stop: 'Stop this reminder' },
  de: { s: '⌚ Es ist 10:10 Uhr. Was trägst du?', h: 'Es ist 10:10 Uhr.', q: 'Was trägst du?', go: 'Foto machen', b: 'Sobald deins da ist, siehst du die der anderen.', stop: 'Diese Erinnerung nicht mehr erhalten' },
  it: { s: '⌚ Sono le 10:10. Cosa porti?', h: 'Sono le 10:10.', q: 'Cosa porti al polso?', go: 'Scatta la foto', b: 'Fatta la tua, vedi quelle degli altri.', stop: 'Non ricevere più questo promemoria' },
};
const SITE = 'https://www.10-10.watch', SANS = "-apple-system,BlinkMacSystemFont,'Helvetica Neue',Helvetica,Arial,sans-serif";
export function write(j: Job, base: string) {
  const l = j.lang && j.lang in SAY ? j.lang : 'fr', t = SAY[l], url = `${SITE}/now`, off = `${SITE}/desabonner?t=${j.token}&q=dix`;
  const row = (s: string, css: string) => `<tr><td align="center" style="${css}">${s}</td></tr>`, big = `font:800 39px/1.08 ${SANS};letter-spacing:-1.4px`;
  const body = [
    row(t.h, `padding:34px 16px 2px;${big};color:#ffffff`), row(t.q, `padding:0 16px 20px;${big};color:#e0b880`),
    row(`<a href="${url}"><img src="${SITE}/marque/rappel-dix.jpg" width="560" alt="10-10" style="display:block;width:100%;max-width:560px;height:auto;border:0;color:#ffffff;font:700 24px ${SANS}"></a>`, ''),
    row(`<a href="${url}" style="display:block;padding:19px 24px;border-radius:99px;background:#ffffff;color:#000000;font:700 19px ${SANS};text-decoration:none">${t.go}</a>`, 'padding:22px 24px 16px'),
    row(t.b, `padding:0 30px 34px;font:16px/1.5 ${SANS};color:#97969a`),
    row(`<a href="${off}" style="color:#7d7c80;text-decoration:underline">${t.stop}</a>`, `padding:0 30px 40px;font:12px/1.7 ${SANS};color:#7d7c80`),
  ].join('');
  return { subject: t.s, text: [t.h, t.q, `${t.go} : ${url}`, t.b, `${t.stop} : ${off}`].join('\n\n'), headers: { 'List-Unsubscribe': `<${base}/functions/v1/dix?stop=${j.token}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
    html: `<!doctype html><html lang="${l}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="dark"><title>${t.s}</title></head><body style="margin:0;background:#000000"><div style="display:none">${t.b}</div><table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#000000"><tr><td align="center"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto">${body}</table></td></tr></table></body></html>` };
}
