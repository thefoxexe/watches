-- Marketplace : tout le parcours, fermé au public. Le paiement est en essai tant que Stripe n'est pas relié, et on ne peut pas ouvrir sans lui.
create table public.market_settings (
  one boolean primary key default true check (one),
  phase text not null default 'ferme' check (phase in ('ferme', 'fondateurs', 'ouvert')),
  pay text not null default 'essai' check (pay in ('essai', 'stripe')),
  fee int not null default 500, fee_low int not null default 200, low_after int not null default 10, -- en centièmes de pour cent
  ship_days int not null default 5, confirm_days int not null default 10,
  constraint pas_sans_stripe check (phase = 'ferme' or pay = 'stripe')
);
insert into public.market_settings default values;
create table public.market_testers (member uuid primary key references public.profiles on delete cascade, created_at timestamptz not null default now());

create function private.market_test() returns boolean language sql stable security definer set search_path = '' as $$ select pay = 'essai' from public.market_settings $$;
-- Qui entre : tout le monde une fois ouvert, les cent fondateurs juste avant, l'équipe et ses testeurs d'ici là.
create function private.market_in() returns boolean language sql stable security definer set search_path = '' as $$
  select s.phase = 'ouvert' or private.is_team() or exists (select 1 from public.market_testers where member = auth.uid())
    or (s.phase = 'fondateurs' and exists (select 1 from public.profiles where id = auth.uid() and num <= 100)) from public.market_settings s $$;

create table public.listings (
  id uuid primary key default gen_random_uuid(),
  seller uuid not null default auth.uid() references public.profiles on delete cascade,
  watch uuid references public.watches on delete set null,
  brand text not null references public.brands,
  model text not null check (char_length(btrim(model)) between 1 and 60),
  ref text not null default '' check (char_length(ref) <= 40),
  year int check (year between 1700 and 2100),
  state text not null check (state in ('neuve', 'excellent', 'tres-bon', 'bon', 'a-reviser')),
  box boolean not null default false, papers boolean not null default false, abroad boolean not null default false,
  price int not null check (price between 20 and 500000), -- francs entiers
  body text not null default '' check (char_length(body) <= 2000),
  place text not null default '' check (char_length(place) <= 60),
  photos jsonb not null check (private.slides_ok(photos, seller, 10) and jsonb_array_length(photos) > 0),
  status text not null default 'active' check (status in ('active', 'reservee', 'vendue', 'retiree')),
  test boolean not null default private.market_test(),
  created_at timestamptz not null default now()
);
create index on public.listings (created_at desc) where status = 'active';
create index on public.listings (seller, created_at desc); create index on public.listings (brand); create index on public.listings (watch);
create table public.market_saves (
  member uuid not null default auth.uid() references public.profiles on delete cascade, listing uuid not null references public.listings on delete cascade,
  created_at timestamptz not null default now(), primary key (member, listing)
);
create index on public.market_saves (listing);
create table public.market_chats (
  id uuid primary key default gen_random_uuid(), listing uuid not null references public.listings on delete cascade,
  buyer uuid not null references public.profiles on delete cascade, seller uuid not null references public.profiles on delete cascade,
  buyer_seen timestamptz not null default now(), seller_seen timestamptz not null default now(), last_at timestamptz not null default now(), created_at timestamptz not null default now(),
  unique (listing, buyer), check (buyer <> seller)
);
create index on public.market_chats (buyer, last_at desc); create index on public.market_chats (seller, last_at desc);
create table public.market_offers (
  id uuid primary key default gen_random_uuid(), chat uuid not null references public.market_chats on delete cascade,
  author uuid not null references public.profiles on delete cascade, amount int not null check (amount between 20 and 500000),
  status text not null default 'ouverte' check (status in ('ouverte', 'acceptee', 'refusee', 'retiree', 'expiree')),
  ends_at timestamptz not null default now() + interval '48 hours', created_at timestamptz not null default now()
);
create unique index on public.market_offers (chat) where status = 'ouverte'; create index on public.market_offers (chat, created_at); create index on public.market_offers (author);
create table public.market_messages (
  id bigint generated always as identity primary key, chat uuid not null references public.market_chats on delete cascade,
  author uuid references public.profiles on delete cascade, kind text not null default 'mot' check (kind in ('mot', 'photo', 'offre', 'fait')),
  body text not null default '' check (char_length(body) <= 1000), offer uuid references public.market_offers on delete cascade, created_at timestamptz not null default now()
);
create index on public.market_messages (chat, id); create index on public.market_messages (author, created_at); create index on public.market_messages (offer);
-- Une commande survit à l'annonce et aux comptes : elle garde son titre, sa photo et ses montants, en centimes.
create table public.market_orders (
  id uuid primary key default gen_random_uuid(),
  listing uuid references public.listings on delete set null, chat uuid references public.market_chats on delete set null,
  buyer uuid references public.profiles on delete set null, seller uuid references public.profiles on delete set null,
  title text not null, photo text not null, price int not null check (price > 0), fee int not null check (fee >= 0), total int generated always as (price + fee) stored,
  status text not null default 'a_payer' check (status in ('a_payer', 'payee', 'envoyee', 'terminee', 'litige', 'remboursee', 'annulee')),
  test boolean not null, pay_ref text unique, carrier text not null default '' check (char_length(carrier) <= 40), track text not null default '' check (char_length(track) <= 60),
  why text not null default '' check (char_length(why) <= 1000), verdict text not null default '' check (char_length(verdict) <= 1000), reminded boolean not null default false,
  pay_by timestamptz not null default now() + interval '30 minutes', ship_by timestamptz, confirm_by timestamptz,
  paid_at timestamptz, shipped_at timestamptz, disputed_at timestamptz, done_at timestamptz, created_at timestamptz not null default now()
);
create unique index on public.market_orders (listing) where status in ('a_payer', 'payee', 'envoyee', 'litige', 'terminee');
create index on public.market_orders (buyer, created_at desc); create index on public.market_orders (seller, created_at desc); create index on public.market_orders (chat); create index on public.market_orders (status);
create table public.market_addresses (
  "order" uuid primary key references public.market_orders on delete cascade,
  name text not null check (char_length(btrim(name)) between 2 and 80), street text not null check (char_length(btrim(street)) between 3 and 120),
  zip text not null check (char_length(btrim(zip)) between 3 and 12), city text not null check (char_length(btrim(city)) between 2 and 80), country text not null default 'CH' check (country ~ '^[A-Z]{2}$')
);
-- Ce que Stripe devra faire : rembourser l'acheteur ou payer le vendeur. Vide tant qu'on est en essai.
create table private.market_jobs (id bigint generated always as identity primary key, "order" uuid not null references public.market_orders on delete restrict, kind text not null check (kind in ('rembourser', 'virer')), amount int not null, done_at timestamptz, created_at timestamptz not null default now(), unique ("order", kind));
alter table private.market_jobs enable row level security; revoke all on private.market_jobs from public, anon, authenticated;

