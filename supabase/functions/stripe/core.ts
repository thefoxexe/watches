// Tout ce qui touche à l'argent : page de paiement, compte du vendeur, virements, remboursements. La clé Stripe ne sort jamais d'ici.
export interface Env { base: string; service: string; key: string; site: string; api: string }
type Any = Record<string, any>;
const HEAD = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, apikey, content-type, x-client-info', 'access-control-allow-methods': 'POST, OPTIONS' };
const out = (code: number, body: unknown) => new Response(JSON.stringify(body), { status: code, headers: { ...HEAD, 'content-type': 'application/json' } });
/** Les pays où Stripe peut virer depuis une plateforme suisse. */
export const PAYS = new Set(['AT', 'AU', 'BE', 'BG', 'CA', 'CH', 'CY', 'CZ', 'DE', 'DK', 'EE', 'ES', 'FI', 'FR', 'GB', 'GR', 'HR', 'HU', 'IE', 'IT', 'LI', 'LT', 'LU', 'LV', 'MT', 'NL', 'NO', 'PL', 'PT', 'RO', 'SE', 'SG', 'SI', 'SK', 'US']);
const AVIS = ['checkout.session.completed', 'checkout.session.async_payment_succeeded', 'charge.dispute.created', 'charge.dispute.closed'];
class Refus extends Error { code: string; at: string; log: string; constructor(m: string, code = '', at = '', log = '') { super(m); this.code = code; this.at = at; this.log = log; } }

/** La part du vendeur dans la monnaie encaissée : le prix, moins les frais de carte. */
export const part = (gross: number, fee: number, price: number, total: number) => Math.round((gross * price) / total) - fee;
/** Le virement européen, avec un IBAN du pays le plus proche de l'acheteur. */
const virement = (lang: string) => ({ funding_type: 'bank_transfer', bank_transfer: { type: 'eu_bank_transfer', eu_bank_transfer: { country: lang === 'de' ? 'DE' : lang === 'en' ? 'IE' : 'FR' } } });
/** { a: { b: 1 } } devient a[b]=1, comme Stripe l'attend. */
export function form(o: Any, at = '', to = new URLSearchParams()) { for (const [k, v] of Object.entries(o)) { const n = at ? `${at}[${k}]` : k; if (v === undefined || v === null) continue; if (typeof v === 'object') form(v, n, to); else to.append(n, String(v)); } return to; }

