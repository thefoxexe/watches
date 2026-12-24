// Envoie les mails dus. Appelée par la base à intervalle régulier, avec le secret qu'elle partage déjà avec « push ».
import { write, type Job } from './text.ts';
declare const Deno: { env: { get(k: string): string | undefined }; serve(f: (r: Request) => Promise<Response>): void };

const BASE = Deno.env.get('SUPABASE_URL')!, KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const rpc = async (fn: string, body: unknown) => { const r = await fetch(`${BASE}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: KEY, authorization: `Bearer ${KEY}`, 'content-type': 'application/json' }, body: JSON.stringify(body) }); const t = await r.text(); if (!r.ok) throw new Error(`${fn} ${r.status}`); return t ? JSON.parse(t) : null; };
Deno.serve(async (req) => {
  const done = (s: number, o: unknown) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json' } });
  try {
    const s = req.headers.get('x-push'), key = Deno.env.get('RESEND_API_KEY'); if (req.method !== 'POST' || !s) return done(405, {});
    if (!key) return done(503, { manque: 'RESEND_API_KEY' }); // rien n'est noté comme envoyé tant que la clé manque
    const { essai } = await req.json().catch(() => ({})); let sent = 0; const jobs = ((await (essai ? rpc('mail_try', { s, what: essai }) : rpc('mail_due', { s }))) ?? []) as Job[];
    for (const j of jobs) { // un à un : Resend limite le nombre d'appels par seconde
      const r = await fetch('https://api.resend.com/emails', { method: 'POST', signal: AbortSignal.timeout(8000), headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json', 'idempotency-key': essai ? crypto.randomUUID() : `${j.kind}-${j.member}` }, body: JSON.stringify({ from: '"10-10.watch" <contact@10-10.watch>', to: [j.to], ...write(j) }) }).catch(() => null);
      if (r?.ok) sent++; else { console.error('mail', j.kind, r?.status ?? 'réseau', (await r?.text())?.slice(0, 200)); if (!essai) await rpc('mail_failed', { s, who: j.member, what: j.kind }); }
    }
    return done(200, { envoyes: sent, sur: jobs.length });
  } catch (e) { console.error((e as Error).message); return done(400, {}); }
});