alter table public.notifications add column chat uuid references public.market_chats on delete cascade, add column "order" uuid references public.market_orders on delete cascade;
create index on public.notifications (chat); create index on public.notifications ("order");
alter table public.reports drop constraint reports_kind_check, add constraint reports_kind_check check (kind in ('posts', 'comments', 'threads', 'replies', 'profiles', 'watches', 'moments', 'listings'));

-- Droits : on ne touche directement qu'à ses annonces et à ses favoris. Tout le reste passe par les fonctions plus bas.
do $$ declare t text; begin
  foreach t in array array['market_settings', 'market_testers', 'listings', 'market_saves', 'market_chats', 'market_offers', 'market_messages', 'market_orders', 'market_addresses'] loop
    execute format('alter table public.%I enable row level security', t); execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;
grant select on public.listings to anon, authenticated;
grant select on public.market_settings, public.market_testers, public.market_saves, public.market_chats, public.market_offers, public.market_messages, public.market_orders, public.market_addresses to authenticated;
grant insert (watch, brand, model, ref, year, state, box, papers, abroad, price, body, place, photos), update (brand, model, ref, year, state, box, papers, abroad, price, body, place, photos, status), delete on public.listings to authenticated;
grant insert (listing), delete on public.market_saves to authenticated;

create function private.in_chat(c uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.market_chats x where x.id = c and (auth.uid() in (x.buyer, x.seller) or (private.is_team() and exists (select 1 from public.market_orders o where o.chat = c and o.disputed_at is not null)))) $$;
create function private.apart(a uuid, b uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.blocks where (member = a and target = b) or (member = b and target = a)) $$;
create function private.asked_about(l uuid) returns boolean language sql stable security definer set search_path = '' as $$ select exists (select 1 from public.market_chats where listing = l and buyer = auth.uid()) or (private.is_team() and exists (select 1 from public.market_orders where listing = l and disputed_at is not null)) $$;
create policy lire on public.market_settings for select to authenticated using ((select private.is_team()));
create policy lire on public.market_testers for select to authenticated using ((select private.is_team()));
create policy lire on public.listings for select using (seller = (select auth.uid()) or private.flagged(id) or ((select private.market_in()) and test = (select private.market_test()) and status <> 'retiree')
  or private.asked_about(id));
