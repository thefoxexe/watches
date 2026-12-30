-- Le vendeur choisit : carte, virement bancaire en euros, ou les deux. Le virement reste éteint tant que Stripe ne l'a pas accordé.
alter table public.market_settings add column wires boolean not null default false, add constraint virement_vrai check (not wires or pay = 'stripe');
alter table public.listings add column card boolean not null default true, add column wire boolean not null default true, add constraint paiement_ok check (card or (wire and currency = 'EUR'));
-- « wiring » : l'acheteur a reçu l'IBAN, l'argent est en route.
alter table public.market_orders add column wiring boolean not null default false;
grant select (card, wire), insert (card, wire), update (card, wire) on public.listings to authenticated; grant select (card, wire) on public.listings to anon; grant select (wiring) on public.market_orders to authenticated;

create function public.stripe_wires(on_ boolean) returns void language sql security definer set search_path = '' as $$ update public.market_settings set wires = on_ where one and (not on_ or (pay = 'stripe' and cards)) $$;
-- L'IBAN est donné : la montre reste réservée cinq jours, le temps que l'argent arrive.
create function public.stripe_wire(o uuid) returns boolean language plpgsql security definer set search_path = '' as $$
begin update public.market_orders set wiring = true, pay_by = now() + interval '5 days' where id = o and status = 'a_payer' and not wiring and not test; return found; end $$;
create or replace function public.stripe_order(o uuid, who uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', x.id, 'title', x.title, 'photo', x.photo, 'price', x.price, 'fee', x.fee, 'total', x.total, 'currency', x.currency, 'status', x.status, 'session', x.session, 'open', x.status = 'a_payer' and x.pay_by > now(),
    'card', private.market_card(x.seller) and coalesce(l.card, true), 'wire', private.market_card(x.seller) and s.wires and coalesce(l.wire, false) and x.currency = 'EUR')
    from public.market_orders x cross join public.market_settings s left join public.listings l on l.id = x.listing where x.id = o and x.buyer = who and not x.test $$;
create or replace function public.stripe_pending() returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'session', x.session)), '[]') from (select id, session from public.market_orders where session is not null and not test and ((pay_ref is null and created_at > now() - case when wiring then interval '21 days' else interval '2 days' end) or (net is null and paid_at > now() - interval '6 hours')) order by wiring, created_at limit 30) x $$;
revoke execute on function public.stripe_wires(boolean), public.stripe_wire(uuid) from public, anon, authenticated;
do $$ begin if exists (select 1 from pg_roles where rolname = 'service_role') then grant execute on function public.stripe_wires(boolean), public.stripe_wire(uuid) to service_role; end if; end $$;

do $do$
declare d text;
begin
  -- Le réveil : un virement attendu se relit une fois par heure, l'avis de Stripe fait le reste.
  d := pg_get_functiondef('private.stripe_wake()'::regprocedure);
  if strpos(d, '(pay_ref is null and created_at > now() - interval ''2 days'')') = 0 then raise exception 'stripe_wake : repère introuvable'; end if;
  execute replace(d, '(pay_ref is null and created_at > now() - interval ''2 days'')', '(pay_ref is null and case when wiring then created_at > now() - interval ''21 days'' and extract(minute from now()) = 0 else created_at > now() - interval ''2 days'' end)');
  -- Un achat abandonné par l'acheteur ne repart pas tout seul quand son virement arrive : il est remboursé.
  d := pg_get_functiondef('private.market_paid(uuid, text)'::regprocedure);
  if strpos(d, 'if not exists (select 1 from public.listings where id = x.listing and status = ''active'') then') = 0 then raise exception 'market_paid : repère introuvable'; end if;
  execute replace(d, 'if not exists (select 1 from public.listings where id = x.listing and status = ''active'') then', 'if (x.wiring and x.done_at < x.pay_by) or not exists (select 1 from public.listings where id = x.listing and status = ''active'') then');
  -- Carte refusée par le vendeur et virement éteint : rien à payer ici.
  d := pg_get_functiondef('public.market_buy(uuid, jsonb)'::regprocedure);
  if strpos(d, 'if not private.market_card(x.seller) then') = 0 then raise exception 'market_buy : repère introuvable'; end if;
  execute replace(d, 'if not private.market_card(x.seller) then', 'if not private.market_card(x.seller) or not (x.card or (select wires from public.market_settings)) then');
  d := pg_get_functiondef('public.market_access()'::regprocedure);
  if strpos(d, '''ready'', auth.uid()') = 0 then raise exception 'market_access : repère introuvable'; end if;
  execute replace(d, '''ready'', auth.uid()', '''wires'', s.wires, ''ready'', auth.uid()');
end $do$;
notify pgrst, 'reload schema';
