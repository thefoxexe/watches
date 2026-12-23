-- Les membres proposent un salon, l'équipe accepte ou refuse.
create table public.salon_requests (
  id uuid primary key default gen_random_uuid(),
  member uuid not null default auth.uid() references public.profiles on delete cascade,
  name text not null check (char_length(btrim(name)) between 2 and 40),
  why text not null default '' check (char_length(why) <= 300),
  created_at timestamptz not null default now()
);
create unique index on public.salon_requests (member, lower(btrim(name)));
create index on public.salon_requests (created_at);
alter table public.salon_requests enable row level security;
revoke all on public.salon_requests from anon, authenticated;
grant select, delete on public.salon_requests to authenticated;
grant insert (name, why) on public.salon_requests to authenticated;
create policy lire on public.salon_requests for select to authenticated using (member = (select auth.uid()) or (select private.is_team()));
create policy ecrire on public.salon_requests for insert to authenticated with check (member = (select auth.uid()));
create policy effacer on public.salon_requests for delete to authenticated using ((select private.is_team()));
create trigger r1 before insert on public.salon_requests for each row execute function private.limit_rate('5', 'member');

-- Ouvrir un salon : réservé à l'équipe. Toutes les demandes du même nom sont closes et leurs auteurs prévenus et abonnés.
create function private.open_salon(request uuid, title text) returns text language plpgsql security definer set search_path = '' as $$
declare n text; s text;
begin
  if not private.is_team() then raise exception 'interdit' using errcode = '42501'; end if;
  select name into n from public.salon_requests where id = request;
  if n is null then raise exception 'demande introuvable'; end if;
  title := btrim(title);
  if char_length(title) not between 2 and 40 then raise exception 'nom invalide'; end if;
  s := btrim(regexp_replace(translate(lower(title), 'àáâãäåçèéêëìíîïñòóôõöøùúûüýÿ', 'aaaaaaceeeeiiiinoooooouuuuyy'), '[^a-z0-9]+', '-', 'g'), '-');
  if s = '' then raise exception 'nom invalide'; end if;
  insert into public.brands (slug, name) values (s, title);
  insert into public.brand_follows (member, brand) select member, s from public.salon_requests where lower(btrim(name)) = lower(btrim(n)) on conflict do nothing;
  insert into public.notifications (member, actor, kind, brand) select member, auth.uid(), 'salon', s from public.salon_requests where lower(btrim(name)) = lower(btrim(n)) and member <> auth.uid();
  delete from public.salon_requests where lower(btrim(name)) = lower(btrim(n));
  return s;
end $$;
alter table public.notifications add column brand text references public.brands on delete cascade;
create index on public.notifications (brand);
create function public.open_salon(request uuid, title text) returns text language sql security invoker set search_path = '' as $$ select private.open_salon(request, title) $$;
revoke execute on function private.open_salon(uuid, text), public.open_salon(uuid, text) from public, anon;
grant execute on function private.open_salon(uuid, text), public.open_salon(uuid, text) to authenticated;
-- Chaque demande apparaît dans l'activité de l'équipe.
create function private.tell_team() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.notifications (member, actor, kind) select id, new.member, 'demande' from public.profiles
    where role = 'equipe' and id <> new.member and id in (select id from auth.users);
  return null;
end $$;
revoke execute on function private.tell_team() from public;
create trigger n1 after insert on public.salon_requests for each row execute function private.tell_team();