create policy ecrire on public.listings for insert to authenticated with check (seller = (select auth.uid()) and (select private.market_in()) and (watch is null or exists (select 1 from public.watches w where w.id = watch and w.owner = (select auth.uid()))));
create policy modifier on public.listings for update to authenticated using (seller = (select auth.uid()) and status in ('active', 'retiree') and (select private.market_in())) with check (seller = (select auth.uid()) and status in ('active', 'retiree'));
create function private.sold_once(l uuid) returns boolean language sql stable security definer set search_path = '' as $$ select exists (select 1 from public.market_orders where listing = l and status <> 'annulee') $$;
create policy effacer on public.listings for delete to authenticated using ((seller = (select auth.uid()) or (select private.is_team())) and status in ('active', 'retiree') and not private.sold_once(id));
create policy lire on public.market_saves for select to authenticated using (member = (select auth.uid()));
create policy ecrire on public.market_saves for insert to authenticated with check (member = (select auth.uid()) and exists (select 1 from public.listings l where l.id = listing));
create policy effacer on public.market_saves for delete to authenticated using (member = (select auth.uid()));
create policy lire on public.market_chats for select to authenticated using (private.in_chat(id));
create policy lire on public.market_offers for select to authenticated using (private.in_chat(chat));
create policy lire on public.market_messages for select to authenticated using (private.in_chat(chat));
create policy lire on public.market_orders for select to authenticated using ((select auth.uid()) in (buyer, seller) or (select private.is_team()));
-- Le vendeur ne voit l'adresse qu'une fois payé, et plus après la fin.
create policy lire on public.market_addresses for select to authenticated using (exists (select 1 from public.market_orders o where o.id = "order" and (o.buyer = (select auth.uid()) or (o.seller = (select auth.uid()) and o.status in ('payee', 'envoyee', 'litige')))));
create trigger r1 before insert on public.listings for each row execute function private.limit_rate('20', 'seller');
create trigger r1 before insert on public.market_messages for each row execute function private.limit_rate('150', 'author');
create trigger r1 before insert on public.market_chats for each row execute function private.limit_rate('30', 'buyer');

-- Photos du chat (facture, fond du boîtier) : jamais publiques. Rangées dans membre/conversation/…
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('market', 'market', false, 4194304, array['image/jpeg']);
create function private.chat_of(path text) returns uuid language sql immutable set search_path = '' as $$ select case when split_part(path, '/', 2) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then split_part(path, '/', 2)::uuid end $$;
create policy "market: deposer" on storage.objects for insert to authenticated with check (bucket_id = 'market' and (storage.foldername(name))[1] = (select auth.uid())::text and private.in_chat(private.chat_of(name)));
create policy "market: voir" on storage.objects for select to authenticated using (bucket_id = 'market' and private.in_chat(private.chat_of(name)));

