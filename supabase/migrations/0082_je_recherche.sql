-- « Je recherche » : un membre dit quelle montre il veut et son budget. Qui l'a lui écrit, et il est prévenu quand elle arrive en vente.
create table public.wants (
  id uuid primary key default gen_random_uuid(), member uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  brand text not null references public.brands(slug), model text not null check (char_length(btrim(model)) between 1 and 60), ref text not null default '' check (char_length(ref) <= 40),
  budget int not null check (budget between 1 and 500000), currency text not null check (currency in ('EUR', 'CHF', 'GBP', 'USD')), country text not null check (country ~ '^[A-Z]{2}$'),
  body text not null default '' check (char_length(body) <= 1000), status text not null default 'active' check (status in ('active', 'trouvee')), created_at timestamptz not null default now(),
  worth int generated always as (round(budget::numeric * private.market_rate(currency))) stored);
create index on public.wants (brand) where status = 'active';
create index on public.wants (member, created_at desc);
create index on public.wants (created_at desc) where status = 'active';
create trigger r1 before insert on public.wants for each row execute function private.limit_rate('10', 'member');
alter table public.wants enable row level security;
revoke all on public.wants from anon, authenticated;
grant select on public.wants to anon, authenticated;
grant delete, insert (brand, model, ref, budget, currency, country, body), update (brand, model, ref, budget, currency, country, body, status) on public.wants to authenticated;

-- Une conversation part d'une annonce, ou d'une recherche. Dans les deux cas, « buyer » est celui qui veut la montre.
alter table public.market_chats alter column listing drop not null, add column want uuid references public.wants(id) on delete cascade,
  add constraint market_chats_sujet check ((listing is null) <> (want is null)), add constraint market_chats_want_seller_key unique (want, seller);

create function private.answered(w uuid) returns boolean language sql stable security definer set search_path = '' as $$ select exists (select 1 from public.market_chats where want = w and seller = auth.uid()) $$;
grant execute on function private.answered(uuid) to anon, authenticated;
create policy lire on public.wants for select using (member = (select auth.uid()) or private.flagged(id) or (select private.market_in())
  or private.answered(id));
create policy ecrire on public.wants for insert to authenticated with check (member = (select auth.uid()) and (select private.market_in()));
create policy modifier on public.wants for update to authenticated using (member = (select auth.uid()) and (select private.market_in())) with check (member = (select auth.uid()));
create policy effacer on public.wants for delete to authenticated using (member = (select auth.uid()) or (select private.is_team()));
alter table public.reports drop constraint reports_kind_check, add constraint reports_kind_check check (kind in ('posts', 'comments', 'threads', 'replies', 'profiles', 'watches', 'moments', 'listings', 'wants'));

-- Dix recherches ouvertes au plus.
create function private.want_max() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'active' and (select count(*) from public.wants where member = new.member and status = 'active' and id <> new.id) >= 10 then raise exception 'marche_dix'; end if;
  return new;
end $$;
create trigger want_max before insert or update of status on public.wants for each row execute function private.want_max();

-- La même montre ? Même marque, dans le budget, et la référence ou le nom du modèle se retrouvent.
create function private.bare(t text) returns text language sql immutable set search_path = '' as $$ select regexp_replace(translate(lower(t), 'àâäéèêëîïôöùûüç', 'aaaeeeeiioouuuc'), '[^a-z0-9]', '', 'g') $$;
create function private.fits(w public.wants, l public.listings) returns boolean language sql stable set search_path = '' as $$
  select w.brand = l.brand and l.worth <= w.worth and l.seller <> w.member and case
    when private.bare(w.ref) <> '' and private.bare(l.ref) <> '' then starts_with(private.bare(l.ref), private.bare(w.ref)) or starts_with(private.bare(w.ref), private.bare(l.ref))
    when private.bare(w.model) = '' or private.bare(l.model) = '' then false
    else strpos(private.bare(l.model), private.bare(w.model)) > 0 or strpos(private.bare(w.model), private.bare(l.model)) > 0 end $$;

alter table public.notifications add column listing uuid references public.listings(id) on delete cascade;
create index on public.notifications (listing);
create table private.want_told (want uuid not null references public.wants(id) on delete cascade, listing uuid not null references public.listings(id) on delete cascade, primary key (want, listing));
create index on private.want_told (listing);
alter table private.want_told enable row level security;

-- Prévient, une seule fois par montre, chaque membre qui la cherche.
create function private.want_tell(x public.listings) returns void language plpgsql security definer set search_path = '' as $$
declare w public.wants; n int;
begin
  if x.status <> 'active' or x.test or x.live_at > now() then return; end if;
  for w in select k.* from public.wants k where k.status = 'active' and k.brand = x.brand and private.fits(k, x) and not private.apart(k.member, x.seller) limit 500 loop
    insert into private.want_told values (w.id, x.id) on conflict do nothing; get diagnostics n = row_count;
    if n > 0 and not exists (select 1 from public.notifications where member = w.member and kind = 'm_trouve' and listing = x.id) then
      insert into public.notifications (member, actor, kind, listing) values (w.member, x.seller, 'm_trouve', x.id); end if;
  end loop;
