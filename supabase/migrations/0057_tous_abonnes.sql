-- Tous les comptes suivent @10-10 dès leur création, ceux de la maison aussi. Se désabonner reste possible.
create or replace function private.meet() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.id <> '00000000-0000-4000-8000-1000000000ff' then insert into public.follows (member, target) values (new.id, '00000000-0000-4000-8000-1000000000ff') on conflict do nothing; end if;
  return null;
exception when others then return null;
end $$;
insert into public.follows (member, target) select p.id, '00000000-0000-4000-8000-1000000000ff' from public.profiles p where p.id <> '00000000-0000-4000-8000-1000000000ff' and not exists (select 1 from auth.users u where u.id = p.id) on conflict do nothing;
