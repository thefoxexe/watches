-- Chaque nouveau membre suit @10-10 dès l'inscription, comme les membres déjà là. Se désabonner reste possible, et personne n'est réabonné ensuite.
create function private.meet() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from auth.users where id = new.id) then insert into public.follows (member, target) values (new.id, '00000000-0000-4000-8000-1000000000ff') on conflict do nothing; end if;
  return null;
exception when others then return null; -- l'inscription passe avant tout
end $$;
revoke execute on function private.meet() from public;
create trigger t1 after insert on public.profiles for each row execute function private.meet();
insert into public.follows (member, target) select p.id, '00000000-0000-4000-8000-1000000000ff' from public.profiles p join auth.users u on u.id = p.id on conflict do nothing;
