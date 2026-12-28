-- L'équipe aime, commente et répond dans les discussions au nom des comptes animés par 10-10. Jamais au nom d'un membre, ni là où ce compte ne pourrait pas aller lui-même.
create function private.may_as(who uuid, what uuid) returns void language plpgsql stable security definer set search_path = '' as $$
declare a uuid;
begin
  if not private.is_team() or not private.ours(who) then raise exception 'interdit' using errcode = '42501'; end if;
  select author into a from public.posts where id = what;
  if a is null then raise exception 'photo introuvable'; end if;
  if exists (select 1 from public.blocks where member = a and target = who)
    or (a <> who and exists (select 1 from public.profiles where id = a and hidden) and not exists (select 1 from public.follows where member = who and target = a)) then raise exception 'interdit' using errcode = '42501'; end if;
end $$;
create function private.like_as(who uuid, what uuid, yes boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.may_as(who, what);
  if yes then insert into public.likes (member, post) values (who, what) on conflict do nothing;
  else delete from public.likes where member = who and post = what; end if;
end $$;
create function private.comment_as(who uuid, what uuid, say text) returns uuid language plpgsql security definer set search_path = '' as $$
declare n uuid;
begin
  perform private.may_as(who, what);
  insert into public.comments (author, post, body) values (who, what, btrim(say)) returning id into n;
  return n;
end $$;
-- Quels comptes animés aiment déjà ces photos.
create function private.likes_as(posts uuid[]) returns table (post uuid, member uuid) language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_team() then raise exception 'interdit' using errcode = '42501'; end if;
  return query select l.post, l.member from public.likes l where l.post = any (posts) and private.ours(l.member);
end $$;
revoke execute on function private.may_as(uuid, uuid), private.like_as(uuid, uuid, boolean), private.comment_as(uuid, uuid, text), private.likes_as(uuid[]) from public;
grant execute on function private.like_as(uuid, uuid, boolean), private.comment_as(uuid, uuid, text), private.likes_as(uuid[]) to authenticated;
create function public.like_as(who uuid, what uuid, yes boolean) returns void language sql security invoker set search_path = '' as $$ select private.like_as(who, what, yes) $$;
create function public.comment_as(who uuid, what uuid, say text) returns uuid language sql security invoker set search_path = '' as $$ select private.comment_as(who, what, say) $$;
create function public.likes_as(posts uuid[]) returns table (post uuid, member uuid) language sql stable security invoker set search_path = '' as $$ select * from private.likes_as(posts) $$;
revoke execute on function public.like_as(uuid, uuid, boolean), public.comment_as(uuid, uuid, text), public.likes_as(uuid[]) from public, anon;
grant execute on function public.like_as(uuid, uuid, boolean), public.comment_as(uuid, uuid, text), public.likes_as(uuid[]) to authenticated;
-- Répondre dans une discussion, au sujet ou à une réponse.
create function private.reply_as(who uuid, what uuid, say text, parent uuid) returns uuid language plpgsql security definer set search_path = '' as $$
declare n uuid;
begin
  if not private.is_team() or not private.ours(who) then raise exception 'interdit' using errcode = '42501'; end if;
  insert into public.replies (author, thread, body, parent) values (who, what, btrim(say), reply_as.parent) returning id into n;
  return n;
end $$;
revoke execute on function private.reply_as(uuid, uuid, text, uuid) from public; grant execute on function private.reply_as(uuid, uuid, text, uuid) to authenticated;
create function public.reply_as(who uuid, what uuid, say text, parent uuid default null) returns uuid language sql security invoker set search_path = '' as $$ select private.reply_as(who, what, say, parent) $$;
revoke execute on function public.reply_as(uuid, uuid, text, uuid) from public, anon; grant execute on function public.reply_as(uuid, uuid, text, uuid) to authenticated;
