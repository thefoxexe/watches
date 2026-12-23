-- L'équipe est invisible : le rôle quitte les profils publics pour une table que personne ne peut lire.
create table private.team (member uuid primary key references public.profiles on delete cascade);
alter table private.team enable row level security;
revoke all on private.team from public, anon, authenticated;
insert into private.team select id from public.profiles where role = 'equipe';
create or replace function private.is_team() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from private.team where member = (select auth.uid())) $$;
-- Chacun peut seulement demander « et moi ? ».
create function public.is_team() returns boolean language sql stable security invoker set search_path = '' as $$ select private.is_team() $$;
revoke execute on function public.is_team() from public, anon;
grant execute on function public.is_team() to authenticated;
create or replace function private.tell_team() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.notifications (member, actor, kind) select member, new.member, 'demande' from private.team where member <> new.member;
  return null;
end $$;
-- « Votre salon est ouvert » ne dit pas qui l'a accepté.
create or replace function private.open_salon(request uuid, title text) returns text language plpgsql security definer set search_path = '' as $$
declare n text; s text;
begin
  if not private.is_team() then raise exception 'interdit' using errcode = '42501'; end if;
  select name into n from public.salon_requests where id = request;
  if n is null then raise exception 'demande introuvable'; end if;
  title := btrim(title);
  if char_length(title) not between 2 and 40 then raise exception 'nom invalide'; end if;
  s := btrim(regexp_replace(translate(lower(title), 'àáâãäåçèéêëìíîïñòóôõöøùúûüýÿ', 'aaaaaaceeeeiiiinoooooouuuuyy'), '[^a-z0-9]+', '-', 'g'), '-');
  if s = '' then raise exception 'nom invalide'; end if;
  s := coalesce((select slug from public.brands where not salon and lower(name) = lower(title)), s);
  update public.brands set salon = true where slug = s and not salon;
  if not found then insert into public.brands (slug, name) values (s, title); end if;
  insert into public.brand_follows (member, brand) select member, s from public.salon_requests where lower(btrim(name)) = lower(btrim(n)) on conflict do nothing;
  insert into public.notifications (member, actor, kind, brand) select member, member, 'salon', s from public.salon_requests where lower(btrim(name)) = lower(btrim(n)) and member <> auth.uid();
  delete from public.salon_requests where lower(btrim(name)) = lower(btrim(n));
  return s;
end $$;
update public.notifications set actor = member where kind = 'salon';
alter table public.profiles drop column role;
