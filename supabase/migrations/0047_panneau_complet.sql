-- Tout faire depuis « Mes comptes » : lire ce que l'on dit aux comptes 10-10 et répondre, reposter, ouvrir un sujet, changer un profil, ajouter un compte.
create function private.only_ours(who uuid) returns void language plpgsql stable security definer set search_path = '' as $$
begin if not private.is_team() or not coalesce(private.ours(who), false) then raise exception 'interdit' using errcode = '42501'; end if; end $$;

-- Ce que les membres ont écrit aux comptes 10-10 : sous leurs photos, dans leurs sujets, en réponse, ou en les citant.
create function private.inbox_as() returns table (kind text, id uuid, me uuid, actor uuid, body text, post uuid, thread uuid, about text, photo text, created_at timestamptz, done boolean) language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_team() then raise exception 'interdit' using errcode = '42501'; end if;
  return query select * from (
    select 'comment'::text, c.id, h.id, c.author, c.body, c.post, null::uuid, p.model, p.photo, c.created_at,
      exists (select 1 from public.comments d join public.profiles a on a.id = c.author where d.post = c.post and d.author = h.id and d.created_at > c.created_at and position('@' || a.handle in d.body) > 0)
    from public.comments c join public.posts p on p.id = c.post join public.profiles h on private.ours(h.id) and (h.id = p.author or c.body ~ ('(^|[^a-z0-9-])@' || h.handle || '($|[^a-z0-9-])'))
    where not private.ours(c.author)
    union all
    select 'reply'::text, r.id, h.id, r.author, r.body, null::uuid, r.thread, t.title, null::text, r.created_at, exists (select 1 from public.replies d where d.parent = r.id and d.author = h.id)
    from public.replies r join public.threads t on t.id = r.thread left join public.replies q on q.id = r.parent join public.profiles h on private.ours(h.id) and h.id = coalesce(q.author, t.author)
    where not private.ours(r.author)
  ) x order by 10 desc limit 100;
end $$;
create function private.repost_as(who uuid, what uuid, yes boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.may_as(who, what);
  if yes then
    if exists (select 1 from public.posts p join public.profiles a on a.id = p.author where p.id = what and a.hidden) then raise exception 'interdit' using errcode = '42501'; end if;
    insert into public.reposts (member, post) values (who, what) on conflict do nothing;
  else delete from public.reposts r where r.member = who and r.post = what; end if;
end $$;
create function private.reposts_as(posts uuid[]) returns table (post uuid, member uuid) language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_team() then raise exception 'interdit' using errcode = '42501'; end if;
  return query select r.post, r.member from public.reposts r where r.post = any (posts) and private.ours(r.member);
end $$;
create function private.thread_as(who uuid, brand text, title text, say text) returns uuid language plpgsql security definer set search_path = '' as $$
declare n uuid;
begin
  perform private.only_ours(who);
  insert into public.threads (author, brand, title, body) values (who, thread_as.brand, btrim(thread_as.title), btrim(say)) returning id into n; return n;
end $$;
create function private.edit_as(who uuid, handle text, name text, city text, bio text) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.only_ours(who);
  update public.profiles p set handle = edit_as.handle, name = btrim(edit_as.name), city = btrim(edit_as.city), bio = btrim(edit_as.bio) where p.id = who;
end $$;
create function private.avatar_as(who uuid, path text) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.only_ours(who);
  if path is not null and path not like who::text || '/%' then raise exception 'interdit' using errcode = '42501'; end if;
  update public.profiles set avatar = path where id = who;
end $$;
-- Sans numéro de fondateur : ils restent pour les vrais inscrits.
create function private.new_as(handle text, name text) returns uuid language plpgsql security definer set search_path = '' as $$
declare n int; who uuid;
begin
  if not private.is_team() then raise exception 'interdit' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(1011);
  select g into n from generate_series(1, 255) g where not exists (select 1 from public.profiles p where p.id = ('00000000-0000-4000-8000-1000000000' || lpad(to_hex(g), 2, '0'))::uuid) order by g limit 1;
  who := ('00000000-0000-4000-8000-1000000000' || lpad(to_hex(n), 2, '0'))::uuid;
  insert into public.profiles (id, handle, name, lang) values (who, new_as.handle, btrim(new_as.name), 'fr'); return who;
end $$;
do $$ declare f record; begin
  for f in select p.oid::regprocedure::text sig, p.proname, pg_get_function_arguments(p.oid) args, pg_get_function_result(p.oid) res, p.proretset, p.provolatile,
      (select string_agg('$' || i, ', ') from generate_series(1, p.pronargs) i) call
    from pg_proc p where p.pronamespace = 'private'::regnamespace and p.proname in ('inbox_as', 'repost_as', 'reposts_as', 'thread_as', 'edit_as', 'avatar_as', 'new_as') loop
    execute format('revoke execute on function %s from public', f.sig); execute format('grant execute on function %s to authenticated', f.sig);
    execute format('create function public.%I(%s) returns %s language sql %s security invoker set search_path = '''' as $q$ select %s private.%I(%s) $q$', f.proname, f.args, f.res, case when f.provolatile = 's' then 'stable' else 'volatile' end, case when f.proretset then '* from' else '' end, f.proname, coalesce(f.call, ''));
    execute format('revoke execute on function %s from public, anon', replace(f.sig, 'private.', 'public.')); execute format('grant execute on function %s to authenticated', replace(f.sig, 'private.', 'public.'));
  end loop;
end $$;
revoke execute on function private.only_ours(uuid) from public;

-- Citer quelqu'un qui a déjà commenté la photo, c'est lui répondre : la personne est prévenue. Vaut pour tout le monde.
create function private.cited() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.notifications (member, actor, kind, post)
  select distinct p.id, new.author, 'reply', new.post from public.comments c join public.profiles p on p.id = c.author
  where c.post = new.post and p.id <> new.author and new.body ~ ('(^|[^a-z0-9-])@' || p.handle || '($|[^a-z0-9-])')
    and p.id <> (select author from public.posts where id = new.post) -- l'auteur est déjà prévenu du commentaire
    and not exists (select 1 from public.blocks b where b.member = p.id and b.target = new.author);
  return null;
exception when others then return null; -- commenter passe avant prévenir
end $$;
revoke execute on function private.cited() from public;
create trigger n2 after insert on public.comments for each row execute function private.cited();
notify pgrst, 'reload schema';
