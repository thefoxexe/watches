-- Remplir la collection de mes comptes depuis le panneau : ajouter, modifier, retirer une montre. Jamais celle d'un membre.
create function private.watch_as(who uuid, what uuid, brand text, model text, ref text, year int, note text, photos jsonb) returns uuid language plpgsql security definer set search_path = '' as $$
declare n uuid;
begin
  perform private.only_ours(who);
  if what is null then
    insert into public.watches (owner, brand, model, ref, year, note, photos) values (who, watch_as.brand, btrim(watch_as.model), btrim(watch_as.ref), watch_as.year, btrim(watch_as.note), watch_as.photos) returning id into n;
  else
    update public.watches w set brand = watch_as.brand, model = btrim(watch_as.model), ref = btrim(watch_as.ref), year = watch_as.year, note = btrim(watch_as.note), photos = watch_as.photos where w.id = what and w.owner = who returning w.id into n;
    if n is null then raise exception 'interdit' using errcode = '42501'; end if;
  end if;
  return n;
end $$;
create function private.unwatch_as(who uuid, what uuid) returns void language plpgsql security definer set search_path = '' as $$
begin perform private.only_ours(who); delete from public.watches w where w.id = what and w.owner = who; end $$;
create function public.watch_as(who uuid, what uuid, brand text, model text, ref text, year int, note text, photos jsonb) returns uuid language sql security invoker set search_path = '' as $$ select private.watch_as(who, what, brand, model, ref, year, note, photos) $$;
create function public.unwatch_as(who uuid, what uuid) returns void language sql security invoker set search_path = '' as $$ select private.unwatch_as(who, what) $$;
revoke execute on function private.watch_as(uuid, uuid, text, text, text, int, text, jsonb), private.unwatch_as(uuid, uuid) from public;
revoke execute on function public.watch_as(uuid, uuid, text, text, text, int, text, jsonb), public.unwatch_as(uuid, uuid) from public, anon;
grant execute on function private.watch_as(uuid, uuid, text, text, text, int, text, jsonb), private.unwatch_as(uuid, uuid), public.watch_as(uuid, uuid, text, text, text, int, text, jsonb), public.unwatch_as(uuid, uuid) to authenticated;
notify pgrst, 'reload schema';
