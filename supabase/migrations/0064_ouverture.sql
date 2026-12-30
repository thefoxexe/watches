-- En vrai, mais sur invitation : les annonces d'exemple et la simulation quittent la vue de tout le monde.
update public.market_settings set pay = 'stripe', phase = 'ferme', cards = false where one;
-- Le lien d'invitation : qui l'a peut entrer avant l'ouverture à tous.
alter table public.market_settings add column door text not null default substr(replace(gen_random_uuid()::text, '-', ''), 1, 12);
create function public.market_enter(code text) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.market_settings where door = code) then return false; end if;
  if auth.uid() is not null then insert into public.market_testers (member) select id from public.profiles where id = auth.uid() on conflict do nothing; end if;
  return true;
end $$;
revoke execute on function public.market_enter(text) from public; grant execute on function public.market_enter(text) to anon, authenticated;
-- La remise : en main propre, par envoi, ou les deux.
alter table public.listings add column pickup boolean not null default true, add column ships boolean not null default true,
  add constraint remise_ok check ((pickup or ships) and (ships or not abroad));
grant insert (pickup, ships), update (pickup, ships) on public.listings to authenticated;
-- Le paiement par carte suit un colis : pas de colis, pas de carte.
do $$ declare s text := pg_get_functiondef('public.market_buy(uuid,jsonb)'::regprocedure); a text := 'if not private.market_card(x.seller)'; begin
  if position(a in s) = 0 then raise exception 'market_buy : repère introuvable'; end if;
  execute replace(s, a, 'if not x.ships then raise exception ''marche_main''; end if; ' || a); end $$;
