-- Marketplace : partout, pas seulement en Suisse. Chaque annonce a son pays et sa monnaie.
-- La valeur en euros est approximative : elle ne sert qu'à trier et à filtrer (comme RATE dans src/lib/money.ts).
create function private.market_rate(cur text) returns numeric language sql immutable set search_path = '' as $$ select case cur when 'CHF' then 1.07 when 'GBP' then 1.15 when 'USD' then .86 else 1 end $$;
alter table public.listings add column currency text not null default 'CHF' check (currency in ('EUR', 'CHF', 'GBP', 'USD')), add column country text not null default 'CH' check (country ~ '^[A-Z]{2}$'), add column worth int generated always as (round(price * private.market_rate(currency))) stored;
alter table public.listings alter column currency set default 'EUR', alter column country drop default;
alter table public.market_orders add column currency text not null default 'CHF' check (currency in ('EUR', 'CHF', 'GBP', 'USD')); alter table public.market_orders alter column currency drop default;
alter table public.market_addresses alter column country drop default;
create index on public.listings (worth) where status = 'active';
grant insert (currency, country), update (currency, country) on public.listings to authenticated;

create or replace function public.market_buy(l uuid, dest jsonb) returns uuid language plpgsql security definer set search_path = '' as $$
declare me uuid := private.market_need(); x public.listings; c uuid := public.market_ask(l); p int; o uuid; land text;
begin
  select * into x from public.listings where id = l for update; land := coalesce(nullif(dest ->> 'country', ''), x.country);
  select id into o from public.market_orders where listing = l and buyer = me and status = 'a_payer' and pay_by > now();
  if o is null then
    if x.status <> 'active' or private.apart(me, x.seller) then raise exception 'marche_pris'; end if;
    select amount into p from public.market_offers where chat = c and status = 'acceptee' and ends_at > now() order by created_at desc limit 1; p := coalesce(p, x.price) * 100;
    insert into public.market_orders (listing, chat, buyer, seller, title, photo, price, currency, fee, test)
      values (l, c, me, x.seller, btrim((select name from public.brands where slug = x.brand) || ' ' || x.model), x.photos -> 0 ->> 'p', p, x.currency, round(p * private.market_fee(me) / 10000.0), x.test) returning id into o;
    update public.listings set status = 'reservee' where id = l;
  end if;
  if land <> x.country and not x.abroad then raise exception 'marche_adresse'; end if;
  insert into public.market_addresses ("order", name, street, zip, city, country) values (o, btrim(dest ->> 'name'), btrim(dest ->> 'street'), btrim(dest ->> 'zip'), btrim(dest ->> 'city'), land)
    on conflict ("order") do update set name = excluded.name, street = excluded.street, zip = excluded.zip, city = excluded.city, country = excluded.country;
  return o;
exception when check_violation or not_null_violation then raise exception 'marche_adresse';
end $$;

-- La démonstration, un peu partout elle aussi.
drop function public.market_sample(); drop function private.market_ad(uuid, text, text, int, text, int, text, boolean, boolean, boolean, text, text, interval);
create function private.market_ad(who uuid, b text, m text, y int, s text, p int, cur text, pic text, bx boolean, pap boolean, abr boolean, plc text, land text, t text, ago_ interval) returns uuid language sql security definer set search_path = '' as $$
  insert into public.listings (seller, brand, model, year, state, price, currency, photos, box, papers, abroad, place, country, body, test, created_at)
  select who, b, m, y, s, p, cur, jsonb_build_array(jsonb_build_object('p', 'montres/' || pic || '.jpg', 'w', 1000, 'h', 1000)), bx, pap, abr, plc, land, t, true, now() - ago_
  where exists (select 1 from public.profiles where id = who) and exists (select 1 from public.brands where slug = b) returning id $$;
