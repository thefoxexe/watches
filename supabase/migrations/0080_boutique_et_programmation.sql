-- La boutique sur le profil, au choix du membre. Une annonce peut attendre son jour et son heure. Le fil ne montre plus les reposts.
alter table public.profiles add column shop boolean not null default false;
grant select (shop), update (shop) on public.profiles to authenticated; grant select (shop) on public.profiles to anon;

alter table public.listings add column live_at timestamptz;
grant select (live_at) on public.listings to anon, authenticated; grant insert (live_at), update (live_at) on public.listings to authenticated;
/** Une annonce programmée prend la date de sa sortie. Sortie avancée : elle est nouvelle maintenant. */
create function private.listing_date() returns trigger language plpgsql set search_path to '' as $$
begin
  if new.live_at > now() + interval '90 days' then raise exception 'marche_date'; end if;
  if new.live_at <= now() then new.live_at := null; end if;
  if new.live_at is not null then
    if tg_op = 'UPDATE' and old.created_at <= now() and old.live_at is null and old.status = 'active' and new.status = 'active' then raise exception 'marche_date'; end if; -- déjà en ligne : on ne la cache pas ainsi
    new.created_at := new.live_at;
  elsif tg_op = 'UPDATE' and old.live_at > now() then new.created_at := now(); end if;
  return new;
end $$;
create trigger listing_date before insert or update of live_at on public.listings for each row execute function private.listing_date();
drop policy lire on public.listings;
create policy lire on public.listings for select using ((seller = (select auth.uid())) or private.flagged(id) or ((select private.market_in()) and test = (select private.market_test()) and status <> 'retiree' and (live_at is null or live_at <= now())) or private.asked_about(id));

create or replace function public.market_ask(l uuid) returns uuid language plpgsql security definer set search_path to '' as $$
declare me uuid := private.market_need(); x public.listings; c uuid;
begin
  select * into x from public.listings where id = l; if x.live_at > now() then raise exception 'marche_pris'; end if;
  select id into c from public.market_chats where listing = l and buyer = me; if c is not null then return c; end if;
  if x.id is null or x.test <> private.market_test() or x.status in ('retiree', 'vendue') then raise exception 'marche_pris'; end if;
  if x.seller = me then raise exception 'marche_etat'; end if; if private.apart(me, x.seller) then raise exception 'marche_bloque'; end if;
  insert into public.market_chats (listing, buyer, seller) values (l, me, x.seller) on conflict (listing, buyer) do update set last_at = market_chats.last_at returning id into c; return c;
end $$;

create or replace function public.all_feed(before timestamptz, n integer) returns table(post uuid, reposter uuid, at timestamptz) language sql stable set search_path to '' as $$
  select p.id, null::uuid, p.created_at from public.posts p where before is null or p.created_at < before order by p.created_at desc limit least(n, 60) $$;
create or replace function public.my_feed(before timestamptz, n integer) returns table(post uuid, reposter uuid, at timestamptz) language sql stable set search_path to '' as $$
  select p.id, null::uuid, p.created_at from public.posts p
  where (before is null or p.created_at < before) and (p.author in (select target from public.follows where member = auth.uid()) or p.brand in (select brand from public.brand_follows where member = auth.uid()))
  order by p.created_at desc limit least(n, 60) $$;
