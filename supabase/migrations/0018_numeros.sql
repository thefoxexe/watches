-- Un numéro par membre, réservé à l'inscription et acquis pour toujours à la première publication. Les 100 premiers numéros sont ceux des fondateurs.
-- Une place de fondateur sans publication après 14 jours repart. Un numéro acquis ne ressert jamais, même si son compte est supprimé.
alter table public.profiles add column num int unique; -- le numéro acquis, seul visible des autres
create table private.seats (num int primary key check (num > 0), member uuid unique references public.profiles on delete set null, sealed boolean not null default false, since timestamptz not null default now());
alter table private.seats enable row level security;
revoke all on private.seats from public, anon, authenticated;

-- Le plus petit numéro libre, sous verrou : deux inscriptions simultanées n'ont jamais le même.
create function private.next_seat() returns int language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(1010);
  delete from private.seats where not sealed and (member is null or (num <= 100 and since < now() - interval '14 days'));
  return (select min(n) from generate_series(1, (select count(*) + 1 from private.seats)) n where not exists (select 1 from private.seats s where s.num = n));
end $$;
create function private.seat() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from auth.users where id = new.id) then insert into private.seats (num, member) values (private.next_seat(), new.id); end if; -- les sept comptes de lancement ont le leur plus bas
  return null;
end $$;
create trigger s1 after insert on public.profiles for each row execute function private.seat();
create function private.seal() returns trigger language plpgsql security definer set search_path = '' as $$
declare mine int; best int;
begin
  if exists (select 1 from public.profiles where id = new.author and num is not null) or not exists (select 1 from auth.users where id = new.author) then return null; end if;
  perform pg_advisory_xact_lock(1010);
  select num into mine from private.seats where member = new.author;
  if mine is null or mine > 100 then -- une place de fondateur s'est peut-être libérée
    best := private.next_seat();
    if mine is null or best <= 100 then delete from private.seats where member = new.author; insert into private.seats (num, member) values (best, new.author); mine := best; end if;
  end if;
  update private.seats set sealed = true where member = new.author;
  update public.profiles set num = mine where id = new.author;
  return null;
end $$;
create trigger s1 after insert on public.posts for each row execute function private.seal();
revoke execute on function private.next_seat(), private.seat(), private.seal() from public;

create function private.my_seat() returns jsonb language sql stable security definer set search_path = '' as
$$ select jsonb_build_object('num', num, 'until', case when num <= 100 then since + interval '14 days' end) from private.seats where member = auth.uid() and not sealed $$;
create function private.places_left() returns int language sql stable security definer set search_path = '' as
$$ select 100 - count(*)::int from private.seats where num <= 100 and (sealed or (member is not null and since >= now() - interval '14 days')) $$;
revoke execute on function private.my_seat(), private.places_left() from public;
grant execute on function private.my_seat() to authenticated; grant execute on function private.places_left() to anon, authenticated;
create function public.my_seat() returns jsonb language sql stable security invoker set search_path = '' as $$ select private.my_seat() $$;
create function public.places_left() returns int language sql stable security invoker set search_path = '' as $$ select private.places_left() $$;
revoke execute on function public.my_seat() from public, anon; grant execute on function public.my_seat() to authenticated;

-- Le créateur du site a choisi le 003 ; les autres prennent les places dans l'ordre d'inscription.
insert into private.seats (num, member) select 3, member from private.team limit 1;
do $$ declare r record; begin
  for r in select p.id from public.profiles p join auth.users u on u.id = p.id where not exists (select 1 from private.seats s where s.member = p.id) order by p.created_at loop
    insert into private.seats (num, member) values (private.next_seat(), r.id); end loop;
  -- Les sept comptes de lancement ensuite : ils occupent de vraies places, déduites de celles qui restent.
  for r in select id from public.profiles where id::text like '00000000-0000-4000-8000-1%' order by id loop
    insert into private.seats (num, member) values (private.next_seat(), r.id); end loop;
  update private.seats s set sealed = true where exists (select 1 from public.posts x where x.author = s.member);
  update public.profiles p set num = s.num from private.seats s where s.member = p.id and s.sealed;
end $$;
