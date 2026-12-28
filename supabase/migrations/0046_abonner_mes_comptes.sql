-- L'équipe abonne les comptes animés par 10-10 à d'autres membres. Un compte privé reçoit une demande, un blocage est respecté.
create function private.follow_as(who uuid, target uuid, yes boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_team() or not private.ours(who) or who = follow_as.target then raise exception 'interdit' using errcode = '42501'; end if;
  if not yes then
    delete from public.follows f where f.member = who and f.target = follow_as.target;
    delete from public.follow_requests f where f.member = who and f.target = follow_as.target; return;
  end if;
  if exists (select 1 from public.blocks b where b.member = follow_as.target and b.target = who) then raise exception 'interdit' using errcode = '42501'; end if;
  if exists (select 1 from public.follows f where f.member = who and f.target = follow_as.target) then return; end if;
  if exists (select 1 from public.profiles p where p.id = follow_as.target and p.hidden) then
    insert into public.follow_requests (member, target) values (who, follow_as.target) on conflict do nothing;
  else insert into public.follows (member, target) values (who, follow_as.target) on conflict do nothing; end if;
end $$;
-- Les abonnements et les demandes en attente des comptes animés.
create function private.follows_as() returns table (member uuid, target uuid, asked boolean) language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_team() then raise exception 'interdit' using errcode = '42501'; end if;
  return query select f.member, f.target, false from public.follows f where private.ours(f.member) union all select r.member, r.target, true from public.follow_requests r where private.ours(r.member);
end $$;
revoke execute on function private.follow_as(uuid, uuid, boolean), private.follows_as() from public;
grant execute on function private.follow_as(uuid, uuid, boolean), private.follows_as() to authenticated;
create function public.follow_as(who uuid, target uuid, yes boolean) returns void language sql security invoker set search_path = '' as $$ select private.follow_as(who, target, yes) $$;
create function public.follows_as() returns table (member uuid, target uuid, asked boolean) language sql stable security invoker set search_path = '' as $$ select * from private.follows_as() $$;
revoke execute on function public.follow_as(uuid, uuid, boolean), public.follows_as() from public, anon;
grant execute on function public.follow_as(uuid, uuid, boolean), public.follows_as() to authenticated;