export function make(env: Env) {
  const rpc = async (fn: string, body: Any = {}) => { const r = await fetch(`${env.base}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: env.service, authorization: `Bearer ${env.service}`, 'content-type': 'application/json' }, body: JSON.stringify(body) }), t = await r.text(); if (!r.ok) throw new Error(`${fn} ${r.status} ${t.slice(0, 200)}`); return t ? JSON.parse(t) : null; };
  const call = async (path: string, body?: Any, once?: string, as?: string): Promise<Any> => {
    if (!/^(sk|rk)_live_/.test(env.key)) throw new Refus('marche_cle');
    const r = await fetch(`${env.api}/v1/${path}`, { method: body ? 'POST' : 'GET', headers: { authorization: `Bearer ${env.key}`, 'stripe-version': '2024-06-20', ...(as && { 'stripe-account': as }), ...(body && { 'content-type': 'application/x-www-form-urlencoded' }), ...(once && { 'idempotency-key': once }) }, body: body && form(body).toString() });
    // Stripe rejoue un ancien refus pendant un jour pour le même numéro anti-doublon : rien n'a été créé, on redemande donc avec un numéro neuf, le même pendant une minute.
    if (once && r.status >= 400 && r.status < 500 && r.headers.get('idempotent-replayed') === 'true' && !once.includes('~')) return call(path, body, `${once}~${Math.floor(Date.now() / 60000)}`);
    const d = await r.json().catch(() => ({})); if (!r.ok) throw new Refus(String(d.error?.message ?? `Stripe ${r.status}`), String(d.error?.code ?? ''), `${body ? 'POST' : 'GET'} /v1/${path.split('?')[0]}`, String(d.error?.request_log_url ?? '')); return d;
  };
  const who = async (r: Request) => { const a = r.headers.get('authorization') ?? ''; if (!a) return null; const u = await fetch(`${env.base}/auth/v1/user`, { headers: { apikey: env.service, authorization: a } }); return u.ok ? ((await u.json()) as { id: string; email?: string }) : null; };

  /** Demande à Stripe où en est une page de paiement, et l'inscrit chez nous si c'est payé. */
  const confirm = async (order: string, session: string) => {
    const s = await call(`checkout/sessions/${session}?expand[]=payment_intent.latest_charge.balance_transaction`);
    if (s.client_reference_id !== order || s.livemode !== true) return 'autre';
    if (s.payment_status === 'paid') { const pi = s.payment_intent, c = pi.latest_charge, b = c?.balance_transaction; await rpc('stripe_paid', { o: order, pi: pi.id, ch: c?.id ?? null, sum_: pi.amount_received, cur: pi.currency, n: null, n_cur: null }); if (b?.amount && s.metadata?.price) { const n = part(b.amount, b.fee, +s.metadata.price, s.amount_total); if (n > 0) await rpc('stripe_net', { o: order, n, cur: b.currency }); } return 'paye'; }
    if (s.status === 'expired') { await rpc('stripe_session', { o: order, s: null, until_: null }); return 'expire'; }
    if (s.status === 'open') return s.url;
    // La page est validée sans argent : l'acheteur a reçu l'IBAN, on garde la montre le temps du virement.
    const how = s.payment_intent?.next_action?.display_bank_transfer_instructions?.hosted_instructions_url; if (how) { await rpc('stripe_wire', { o: order }); return how; }
    return 'attente';
  };
  const pay = async (me: { id: string; email?: string }, order: string, lang: string) => {
    let x = await rpc('stripe_order', { o: order, who: me.id }); if (!x) throw new Refus('marche_etat');
    if (x.session) { const r = await confirm(order, x.session); if (r === 'paye') return { paid: true }; if (r.startsWith('https://')) return { url: r }; if (r === 'attente') return { wait: true }; x = await rpc('stripe_order', { o: order, who: me.id }); }
    if (!x.open) throw new Refus('marche_etat'); if (!x.card && !x.wire) throw new Refus('marche_carte');
    const end = Math.floor(Date.now() / 1000) + 31 * 60, line = (name: string, sum: number) => ({ quantity: 1, price_data: { currency: x.currency.toLowerCase(), unit_amount: sum, product_data: { name } } }), page = `${env.site}/marketplace/commandes/${order}`;
    // Un client Stripe par commande : l'IBAN n'appartient qu'à elle, un virement en retard ne peut pas en payer une autre.
    const client = x.wire ? (await call('customers', { email: me.email, metadata: { order } }, `client-${order}`)).id : '';
    const s = await call('checkout/sessions', { mode: 'payment', payment_method_types: [...(x.wire ? ['customer_balance'] : []), ...(x.card ? ['card'] : [])], locale: ['fr', 'en', 'de', 'it'].includes(lang) ? lang : 'auto', client_reference_id: order, metadata: { order, price: x.price }, ...(client ? { customer: client } : { customer_email: me.email }), expires_at: end, adaptive_pricing: { enabled: false },
      line_items: [line(x.title, x.price), line(({ en: 'Service fee', de: 'Servicegebühr', it: 'Commissione di servizio' } as Any)[lang] ?? 'Frais de service', x.fee)],
      payment_method_options: { ...(x.card && { card: { request_three_d_secure: 'any' } }), ...(x.wire && { customer_balance: virement(lang) }) }, // la banque vérifie l'acheteur : la fraude n'est plus pour nous
      payment_intent_data: { transfer_group: order, metadata: { order }, description: `10-10 : ${x.title}` }, success_url: `${page}?paye`, cancel_url: page });
    if (!(await rpc('stripe_session', { o: order, s: s.id, until_: new Date(end * 1000).toISOString() }))) { await call(`checkout/sessions/${s.id}/expire`, {}).catch(() => {}); throw new Refus('marche_etat'); }
    return { url: s.url };
  };

  const refresh = async (id: string, account: string) => { const a = await call(`accounts/${account}`), ready = a.capabilities?.transfers === 'active' && !!a.payouts_enabled, bank = String(a.external_accounts?.data?.[0]?.last4 ?? ''); await rpc('stripe_account_save', { who: id, acct: a.id, land: a.country, sent_: !!a.details_submitted, ready_: ready, bank_: bank }); return { sent: !!a.details_submitted, ready }; };
  const open = async (id: string, land: string) => {
    const m = await rpc('stripe_account', { who: id }); if (!m) throw new Refus('marche_ferme'); if (m.account && (m.sent || !land || m.country === land)) return { account: m.account as string, sent: m.sent as boolean };
    if (!PAYS.has(land)) throw new Refus('marche_pays');
    const a = await call('accounts', { country: land, business_type: 'individual', controller: { stripe_dashboard: { type: 'express' }, fees: { payer: 'application' }, losses: { payments: 'application' }, requirement_collection: 'stripe' }, capabilities: { transfers: { requested: true }, card_payments: { requested: true } }, business_profile: { mcc: '5931', url: `${env.site}/m/${m.handle}`, product_description: 'Vente de montres personnelles entre passionnés sur 10-10' }, metadata: { member: id } }, `compte2-${id}-${land}`);
    await rpc('stripe_account_save', { who: id, acct: a.id, land, sent_: false, ready_: false, bank_: '' }); return { account: a.id as string, sent: false };
  };
  const seller = async (id: string, land: string) => {
    const a = await open(id, land), back = `${env.site}/marketplace/portefeuille`;
    if (a.sent) { const r = await refresh(id, a.account); if (r.ready) return { url: (await call(`accounts/${a.account}/login_links`, {})).url }; }
    return { url: (await call('account_links', { account: a.account, type: 'account_onboarding', refresh_url: `${back}?stripe=encore`, return_url: `${back}?stripe=retour` })).url };
  };

  const job = async (j: Any) => {
    const pi = await call(`payment_intents/${j.pi}?expand[]=latest_charge.balance_transaction`), c = pi.latest_charge, b = c?.balance_transaction;
    if (j.kind === 'rembourser') { if (c.refunded) return c.id; try { return (await call('refunds', { payment_intent: j.pi, metadata: { order: j.order } }, `rembourser-${j.order}`)).id; } catch (e) { if (e instanceof Refus && e.code === 'charge_already_refunded') return c.id; throw e; } }
    if (j.contested) throw new Refus('Paiement contesté'); if (c.refunded || c.amount_refunded) throw new Refus('Paiement déjà remboursé'); if (!j.account) throw new Refus('Le vendeur n’a pas de compte Stripe'); if (!b?.amount) throw new Refus('Paiement pas encore réglé par Stripe');
    // Une clé anti-doublon ne vit qu'un jour : on regarde d'abord si le virement existe déjà.
    const was = (await call(`transfers?transfer_group=${j.order}&limit=5`)).data.find((t: Any) => t.metadata?.order === j.order && !t.reversed); if (was) return was.id;
    const n = part(b.amount, b.fee, j.price, j.total); if (n <= 0) throw new Refus('Montant trop petit après les frais');
    const t = await call('transfers', { amount: n, currency: b.currency, destination: j.account, source_transaction: c.id, metadata: { order: j.order }, description: `10-10 : ${j.title}` }, `virer-${j.order}`);
    await rpc('stripe_net', { o: j.order, n, cur: b.currency }); return t.id;
  };
  /** Où en est un retrait : le jour où l'argent devient disponible, puis le virement que Stripe envoie de lui-même à la banque. */
  const follow = async (m: Any) => {
    const t = await call(`transfers/${m.ref}?expand[]=destination_payment.balance_transaction`), py = t.destination_payment, ready = py?.balance_transaction?.available_on as number | undefined, date = (s?: number) => (s ? new Date(s * 1000).toISOString().slice(0, 10) : null); if (!ready) return;
    let po: Any | undefined;
    if (ready * 1000 <= Date.now()) try { for (const x of (await call(`payouts?limit=30&created[gte]=${t.created}`, undefined, undefined, m.account)).data) if (x.status !== 'canceled' && (await call(`balance_transactions?payout=${x.id}&limit=100`, undefined, undefined, m.account)).data.some((b: Any) => b.source === py.id)) { po = x; break; } } catch (e) { console.error('retrait', m.id, (e as Error).message); }
    await rpc('stripe_move_save', { p: m.id, due: date(ready), sent: date(po?.created), eta_: date(po?.arrival_date), paid: po?.status === 'paid', bad: po?.status === 'failed' });
  };
  const run = async () => {
    for (const p of await rpc('stripe_pending')) await confirm(p.id, p.session).catch((e) => console.error('paiement', p.id, e.message));
    for (const j of await rpc('stripe_jobs')) { let ref = null, error = null; try { ref = await job(j); } catch (e) { error = (e as Error).message || 'erreur'; } await rpc('stripe_job_done', { j: j.id, ref_: ref, error_: error }); }
    for (const m of await rpc('stripe_moves')) if (m.ref) await follow(m).catch((e) => console.error('retrait', m.id, e.message));
  };
  /** Un avis de Stripe. On n'en croit que le numéro : le contenu est relu chez Stripe avec notre clé. */
  const hook = async (id: string) => {
    let e: Any; try { e = await call(`events/${id}`); } catch (x) { if (x instanceof Refus && /No such/i.test(x.message)) return; throw x; } const o = e.data?.object ?? {};
    if (/^checkout\.session\.(completed|async_payment_succeeded)$/.test(e.type) && o.client_reference_id && o.metadata?.order) await confirm(o.client_reference_id, o.id);
    else if ((e.type === 'charge.dispute.created' || e.type === 'charge.dispute.closed') && o.payment_intent) { const d = await call(`disputes/${o.id}`); await rpc('stripe_contest', { pi: d.payment_intent, on_: !['won', 'warning_closed'].includes(d.status) }); }
  };
  /** Le bouton « Activer la carte » de la gestion : vérifie la clé et Connect, demande les avis de Stripe, puis ouvre. */
  const setup = async (me: string, on: boolean, land: string) => {
    if (!(await rpc('stripe_account', { who: me }))?.team) throw new Refus('interdit'); if (!on) { await rpc('stripe_wires', { on_: false }); await rpc('stripe_cards', { on_: false }); return { cards: false }; }
    await open(me, land); const url = `${env.base}/functions/v1/stripe`;
    if (!(await call('webhook_endpoints?limit=100')).data.some((w: Any) => w.url === url && w.status === 'enabled')) await call('webhook_endpoints', { url, enabled_events: AVIS, description: 'Marketplace 10-10', api_version: '2024-06-20' });
    await call('transfers?limit=1'); await call('refunds?limit=1'); await call('checkout/sessions?limit=1'); await rpc('stripe_cards', { on_: true }); return { cards: true };
  };

  /** Le bouton « Activer le virement » : une vraie page de paiement est demandée à Stripe, puis fermée aussitôt. S'il la refuse, son message s'affiche et rien ne s'ouvre. */
  const wires = async (me: string, on: boolean) => {
    if (!(await rpc('stripe_account', { who: me }))?.team) throw new Refus('interdit'); if (!on) { await rpc('stripe_wires', { on_: false }); return { wires: false }; }
    const c = await call('customers', { description: 'Essai du virement 10-10' }, `essai-virement-${me}`);
    const s = await call('checkout/sessions', { mode: 'payment', payment_method_types: ['customer_balance'], customer: c.id, line_items: [{ quantity: 1, price_data: { currency: 'eur', unit_amount: 10000, product_data: { name: 'Essai du virement' } } }], payment_method_options: { customer_balance: virement('fr') }, success_url: env.site, cancel_url: env.site });
    await call(`checkout/sessions/${s.id}/expire`, {});
    const w = (await call('webhook_endpoints?limit=100')).data.find((x: Any) => x.url === `${env.base}/functions/v1/stripe` && x.status === 'enabled'); if (!w) throw new Refus('Activez d’abord la carte'); await call(`webhook_endpoints/${w.id}`, { enabled_events: AVIS });
    await rpc('stripe_wires', { on_: true }); return { wires: true };
  };

  return async (r: Request) => {
    if (r.method === 'OPTIONS') return new Response('ok', { headers: HEAD }); if (r.method !== 'POST') return out(405, { error: 'POST' });
    let b: Any; try { b = JSON.parse((await r.text()).slice(0, 200000)); } catch { return out(400, { error: 'json' }); }
    try {
      if (b.object === 'event') { if (/^evt_\w{8,80}$/.test(b.id)) await hook(b.id); return out(200, { ok: true }); }
      if (b.act === 'run') { await run(); return out(200, { ok: true }); }
      const me = await who(r); if (!me) return out(401, { error: 'marche_ferme' });
      if (b.act === 'pay' && /^[0-9a-f-]{36}$/.test(b.order)) return out(200, await pay(me, b.order, String(b.lang ?? '')));
      if (b.act === 'check') { const a = await rpc('stripe_account', { who: me.id }); return out(200, a?.account ? await refresh(me.id, a.account) : { sent: false, ready: false }); }
      if (b.act === 'sell') return out(200, await seller(me.id, String(b.land ?? '')));
      if (b.act === 'setup') return out(200, await setup(me.id, b.on !== false, String(b.land ?? 'CH')));
      if (b.act === 'wires') return out(200, await wires(me.id, b.on !== false));
      return out(400, { error: 'act' });
    } catch (e) { const m = (e as Error).message; console.error(b.act ?? b.type, m, e instanceof Refus ? `${e.at} ${e.code}` : ''); const known = e instanceof Refus && /^(marche_\w+|interdit)$/.test(m); return out(known ? 400 : 502, { error: known ? m : 'marche_panne', ...(/^(setup|wires)$/.test(b.act) && { detail: m, ...(e instanceof Refus && { at: e.at, log: e.log }) }) }); }
  };
}
