// Envoie le rappel du 10-10, à 10 h 10 chez chacun. La base choisit qui, et note chaque envoi : une fois par jour, sept fois au plus.
import { write, type Job } from './text.ts';
declare const Deno: { env: { get(k: string): string | undefined }; serve(f: (r: Request) => Promise<Response>): void };

const BASE = Deno.env.get('SUPABASE_URL')!, KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const rpc = async (fn: string, body: unknown) => { const r = await fetch(`${BASE}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: KEY, authorization: `Bearer ${KEY}`, 'content-type': 'application/json' }, body: JSON.stringify(body) }); const t = await r.text(); if (!r.ok) throw new Error(`${fn} ${r.status}`); return t ? JSON.parse(t) : null; };
Deno.serve(async (req) => {
  const done = (s: number, o: unknown) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json' } });
  try {
    const stop = new URL(req.url).searchParams.get('stop'); if (stop && req.method === 'POST') return /^[0-9a-f-]{36}$/.test(stop) ? done(200, { ok: await rpc('mail_stop', { t: stop, what: 'dix' }) }) : done(400, {}); // « Se désabonner », le bouton de la messagerie
    const s = req.headers.get('x-push'), key = Deno.env.get('RESEND_API_KEY'); if (req.method !== 'POST' || !s) return done(405, {});
    if (!key) return done(503, { manque: 'RESEND_API_KEY' });
    const { essai } = await req.json().catch(() => ({})); let sent = 0, seen = 0;
    for (let turn = 0; turn < 10; turn++) { // par paquets de vingt
      const jobs = ((await rpc('ten_mail_due', { s, essai: essai ?? null })) ?? []) as Job[]; if (!jobs.length) break;
      for (const j of jobs) { // un à un : Resend limite le nombre d'appels par seconde
        seen++; const r = await fetch('https://api.resend.com/emails', { method: 'POST', signal: AbortSignal.timeout(8000), headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json', 'idempotency-key': essai ? crypto.randomUUID() : `rappel-dix-${j.member}-${j.day}` }, body: JSON.stringify({ from: '"10-10.watch" <contact@10-10.watch>', to: [j.to], ...write(j, BASE) }) }).catch(() => null);
        if (r?.ok) { sent++; await r.body?.cancel(); } else { console.error('dix', r?.status ?? 'réseau', (await r?.text())?.slice(0, 200)); if (!essai) await rpc('ten_mail_failed', { s, who: j.member }); }
        await new Promise((f) => setTimeout(f, 550));
      }
      if (essai || sent < seen) break;
    }
    return done(200, { envoyes: sent, sur: seen });
  } catch (e) { console.error((e as Error).message); return done(400, {}); }
});
