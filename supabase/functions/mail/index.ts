// Envoie les mails dus. Appelée par la base à intervalle régulier, avec le secret qu'elle partage déjà avec « push ».
import { write, type Job } from './text.ts';
import { news, type News } from './news.ts';
declare const Deno: { env: { get(k: string): string | undefined }; serve(f: (r: Request) => Promise<Response>): void };

const BASE = Deno.env.get('SUPABASE_URL')!, KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const rpc = async (fn: string, body: unknown) => { const r = await fetch(`${BASE}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: KEY, authorization: `Bearer ${KEY}`, 'content-type': 'application/json' }, body: JSON.stringify(body) }); const t = await r.text(); if (!r.ok) throw new Error(`${fn} ${r.status}`); return t ? JSON.parse(t) : null; };
Deno.serve(async (req) => {
  const done = (s: number, o: unknown) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json' } });
  try {
    if (req.method !== 'POST') return done(405, {});
    const q = new URL(req.url).searchParams, stop = q.get('stop');
    if (stop) return /^[0-9a-f-]{36}$/.test(stop) ? done(200, { ok: await rpc('mail_stop', { t: stop, what: q.get('q') === 'semaine' ? 'semaine' : 'activite' }) }) : done(400, {}); // « Se désabonner », le bouton de la messagerie
    const s = req.headers.get('x-push'), key = Deno.env.get('RESEND_API_KEY'); if (!s) return done(405, {});
    if (!key) return done(503, { manque: 'RESEND_API_KEY' }); // rien n'est noté comme envoyé tant que la clé manque
    const send = async (to: string, once: string, mail: object) => { // un à un : Resend limite le nombre d'appels par seconde
      const r = await fetch('https://api.resend.com/emails', { method: 'POST', signal: AbortSignal.timeout(8000), headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json', 'idempotency-key': once }, body: JSON.stringify({ from: '"10-10.watch" <contact@10-10.watch>', to: [to], ...mail }) }).catch(() => null);
      if (!r?.ok) console.error('mail', once.split('-')[0], r?.status ?? 'réseau', (await r?.text())?.slice(0, 200)); return !!r?.ok;
    };
    const { essai } = await req.json().catch(() => ({})); let sent = 0; const jobs = ((await (essai ? rpc('mail_try', { s, what: essai }) : rpc('mail_due', { s }))) ?? []) as Job[];
    for (const j of jobs) if (await send(j.to, essai ? crypto.randomUUID() : `${j.kind}-${j.member}`, write(j))) sent++; else if (!essai) await rpc('mail_failed', { s, who: j.member, what: j.kind });
    const more = essai ? [] : ((await rpc('news_due', { s })) ?? []) as News[];
    for (const j of more) if (await send(j.to, `${j.kind}-${j.member}-${j.last ?? new Date().toISOString().slice(0, 10)}`, news(j, BASE))) sent++; else await rpc('news_failed', { s, who: j.member, what: j.kind, prev: j.prev ?? 0 });
    return done(200, { envoyes: sent, sur: jobs.length + more.length });
  } catch (e) { console.error((e as Error).message); return done(400, {}); }
});
