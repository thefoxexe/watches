// Envoie une notification sur les appareils d'un membre. Appelée par la base à chaque nouvelle activité, avec un secret qu'elle seule connaît.
import { b64, seal, vapid } from './webpush.ts';
declare const Deno: { env: { get(k: string): string | undefined }; serve(f: (r: Request) => Promise<Response>): void };

const BASE = Deno.env.get('SUPABASE_URL')!, KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, CONTACT = 'mailto:contact@10-10.watch';
const rpc = async (fn: string, body: unknown) => { const r = await fetch(`${BASE}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: KEY, authorization: `Bearer ${KEY}`, 'content-type': 'application/json' }, body: JSON.stringify(body) }); const t = await r.text(); if (!r.ok) throw new Error(`${fn} ${r.status}`); return t ? JSON.parse(t) : null; };
type Say = Record<string, string>;
const SAY: Record<string, Say> = {
  fr: { like: '@{0} aime votre photo', repost: '@{0} a reposté votre photo', comment: '@{0} a commenté votre photo', follow: '@{0} vous suit', ask: '@{0} demande à s’abonner à votre compte', accepted: '@{0} a accepté votre demande', reply: '@{0} vous a répondu', salon: 'Le salon que vous proposiez est ouvert', demande: '@{0} propose un nouveau salon', essai: 'C’est bon, vos notifications marchent.' },
  en: { like: '@{0} likes your photo', repost: '@{0} reposted your photo', comment: '@{0} commented on your photo', follow: '@{0} follows you', ask: '@{0} wants to follow you', accepted: '@{0} accepted your request', reply: '@{0} replied to you', salon: 'The room you suggested is open', demande: '@{0} suggests a new room', essai: 'All good, your notifications work.' },
  de: { like: '@{0} gefällt dein Foto', repost: '@{0} hat dein Foto geteilt', comment: '@{0} hat dein Foto kommentiert', follow: '@{0} folgt dir', ask: '@{0} möchte dir folgen', accepted: '@{0} hat deine Anfrage angenommen', reply: '@{0} hat dir geantwortet', salon: 'Der von dir vorgeschlagene Raum ist offen', demande: '@{0} schlägt einen neuen Raum vor', essai: 'Alles gut, deine Mitteilungen funktionieren.' },
  it: { like: 'A @{0} piace la tua foto', repost: '@{0} ha ricondiviso la tua foto', comment: '@{0} ha commentato la tua foto', follow: '@{0} ti segue', ask: '@{0} chiede di seguirti', accepted: '@{0} ha accettato la tua richiesta', reply: '@{0} ti ha risposto', salon: 'La stanza che hai proposto è aperta', demande: '@{0} propone una nuova stanza', essai: 'Tutto a posto, le notifiche funzionano.' },
};
interface Job { kind: string; post: string | null; thread: string | null; brand: string | null; actor: string; lang: string | null; unread: number; jwk: JsonWebKey; pub: string; subs: { id: string; endpoint: string; p256dh: string; auth: string }[] }

Deno.serve(async (req) => {
  const done = (s: number, o: unknown) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json' } });
  try {
    if (req.method !== 'POST') return done(405, {});
    const secret = req.headers.get('x-push');
    if (!secret) { // première mise en route : la paire de clés naît ici ; ensuite, cet appel ne change plus rien
      const k = (await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])) as CryptoKeyPair;
      return done(200, { neuf: await rpc('push_setup', { p: b64(await crypto.subtle.exportKey('raw', k.publicKey)), j: await crypto.subtle.exportKey('jwk', k.privateKey), u: `${BASE}/functions/v1/push` }) });
    }
    const { id } = await req.json(), j = (await rpc('push_job', { n: id, s: secret })) as Job | null; if (!j?.subs.length) return done(200, { envoyes: 0 });
    const url = j.kind === 'essai' || j.kind === 'ask' ? '/activite' : j.kind === 'demande' ? '/moderation' : j.brand ? `/salons/${j.brand}` : j.thread ? `/sujet/${j.thread}` : j.post ? `/photo/${j.post}` : `/m/${j.actor}`;
    const text = JSON.stringify({ title: '10-10', body: ((SAY[j.lang ?? 'fr'] ?? SAY.fr)[j.kind] ?? '10-10').replace('{0}', j.actor), url, tag: `${j.kind}-${j.post ?? j.thread ?? j.brand ?? j.actor}`, unread: j.unread });
    const gone: string[] = [], codes = await Promise.all(j.subs.map(async (s) => {
      try {
        const r = await fetch(s.endpoint, { method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(8000), headers: { authorization: await vapid(s.endpoint, j.pub, j.jwk, CONTACT), 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream', ttl: '86400', urgency: 'normal' }, body: (await seal(text, s.p256dh, s.auth)) as BodyInit });
        if (r.status === 404 || r.status === 410) gone.push(s.id); return r.status;
      } catch { return 0; }
    }));
    if (gone.length) await rpc('push_gone', { ids: gone }); return done(200, { codes });
  } catch (e) { console.error((e as Error).message); return done(400, {}); }
});