create or replace function private.market_seed() returns void language plpgsql security definer set search_path = '' as $$
declare d text := '00000000-0000-4000-8000-10000000000';
begin
  perform private.market_ad((d || '1')::uuid, 'rolex', 'Submariner Date', 2019, 'excellent', 11200, 'EUR', 'submariner', true, true, true, 'Paris', 'FR', 'Portée le week-end, jamais polie. Toute petite trace sur le fermoir.', interval '3 hours');
  perform private.market_ad((d || '4')::uuid, 'omega', 'Speedmaster Professional', 2016, 'tres-bon', 4650, 'EUR', 'speedmaster-noire', true, true, true, 'Milan', 'IT', 'Révisée en 2024, facture dans la boîte. Verre hésalite repoli.', interval '9 hours');
  perform private.market_ad((d || '2')::uuid, 'grand-seiko', 'Heritage', 2021, 'excellent', 3400, 'GBP', 'grand-seiko', true, true, true, 'Londres', 'GB', 'Cadran clair, difficile à photographier tellement il change avec la lumière.', interval '1 day');
  perform private.market_ad((d || '3')::uuid, 'nomos-glashutte', 'Club Campus', 2022, 'excellent', 1150, 'EUR', 'nomos', true, true, true, 'Berlin', 'DE', 'Cadran bleu, petite seconde orange. Je la vends parce que je porte toujours la même autre montre.', interval '2 days');
  perform private.market_ad((d || '6')::uuid, 'tudor', 'Pelagos', 2018, 'bon', 2950, 'EUR', 'tudor-pelagos', false, true, false, 'Lyon', 'FR', 'La bleue, en titane. Elle a plongé, elle a vécu, tout fonctionne parfaitement.', interval '3 days');
  perform private.market_ad((d || '7')::uuid, 'seiko', 'SKX007', 2013, 'bon', 420, 'USD', 'seiko-skx', false, false, true, 'New York', 'US', 'Bracelet Jubilé d’origine. Avance de six secondes par jour.', interval '4 days');
  perform private.market_ad((d || '5')::uuid, 'jaeger-lecoultre', 'Reverso', 1996, 'tres-bon', 5200, 'CHF', 'reverso', true, false, true, 'Genève', 'CH', 'Achetée d’occasion il y a dix ans. Bracelet changé cet automne.', interval '5 days');
  perform private.market_ad((d || '1')::uuid, 'breitling', 'Superocean Heritage Chronographe', 2015, 'tres-bon', 3400, 'EUR', 'superocean', true, true, true, 'Bruxelles', 'BE', 'Belle présence au poignet. Quelques micro-rayures sur la boucle.', interval '6 days');
  perform private.market_ad((d || '3')::uuid, 'tissot', 'Tradition Chronographe', 2020, 'excellent', 290, 'EUR', 'tissot', true, true, true, 'Madrid', 'ES', 'Cadeau peu porté, pile changée en novembre.', interval '7 days');
  perform private.market_ad((d || '2')::uuid, 'longines', 'HydroConquest', 2017, 'tres-bon', 690, 'EUR', 'longines', false, true, true, 'Vienne', 'AT', 'Trois maillons en plus. Aiguilles et lunette impeccables.', interval '8 days');
  perform private.market_ad((d || '4')::uuid, 'hamilton', 'Vintage à remontage manuel', 1965, 'a-reviser', 240, 'EUR', 'hamilton', false, false, true, 'Amsterdam', 'NL', 'Elle marche mais s’arrête la nuit : à réviser. Prix en conséquence.', interval '10 days');
  perform private.market_ad((d || '7')::uuid, 'casio', 'G-Shock GA-2100', 2023, 'neuve', 85, 'EUR', 'g-shock-2100', true, true, true, 'Lisbonne', 'PT', 'Reçue en double, jamais portée.', interval '12 days');
end $$;
create function public.market_sample(cur text, land text) returns uuid language plpgsql security definer set search_path = '' as $$
declare me uuid := private.market_need();
begin
  if not private.market_test() then raise exception 'marche_etat'; end if;
  if (select count(*) from public.listings where seller = me and created_at > now() - interval '1 hour') >= 20 then raise exception 'trop_rapide'; end if;
  return private.market_ad(me, 'omega', 'Seamaster Planet Ocean Chronographe', 2014, 'tres-bon', 3600, cur, 'planet-ocean-chrono', true, true, true, '', land, 'Révisée l’an dernier. Bracelet acier complet, une petite trace sur la lunette.', interval '0');
end $$;
-- L'acheteur simulé habite le pays de l'annonce, ou Paris ; le vendeur simulé envoie par DHL.
create function private.market_home(land text, abroad boolean) returns jsonb language sql immutable set search_path = '' as $$
  select jsonb_build_object('name', 'Camille Martin') || case land when 'CH' then '{"street":"Rue du Rhône 42","zip":"1204","city":"Genève","country":"CH"}'::jsonb when 'GB' then '{"street":"24 Baker Street","zip":"W1U 3BW","city":"London","country":"GB"}' when 'US' then '{"street":"350 5th Avenue","zip":"10118","city":"New York","country":"US"}' when 'DE' then '{"street":"Torstraße 12","zip":"10119","city":"Berlin","country":"DE"}' when 'IT' then '{"street":"Via Torino 8","zip":"20123","city":"Milano","country":"IT"}'
    else jsonb_build_object('street', '12 rue des Lilas', 'zip', '75011', 'city', 'Paris', 'country', case when abroad then 'FR' else land end) end $$;
do $$ declare s text := pg_get_functiondef('public.market_play(text,uuid)'::regprocedure); a text[][] := array[
  [$a$'{"name":"Camille Rochat","street":"Rue du Simplon 12","zip":"1006","city":"Lausanne","country":"CH"}'$a$, $a$private.market_home(x.country, x.abroad)$a$],
  [$a$'La Poste', '99.60.' || lpad((floor(random() * 1e6))::int::text, 6, '0') || '.' || lpad((floor(random() * 1e8))::int::text, 8, '0')$a$, $a$'DHL', 'JD0146' || lpad((floor(random() * 1e8))::int::text, 8, '0')$a$]];
begin
  for i in 1 .. 2 loop if position(a[i][1] in s) = 0 then raise exception 'texte introuvable : %', a[i][1]; end if; s := replace(s, a[i][1], a[i][2]); end loop; execute s;
end $$;
delete from public.listings l where l.test and private.demo(l.seller) and not exists (select 1 from public.market_orders o where o.listing = l.id);
select private.market_seed();
revoke execute on function private.market_rate(text), private.market_ad(uuid, text, text, int, text, int, text, text, boolean, boolean, boolean, text, text, text, interval), private.market_home(text, boolean), public.market_sample(text, text) from public, anon, authenticated;
grant execute on function private.market_rate(text), public.market_sample(text, text) to authenticated;
