-- Une montre ajoutée à la collection de mon compte depuis l'une de ses publications : la publication la montre ensuite.
create function private.link_as(who uuid, what uuid, watch uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.only_ours(who);
  if not exists (select 1 from public.watches w where w.id = link_as.watch and w.owner = who) then raise exception 'interdit' using errcode = '42501'; end if;
  update public.posts p set watch = link_as.watch where p.id = what and p.author = who;
end $$;
create function public.link_as(who uuid, what uuid, watch uuid) returns void language sql security invoker set search_path = '' as $$ select private.link_as(who, what, watch) $$;
revoke execute on function private.link_as(uuid, uuid, uuid) from public; revoke execute on function public.link_as(uuid, uuid, uuid) from public, anon;
grant execute on function private.link_as(uuid, uuid, uuid), public.link_as(uuid, uuid, uuid) to authenticated;
notify pgrst, 'reload schema';