end $$;
create function private.want_look() returns trigger language plpgsql security definer set search_path = '' as $$ begin perform private.want_tell(new); return null; end $$;
create trigger want_look after insert or update of status, price, currency, model, ref, brand, live_at on public.listings for each row execute function private.want_look();

-- Les montres déjà en vente qui répondent à une recherche. La recherche s'ouvre dessus : pas d'alerte en plus.
create function public.want_hits(w uuid) returns setof public.listings language sql stable security invoker set search_path = '' as $$
  select l.* from public.wants k join public.listings l on l.brand = k.brand and l.status = 'active' where k.id = w and private.fits(k, l) order by l.created_at desc limit 24 $$;
create function private.want_first() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into private.want_told select new.id, l.id from public.listings l where l.brand = new.brand and l.status = 'active' and not l.test and (l.live_at is null or l.live_at <= now()) and private.fits(new, l) on conflict do nothing;
  return null;
end $$;
create trigger want_first after insert or update of brand, model, ref, budget, currency on public.wants for each row execute function private.want_first();
grant execute on function private.bare(text), private.fits(public.wants, public.listings) to anon, authenticated;
revoke all on function public.want_hits(uuid) from public; grant execute on function public.want_hits(uuid) to anon, authenticated;

-- « J'ai cette montre » : la conversation s'ouvre avec celui qui la cherche.
create function public.market_have(w uuid) returns uuid language plpgsql security definer set search_path = '' as $$
declare me uuid := private.market_need(); x public.wants; c uuid;
begin
  select * into x from public.wants where id = w; select id into c from public.market_chats where want = w and seller = me; if c is not null then return c; end if;
  if x.id is null or x.status <> 'active' then raise exception 'marche_trouve'; end if;
  if x.member = me then raise exception 'marche_etat'; end if; if private.apart(me, x.member) then raise exception 'marche_bloque'; end if;
  if (select count(*) from public.market_chats where want is not null and seller = me and created_at > now() - interval '1 hour') >= 30 then raise exception 'trop_rapide'; end if;
  insert into public.market_chats (want, buyer, seller) values (w, x.member, me) on conflict (want, seller) do update set last_at = market_chats.last_at returning id into c; return c;
end $$;
revoke all on function public.market_have(uuid) from public, anon; grant execute on function public.market_have(uuid) to authenticated;
revoke all on function private.want_tell(public.listings) from public, anon, authenticated;

-- Les fonctions déjà là apprennent la nouveauté. Un texte introuvable arrête tout.
do $do$
declare r record; d text;
begin
  for r in select * from (values
    ('public.market_access()', 'join public.listings l on l.id = c.listing and l.test = (s.pay = ''essai'') where (c.buyer', 'left join public.listings l on l.id = c.listing where (l.id is null or l.test = (s.pay = ''essai'')) and (c.buyer'),
    ('public.market_access()', 'join public.listings l on l.id = c.listing and l.test = (s.pay = ''essai'') where c.seller', 'left join public.listings l on l.id = c.listing where (l.id is null or l.test = (s.pay = ''essai'')) and c.seller'),
    ('private.market_tick()', 'return n;', 'perform private.want_tell(l) from public.listings l where l.status = ''active'' and l.live_at between now() - interval ''1 day'' and now(); return n;'),
    ('public.push_job(bigint,text)', '''order'', x."order",', '''order'', x."order", ''listing'', x.listing,'),
    ('public.push_job(bigint,text)', 'chat, "order" from public.notifications', 'chat, "order", listing from public.notifications'),
    ('public.push_job(bigint,text)', 'member, member, null, null from private.push_tests', 'member, member, null, null, null from private.push_tests'),
    ('public.news_due(text)', 'kind, post, thread, brand, chat, "order", count(', 'kind, post, thread, brand, chat, "order", listing, count('),
    ('public.news_due(text)', 'group by kind, post, thread, brand, chat, "order")', 'group by kind, post, thread, brand, chat, "order", listing)'),
    ('public.news_due(text)', '''order'', g."order",', '''order'', g."order", ''listing'', g.listing,'),
    ('public.news_due(text)', 'case when g.chat is null then', 'case when g.listing is not null then (select l3.photos -> 0 ->> ''p'' from public.listings l3 where l3.id = g.listing) when g.chat is null then')
  ) as t(f, was, now_) loop
    d := pg_get_functiondef(r.f::regprocedure); if strpos(d, r.was) = 0 then raise exception 'introuvable dans % : %', r.f, r.was; end if;
    execute replace(d, r.was, r.now_);
  end loop;
end $do$;