-- Prévenir l'autre, et l'écrire dans la conversation -------------------------
create function private.market_tell(who uuid, act uuid, k text, c uuid, o uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  if who is null or act is null then return; end if;
  if k = 'm_mot' then -- une seule alerte par conversation tant qu'elle n'est pas lue
    if exists (select 1 from public.notifications where member = who and kind = 'm_mot' and chat = c and not seen) then return; end if;
  end if;
  insert into public.notifications (member, actor, kind, chat, "order") values (who, act, k, c, o);
end $$;
create function private.market_fact(c uuid, what text) returns void language sql security definer set search_path = '' as $$
  insert into public.market_messages (chat, kind, body) select c, 'fait', what where c is not null; update public.market_chats set last_at = now() where id = c $$;
create function private.market_done(who uuid) returns int language sql stable security definer set search_path = '' as $$
  select count(distinct case when buyer = who then seller else buyer end)::int from public.market_orders
  where who in (buyer, seller) and status = 'terminee' and disputed_at is null and price >= 10000 and test = private.market_test() $$;
create function private.market_fee(who uuid) returns int language sql stable security definer set search_path = '' as $$ select case when private.market_done(who) >= low_after then fee_low else fee end from public.market_settings $$;
create function private.market_need() returns uuid language plpgsql stable security definer set search_path = '' as $$
begin if auth.uid() is null or not private.market_in() then raise exception 'marche_ferme'; end if; return auth.uid(); end $$;

create function public.market_access() returns jsonb language sql stable security definer set search_path = '' as $$
  select case when not private.market_in() then jsonb_build_object('in', false) else jsonb_build_object('in', true, 'phase', s.phase, 'test', s.pay = 'essai', 'fee', case when auth.uid() is null then s.fee else private.market_fee(auth.uid()) end,
    'done', case when auth.uid() is null then 0 else private.market_done(auth.uid()) end, 'ship_days', s.ship_days, 'confirm_days', s.confirm_days,
    'unread', (select count(*) from public.market_chats c where (c.buyer = auth.uid() or c.seller = auth.uid()) and exists (select 1 from public.market_messages m where m.chat = c.id and m.author is distinct from auth.uid() and m.created_at > case when c.buyer = auth.uid() then c.buyer_seen else c.seller_seen end)),
    'todo', (select count(*) from public.market_orders o where (o.buyer = auth.uid() and o.status in ('a_payer', 'envoyee')) or (o.seller = auth.uid() and o.status = 'payee'))) end from public.market_settings s $$;
-- Ce que l'acheteur regarde avant d'acheter : les ventes menées au bout.
create function public.market_seller(who uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select case when private.market_in() then jsonb_build_object('sold', (select count(*) from public.market_orders where seller = who and status = 'terminee' and test = private.market_test()), 'bought', (select count(*) from public.market_orders where buyer = who and status = 'terminee' and test = private.market_test()),
    'watches', (select count(*) from public.watches w join public.profiles p on p.id = w.owner where w.owner = who and not p.closed and private.sees(who)), 'since', (select created_at from public.profiles where id = who)) end $$;

create function public.market_ask(l uuid) returns uuid language plpgsql security definer set search_path = '' as $$
declare me uuid := private.market_need(); x public.listings; c uuid;
begin
  select id into c from public.market_chats where listing = l and buyer = me; if c is not null then return c; end if;
  select * into x from public.listings where id = l and test = private.market_test(); if x.id is null or x.status in ('retiree', 'vendue') then raise exception 'marche_pris'; end if;
  if x.seller = me then raise exception 'marche_etat'; end if; if private.apart(me, x.seller) then raise exception 'marche_bloque'; end if;
  insert into public.market_chats (listing, buyer, seller) values (l, me, x.seller) on conflict (listing, buyer) do update set last_at = market_chats.last_at returning id into c; return c;
end $$;
create function private.market_chat(c uuid) returns public.market_chats language plpgsql security definer set search_path = '' as $$
declare me uuid := private.market_need(); x public.market_chats;
begin select * into x from public.market_chats where id = c and me in (buyer, seller) for update; if x.id is null then raise exception 'marche_etat'; end if; if private.apart(x.buyer, x.seller) then raise exception 'marche_bloque'; end if; return x; end $$;
create function public.market_say(c uuid, what text, pic boolean default false) returns void language plpgsql security definer set search_path = '' as $$
declare x public.market_chats := private.market_chat(c); me uuid := auth.uid(); t text := btrim(what);
begin
  if t = '' then return; end if;
  if pic and (t not like me::text || '/' || c::text || '/%' or t !~ '^[0-9a-f/-]+\.jpg$') then raise exception 'marche_etat'; end if;
  insert into public.market_messages (chat, author, kind, body) values (c, me, case when pic then 'photo' else 'mot' end, t);
  update public.market_chats set last_at = now(), buyer_seen = case when me = buyer then now() else buyer_seen end, seller_seen = case when me = seller then now() else seller_seen end where id = c;
  perform private.market_tell(case when me = x.buyer then x.seller else x.buyer end, me, 'm_mot', c, null);
end $$;
create function public.market_seen(c uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.market_chats set buyer_seen = case when buyer = auth.uid() then clock_timestamp() else buyer_seen end, seller_seen = case when seller = auth.uid() then clock_timestamp() else seller_seen end where id = c and auth.uid() in (buyer, seller);
  update public.notifications set seen = true where member = auth.uid() and chat = c and not seen;
end $$;
create function public.market_offer(c uuid, francs int) returns void language plpgsql security definer set search_path = '' as $$
declare x public.market_chats := private.market_chat(c); me uuid := auth.uid(); o uuid;
begin
  if not exists (select 1 from public.listings where id = x.listing and status = 'active') then raise exception 'marche_pris'; end if;
  update public.market_offers set status = case when author = me then 'retiree' else 'refusee' end where chat = c and status = 'ouverte'; -- une contre-offre répond à la précédente
  update public.market_offers set status = 'expiree' where chat = c and status = 'acceptee';
  insert into public.market_offers (chat, author, amount) values (c, me, francs) returning id into o;
  insert into public.market_messages (chat, author, kind, offer) values (c, me, 'offre', o); update public.market_chats set last_at = now() where id = c;
  perform private.market_tell(case when me = x.buyer then x.seller else x.buyer end, me, 'm_offre', c, null);
end $$;
create function public.market_answer(o uuid, yes boolean) returns void language plpgsql security definer set search_path = '' as $$
declare f public.market_offers; x public.market_chats; me uuid := auth.uid();
begin
  select * into f from public.market_offers where id = o; if f.id is null then raise exception 'marche_etat'; end if;
  x := private.market_chat(f.chat); select * into f from public.market_offers where id = o for update;
  if f.status <> 'ouverte' or f.ends_at < now() then raise exception 'marche_etat'; end if;
  if f.author = me then if yes then raise exception 'marche_etat'; end if; update public.market_offers set status = 'retiree' where id = o; return; end if;
  if yes and not exists (select 1 from public.listings where id = x.listing and status = 'active') then raise exception 'marche_pris'; end if;
  update public.market_offers set status = case when yes then 'acceptee' else 'refusee' end, ends_at = case when yes then now() + interval '48 hours' else ends_at end where id = o;
  update public.market_chats set last_at = now() where id = x.id;
  perform private.market_tell(f.author, me, case when yes then 'm_accord' else 'm_refus' end, x.id, null);
end $$;

-- Acheter : la montre est réservée trente minutes, au prix affiché ou à celui convenu dans le chat.
create function public.market_buy(l uuid, dest jsonb) returns uuid language plpgsql security definer set search_path = '' as $$
declare me uuid := private.market_need(); x public.listings; c uuid := public.market_ask(l); p int; o uuid;
begin
  select * into x from public.listings where id = l for update;
  select id into o from public.market_orders where listing = l and buyer = me and status = 'a_payer' and pay_by > now();
  if o is null then
    if x.status <> 'active' or private.apart(me, x.seller) then raise exception 'marche_pris'; end if;
    select amount into p from public.market_offers where chat = c and status = 'acceptee' and ends_at > now() order by created_at desc limit 1; p := coalesce(p, x.price) * 100;
    insert into public.market_orders (listing, chat, buyer, seller, title, photo, price, fee, test)
      values (l, c, me, x.seller, btrim((select name from public.brands where slug = x.brand) || ' ' || x.model), x.photos -> 0 ->> 'p', p, round(p * private.market_fee(me) / 10000.0), x.test) returning id into o;
    update public.listings set status = 'reservee' where id = l;
  end if;
  if coalesce(dest ->> 'country', 'CH') <> 'CH' and not x.abroad then raise exception 'marche_adresse'; end if;
  insert into public.market_addresses ("order", name, street, zip, city, country) values (o, btrim(dest ->> 'name'), btrim(dest ->> 'street'), btrim(dest ->> 'zip'), btrim(dest ->> 'city'), coalesce(dest ->> 'country', 'CH'))
    on conflict ("order") do update set name = excluded.name, street = excluded.street, zip = excluded.zip, city = excluded.city, country = excluded.country;
  return o;
exception when check_violation or not_null_violation then raise exception 'marche_adresse';
end $$;
-- Le seul endroit où une commande devient payée : appelé par l'essai aujourd'hui, par la confirmation de Stripe demain.
create function private.market_paid(o uuid, ref text) returns boolean language plpgsql security definer set search_path = '' as $$
declare x public.market_orders;
begin
  select * into x from public.market_orders where id = o for update; if x.id is null or x.status not in ('a_payer', 'annulee') then return false; end if;
  if x.status = 'annulee' then -- payé juste après la fin de la réservation : on reprend si la montre est encore libre, sinon on rembourse
    perform 1 from public.listings where id = x.listing for update;
    if not exists (select 1 from public.listings where id = x.listing and status = 'active') then
      if x.test then return false; end if;
      update public.market_orders set pay_ref = ref, paid_at = now(), status = 'remboursee', done_at = now() where id = o; insert into private.market_jobs ("order", kind, amount) values (o, 'rembourser', x.total); return false; end if;
  end if;
  update public.market_orders set status = 'payee', pay_ref = ref, paid_at = now(), ship_by = now() + make_interval(days => (select ship_days from public.market_settings)) where id = o;
  update public.listings set status = 'reservee' where id = x.listing;
  update public.market_offers set status = 'expiree' where chat in (select id from public.market_chats where listing = x.listing) and status in ('ouverte', 'acceptee');
  perform private.market_fact(x.chat, 'paye'); perform private.market_tell(x.seller, x.buyer, 'm_paye', x.chat, o); return true;
end $$;
create function public.market_pay_test(o uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.market_need();
  if not private.market_test() or not exists (select 1 from public.market_orders where id = o and buyer = auth.uid() and test and status = 'a_payer' and pay_by > now()) then raise exception 'marche_etat'; end if;
  perform private.market_paid(o, 'essai-' || o);
end $$;
create function public.market_paid(o uuid, ref text) returns boolean language sql security definer set search_path = '' as $$ select private.market_paid(o, ref) $$;

-- Fin d'une commande : l'argent part vers le vendeur, ou revient à l'acheteur.
create function private.market_end(o uuid, back boolean, act uuid) returns void language plpgsql security definer set search_path = '' as $$
declare x public.market_orders;
begin
  select * into x from public.market_orders where id = o;
  update public.market_orders set status = case when back then 'remboursee' else 'terminee' end, done_at = now() where id = o;
  update public.listings set status = case when back then 'retiree' else 'vendue' end where id = x.listing;
  if not x.test then insert into private.market_jobs ("order", kind, amount) values (o, case when back then 'rembourser' else 'virer' end, case when back then x.total else x.price end) on conflict do nothing; end if;
  perform private.market_fact(x.chat, case when back then 'rembourse' else 'termine' end);
  if act is distinct from x.seller then perform private.market_tell(x.seller, coalesce(x.buyer, x.seller), case when back then 'm_rendu' else 'm_fin' end, x.chat, o); end if;
  if act is distinct from x.buyer then perform private.market_tell(x.buyer, coalesce(x.seller, x.buyer), case when back then 'm_rendu' else 'm_fin' end, x.chat, o); end if;
end $$;
create function private.market_order(o uuid, side text, variadic ok text[]) returns public.market_orders language plpgsql security definer set search_path = '' as $$
declare x public.market_orders;
begin
  if auth.uid() is null then raise exception 'marche_ferme'; end if; -- fermer la marketplace ne bloque pas une vente en cours
  select * into x from public.market_orders where id = o and auth.uid() = case side when 'buyer' then buyer else seller end for update;
  if x.id is null or not x.status = any (ok) then raise exception 'marche_etat'; end if; return x;
end $$;
create function public.market_ship(o uuid, by_ text, no_ text) returns void language plpgsql security definer set search_path = '' as $$
declare x public.market_orders := private.market_order(o, 'seller', 'payee');
begin
  if btrim(by_) = '' or char_length(btrim(no_)) < 4 then raise exception 'marche_suivi'; end if;
  update public.market_orders set status = 'envoyee', carrier = btrim(by_), track = btrim(no_), shipped_at = now(), confirm_by = now() + make_interval(days => (select confirm_days from public.market_settings)) where id = o;
  perform private.market_fact(x.chat, 'envoye'); perform private.market_tell(x.buyer, x.seller, 'm_envoi', x.chat, o);
end $$;
create function public.market_receive(o uuid) returns void language plpgsql security definer set search_path = '' as $$
declare x public.market_orders := private.market_order(o, 'buyer', 'envoyee', 'litige'); begin perform private.market_end(o, false, auth.uid()); end $$;
create function public.market_problem(o uuid, what text) returns void language plpgsql security definer set search_path = '' as $$
declare x public.market_orders := private.market_order(o, 'buyer', 'envoyee');
begin
  if char_length(btrim(what)) < 10 then raise exception 'marche_motif'; end if;
  update public.market_orders set status = 'litige', why = btrim(what), disputed_at = now() where id = o;
  perform private.market_fact(x.chat, 'litige'); perform private.market_tell(x.seller, x.buyer, 'm_litige', x.chat, o);
  insert into public.notifications (member, actor, kind, "order") select t.member, x.buyer, 'm_juge', o from private.team t where t.member not in (x.buyer, x.seller);
end $$;
-- Avant le paiement, l'acheteur peut renoncer. Avant l'envoi, le vendeur peut rembourser.
create function public.market_cancel(o uuid) returns void language plpgsql security definer set search_path = '' as $$
declare x public.market_orders;
begin
  select * into x from public.market_orders where id = o and auth.uid() in (buyer, seller) for update;
  if x.buyer = auth.uid() and x.status = 'a_payer' then update public.market_orders set status = 'annulee', done_at = now() where id = o; update public.listings set status = 'active' where id = x.listing and status = 'reservee';
  elsif x.seller = auth.uid() and x.status in ('payee', 'litige') then perform private.market_end(o, true, auth.uid());
  else raise exception 'marche_etat'; end if;
end $$;
-- L'horloge : réservations oubliées, colis jamais partis, réceptions jamais confirmées.
create function private.market_tick() returns int language plpgsql security definer set search_path = '' as $$
declare x public.market_orders; n int := 0;
begin
  update public.market_offers set status = 'expiree' where status in ('ouverte', 'acceptee') and ends_at < now();
  for x in select * from public.market_orders where status = 'a_payer' and pay_by < now() for update skip locked loop
    update public.market_orders set status = 'annulee', done_at = now() where id = x.id; update public.listings set status = 'active' where id = x.listing and status = 'reservee'; n := n + 1; end loop;
  for x in select * from public.market_orders where status = 'payee' and ship_by < now() for update skip locked loop perform private.market_end(x.id, true, null); n := n + 1; end loop;
  for x in select * from public.market_orders where status = 'envoyee' and confirm_by < now() for update skip locked loop perform private.market_end(x.id, false, null); n := n + 1; end loop;
  for x in select * from public.market_orders where not reminded and ((status = 'payee' and ship_by < now() + interval '24 hours') or (status = 'envoyee' and confirm_by < now() + interval '48 hours')) for update skip locked loop
    update public.market_orders set reminded = (status = 'envoyee') where id = x.id;
    if x.status = 'envoyee' or not exists (select 1 from public.notifications where "order" = x.id and kind = 'm_rappel') then perform private.market_tell(case when x.status = 'payee' then x.seller else x.buyer end, case when x.status = 'payee' then x.buyer else x.seller end, 'm_rappel', x.chat, x.id); n := n + 1; end if; end loop;
  return n;
end $$;
-- L'équipe : trancher un litige, régler qui entre.
create function public.market_settle(o uuid, back boolean, note text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_team() then raise exception 'interdit' using errcode = '42501'; end if;
  perform 1 from public.market_orders where id = o and status = 'litige' for update; if not found then raise exception 'marche_etat'; end if;
  update public.market_orders set verdict = btrim(note) where id = o; perform private.market_end(o, back, null);
end $$;
create function public.market_tester(h text, yes boolean) returns void language plpgsql security definer set search_path = '' as $$
declare m uuid;
begin
  if not private.is_team() then raise exception 'interdit' using errcode = '42501'; end if;
  select id into m from public.profiles where handle = lower(btrim(h, ' @')); if m is null then raise exception 'marche_inconnu'; end if;
  if yes then insert into public.market_testers values (m) on conflict do nothing; else delete from public.market_testers where member = m; end if;
end $$;
create function public.market_phase(p text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_team() then raise exception 'interdit' using errcode = '42501'; end if;
  if p <> 'ferme' and private.market_test() then raise exception 'marche_stripe'; end if; update public.market_settings set phase = p where one;
end $$;
-- Un compte ne s'efface pas au milieu d'une vente.
create function private.market_hold() returns trigger language plpgsql security definer set search_path = '' as $$
begin if exists (select 1 from public.market_orders where old.id in (buyer, seller) and status in ('payee', 'envoyee', 'litige')) then raise exception 'marche_en_cours'; end if; return old; end $$;
create trigger m9 before delete on public.profiles for each row execute function private.market_hold();

-- Les alertes : le réglage « Marketplace » décide, et le lien mène à la conversation ou à la commande.
create or replace function private.wants(kind text, p public.push_prefs, by_mail boolean) returns boolean language sql immutable set search_path = '' as $$
  select case when by_mail then coalesce(p.mail, true) and coalesce(case when kind in ('like', 'repost') then p.mail_likes when kind in ('comment', 'reply') then p.mail_comments when kind in ('follow', 'ask', 'accepted') then p.mail_follows when kind = 'post' then p.mail_friends when kind like 'm\_%' then p.mail_market end, true)
    else coalesce(case when kind in ('like', 'repost') then p.likes when kind = 'comment' then p.comments when kind = 'reply' then p.replies when kind in ('follow', 'ask', 'accepted') then p.follows when kind = 'post' then p.friends when kind like 'm\_%' then p.market end, true) end $$;
do $$ declare s text;
  a text[][] := array[
    ['public.push_job(bigint,text)', $a$'brand', x.brand, 'actor', a.handle$a$, $a$'brand', x.brand, 'chat', x.chat, 'order', x."order", 'actor', a.handle$a$],
    ['public.push_job(bigint,text)', $a$select kind, post, thread, brand, actor, member from public.notifications$a$, $a$select kind, post, thread, brand, actor, member, chat, "order" from public.notifications$a$],
    ['public.push_job(bigint,text)', $a$select 'essai', null, null, null, member, member from$a$, $a$select 'essai', null, null, null, member, member, null, null from$a$],
    ['public.news_due(text)', $a$select kind, post, thread, brand, count(distinct actor) n, max(id) id from un group by kind, post, thread, brand)$a$, $a$select kind, post, thread, brand, chat, "order", count(distinct actor) n, max(id) id from un group by kind, post, thread, brand, chat, "order")$a$],
    ['public.news_due(text)', $a$'brand', g.brand, 'photo', (select photo from public.posts where id = g.post)$a$, $a$'brand', g.brand, 'chat', g.chat, 'order', g."order", 'photo', case when g.chat is null then (select photo from public.posts where id = g.post) else (select l2.photos -> 0 ->> 'p' from public.market_chats c2 join public.listings l2 on l2.id = c2.listing where c2.id = g.chat) end$a$]];
begin
  for i in 1 .. array_length(a, 1) loop
    s := pg_get_functiondef(a[i][1]::regprocedure); if position(a[i][2] in s) = 0 then raise exception 'texte introuvable : %', a[i][2]; end if; execute replace(s, a[i][2], a[i][3]);
  end loop;
end $$;

revoke execute on function private.market_test(), private.market_in(), private.in_chat(uuid), private.apart(uuid, uuid), private.sold_once(uuid), private.asked_about(uuid), private.chat_of(text), private.market_tell(uuid, uuid, text, uuid, uuid), private.market_fact(uuid, text), private.market_done(uuid), private.market_fee(uuid), private.market_need(), private.market_chat(uuid), private.market_paid(uuid, text), private.market_end(uuid, boolean, uuid), private.market_order(uuid, text, text[]), private.market_tick(), private.market_hold(),
  public.market_access(), public.market_seller(uuid), public.market_ask(uuid), public.market_say(uuid, text, boolean), public.market_seen(uuid), public.market_offer(uuid, int), public.market_answer(uuid, boolean), public.market_buy(uuid, jsonb), public.market_pay_test(uuid), public.market_paid(uuid, text), public.market_ship(uuid, text, text), public.market_receive(uuid), public.market_problem(uuid, text), public.market_cancel(uuid), public.market_settle(uuid, boolean, text), public.market_tester(text, boolean), public.market_phase(text) from public, anon, authenticated;
grant execute on function private.market_test(), private.market_in(), private.in_chat(uuid), private.sold_once(uuid), private.asked_about(uuid), private.chat_of(text), public.market_access(), public.market_seller(uuid) to anon, authenticated;
grant execute on function public.market_ask(uuid), public.market_say(uuid, text, boolean), public.market_seen(uuid), public.market_offer(uuid, int), public.market_answer(uuid, boolean), public.market_buy(uuid, jsonb), public.market_pay_test(uuid), public.market_ship(uuid, text, text), public.market_receive(uuid), public.market_problem(uuid, text), public.market_cancel(uuid), public.market_settle(uuid, boolean, text), public.market_tester(text, boolean), public.market_phase(text) to authenticated;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then grant execute on function public.market_paid(uuid, text) to service_role; end if;
  if exists (select 1 from pg_extension where extname = 'pg_cron') then perform cron.schedule('marketplace', '*/5 * * * *', 'select private.market_tick()'); end if;
end $$;
