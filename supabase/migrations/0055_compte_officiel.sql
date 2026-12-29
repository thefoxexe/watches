-- Le compte officiel @10-10 : pas de numéro de fondateur, un badge « officiel » porté par son identifiant, que personne d'autre ne peut avoir. Lui seul peut prendre un pseudo réservé.
create or replace function private.check_handle() returns trigger language plpgsql set search_path = '' as $$
begin
  if private.reserved(new.handle) and new.id <> '00000000-0000-4000-8000-1000000000ff' then raise exception 'pseudo réservé' using errcode = '23505'; end if;
  return new;
end $$;
insert into public.profiles (id, handle, name, avatar, bio, lang) values ('00000000-0000-4000-8000-1000000000ff', '10-10', '10-10', 'site/logo-10-10.jpg', 'Le compte officiel de 10-10. What are you wearing?', 'fr') on conflict do nothing;
