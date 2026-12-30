-- Voter pour ou contre un sujet ou une réponse au nom d'un de mes comptes ; 0 retire le vote.
create function private.vote_as(who uuid, what uuid, v int) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.only_ours(who); if v is null or v not in (-1, 0, 1) then raise exception 'vote invalide'; end if;
  if exists (select 1 from public.threads where id = what) then
    if v = 0 then delete from public.thread_votes l where l.member = who and l.target = what; else insert into public.thread_votes (member, target, value) values (who, what, v) on conflict (member, target) do update set value = excluded.value; end if;
  elsif exists (select 1 from public.replies where id = what) then
    if v = 0 then delete from public.reply_votes l where l.member = who and l.target = what; else insert into public.reply_votes (member, target, value) values (who, what, v) on conflict (member, target) do update set value = excluded.value; end if;
  else raise exception 'message introuvable'; end if;
end $$;
create function public.vote_as(who uuid, what uuid, v int) returns void language sql security invoker set search_path = '' as $$ select private.vote_as(who, what, v) $$;
create function private.votes_as(ids uuid[]) returns table (target uuid, member uuid, value int) language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_team() then raise exception 'interdit' using errcode = '42501'; end if;
  return query select l.target, l.member, l.value::int from public.thread_votes l where l.target = any (ids) and private.ours(l.member) union all select l.target, l.member, l.value::int from public.reply_votes l where l.target = any (ids) and private.ours(l.member);
end $$;
create function public.votes_as(ids uuid[]) returns table (target uuid, member uuid, value int) language sql stable security invoker set search_path = '' as $$ select * from private.votes_as(ids) $$;
revoke execute on function private.vote_as(uuid, uuid, int), public.vote_as(uuid, uuid, int), private.votes_as(uuid[]), public.votes_as(uuid[]) from public;
revoke execute on function public.vote_as(uuid, uuid, int), public.votes_as(uuid[]) from anon;
grant execute on function private.vote_as(uuid, uuid, int), public.vote_as(uuid, uuid, int), private.votes_as(uuid[]), public.votes_as(uuid[]) to authenticated;
notify pgrst, 'reload schema';
