// Envoie le mail du concours. Appelée une fois par la base, quand l'équipe clique sur « Envoyer » ; un membre ne le reçoit jamais deux fois.
import { write, type Job } from './text.ts';
declare const Deno: { env: { get(k: string): string | undefined }; serve(f: (r: Request) => Promise<Response>): void };

const BASE = Deno.env.get('SUPABASE_URL')!, KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const rpc = async (fn: string, body: unknown) => { const r = await fetch(`${BASE}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: KEY, authorization: `Bearer ${KEY}`, 'content-type': 'application/json' }, body: JSON.stringify(body) }); const t = await r.text(); if (!r.ok) throw new Error(`${fn} ${r.status}`); return t ? JSON.parse(t) : null; };
Deno.serve(async (req) => {
  const done = (s: number, o: unknown) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json' } });
  try {
    const s = req.headers.get('x-push'), key = Deno.env.get('RESEND_API_KEY'); if (req.method !== 'POST' || !s) return done(405, {});
    if (!key) return done(503, { manque: 'RESEND_API_KEY' });
    const { essai } = await req.json().catch(() => ({})); let sent = 0, seen = 0;
    for (let turn = 0; turn < 10; turn++) { // par paquets de vingt
      const jobs = ((await rpc('game_mail_due', { s, essai: essai ?? null })) ?? []) as Job[]; if (!jobs.length) break;
      for (const j of jobs) { // un à un : Resend limite le nombre d'appels par seconde
        seen++; const r = await fetch('https://api.resend.com/emails', { method: 'POST', signal: AbortSignal.timeout(8000), headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json', 'idempotency-key': essai ? crypto.randomUUID() : `concours-${j.member}` }, body: JSON.stringify({ from: '"10-10.watch" <contact@10-10.watch>', to: [j.to], ...write(j, BASE) }) }).catch(() => null);
        if (r?.ok) { sent++; await r.body?.cancel(); } else { console.error('concours', r?.status ?? 'réseau', (await r?.text())?.slice(0, 200)); if (!essai) await rpc('game_mail_failed', { s, who: j.member }); }
        await new Promise((f) => setTimeout(f, 550));
      }
      if (essai || sent < seen) break;
    }
    return done(200, { envoyes: sent, sur: seen });
  } catch (e) { console.error((e as Error).message); return done(400, {}); }
});
