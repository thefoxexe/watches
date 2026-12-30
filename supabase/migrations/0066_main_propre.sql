-- La remise en main propre, payée par carte : l'acheteur confirme dans l'application, et la vente est finie.
alter table public.market_orders add column hand boolean not null default false;

-- Le vendeur dit « remise », l'acheteur confirme. Si l'acheteur confirme le premier, c'est fini tout de suite.
create function public.market_hand(o uuid) returns void language plpgsql security definer set search_path = '' as $$
declare x public.market_orders;
begin
  if auth.uid() is null then raise exception 'marche_ferme'; end if;
  select * into x from public.market_orders where id = o and auth.uid() in (buyer, seller) for update;
  if x.id is null or x.status <> 'payee' then raise exception 'marche_etat'; end if;
  update public.market_orders set hand = true, status = 'envoyee', shipped_at = now(), confirm_by = now() + make_interval(days => (select confirm_days from public.market_settings)) where id = o;
  perform private.market_fact(x.chat, 'remis');
  if auth.uid() = x.buyer then perform private.market_end(o, false, x.buyer); else perform private.market_tell(x.buyer, x.seller, 'm_rappel', x.chat, o); end if;
end $$;
revoke execute on function public.market_hand(uuid) from public, anon; grant execute on function public.market_hand(uuid) to authenticated;

-- Un envoi se prouve par un numéro de suivi, ou par la photo de la quittance.
do $$ declare s text := pg_get_functiondef('public.market_ship(uuid,text,text,text)'::regprocedure); a text := 'if coalesce(btrim(by_), '''') = '''' or char_length(coalesce(btrim(no_), '''')) < 4 then raise exception ''marche_suivi''; end if;'; begin
  if position(a in s) = 0 then raise exception 'market_ship : repère introuvable'; end if;
  s := replace(s, a, 'by_ := coalesce(btrim(by_), ''''); no_ := coalesce(btrim(no_), ''''); if x.hand and x.status = ''envoyee'' then raise exception ''marche_etat''; end if;
  if p = '''' and x.receipt = '''' and (by_ = '''' or char_length(no_) < 4) then raise exception ''marche_suivi''; end if;');
  s := replace(s, 'set status = ''envoyee'', shipped_at', 'set hand = false, status = ''envoyee'', shipped_at'); execute s; end $$;

-- À l'achat, « en main propre » ne demande pas d'adresse. Une montre qui ne s'envoie pas se paie ainsi par carte aussi.
do $$ declare s text := pg_get_functiondef('public.market_buy(uuid,jsonb)'::regprocedure); r text[]; t text[][] := array[
  ['if not x.ships then raise exception ''marche_main''; end if;', ''],
  ['  if land <> x.country and not x.abroad', '  if coalesce((dest ->> ''hand'')::boolean, false) then
    if not x.pickup then raise exception ''marche_adresse''; end if; delete from public.market_addresses where "order" = o; update public.market_orders set hand = true where id = o; return o; end if;
  if not x.ships then raise exception ''marche_main''; end if; update public.market_orders set hand = false where id = o and hand;
  if land <> x.country and not x.abroad']]; begin
  foreach r slice 1 in array t loop if position(r[1] in s) = 0 then raise exception 'market_buy : repère introuvable'; end if; s := replace(s, r[1], r[2]); end loop; execute s; end $$;
-- Le temps de se voir : deux semaines au lieu de cinq jours.
do $$ declare s text := pg_get_functiondef('private.market_paid(uuid,text)'::regprocedure); a text := 'make_interval(days => (select ship_days from public.market_settings))'; begin
  if position(a in s) = 0 then raise exception 'market_paid : repère introuvable'; end if; execute replace(s, a, 'make_interval(days => case when x.hand then 14 else (select ship_days from public.market_settings) end)'); end $$;
-- Une remise que l'acheteur ne confirme pas ne se paie pas toute seule : 10-10 regarde.
do $$ declare s text := pg_get_functiondef('private.market_tick()'::regprocedure); a text := 'loop perform private.market_end(x.id, false, null); n := n + 1; end loop;'; begin
  if position(a in s) = 0 then raise exception 'market_tick : repère introuvable'; end if;
  execute replace(s, a, 'loop
    if x.hand then
      update public.market_orders set status = ''litige'', why = ''L’acheteur n’a pas confirmé la remise en main propre.'', disputed_at = now() where id = x.id; perform private.market_fact(x.chat, ''litige'');
      perform private.market_tell(x.buyer, x.seller, ''m_rappel'', x.chat, x.id); insert into public.notifications (member, actor, kind, "order") select t.member, coalesce(x.buyer, x.seller, t.member), ''m_juge'', x.id from private.team t;
    else perform private.market_end(x.id, false, null); end if; n := n + 1; end loop;'); end $$;

-- Le montant net manque parfois juste après le paiement : on le redemande à Stripe le même jour.
create or replace function public.stripe_pending() returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'session', x.session)), '[]') from (select id, session from public.market_orders where session is not null and not test and ((pay_ref is null and created_at > now() - interval '2 days') or (net is null and paid_at > now() - interval '6 hours')) order by created_at limit 30) x $$;
do $$ declare s text := pg_get_functiondef('private.stripe_wake()'::regprocedure); a text := 'session is not null and pay_ref is null and not test and created_at > now() - interval ''2 days'''; begin
  if position(a in s) = 0 then raise exception 'stripe_wake : repère introuvable'; end if; execute replace(s, a, 'session is not null and not test and ((pay_ref is null and created_at > now() - interval ''2 days'') or (net is null and paid_at > now() - interval ''6 hours''))'); end $$;
notify pgrst, 'reload schema';
