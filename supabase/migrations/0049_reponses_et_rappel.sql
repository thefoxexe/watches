-- Sous une photo, une réponse se range sous le commentaire auquel elle répond.
alter table public.comments add column parent uuid references public.comments on delete cascade;
create index on public.comments (parent) where parent is not null;
grant insert (parent) on public.comments to authenticated;
create function private.same_post() returns trigger language plpgsql security definer set search_path = '' as $$
begin if not exists (select 1 from public.comments c where c.id = new.parent and c.post = new.post) then raise exception 'commentaire introuvable' using errcode = '23503'; end if; return new; end $$;
revoke execute on function private.same_post() from public;
create trigger a1 before insert on public.comments for each row when (new.parent is not null) execute function private.same_post();

-- On prévient l'auteur du commentaire, avec ou sans @pseudo.
create or replace function private.cited() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.notifications (member, actor, kind, post)
  select distinct p.id, new.author, 'reply', new.post from public.comments c join public.profiles p on p.id = c.author
  where c.post = new.post and p.id <> new.author and (c.id = new.parent or new.body ~ ('(^|[^a-z0-9-])@' || p.handle || '($|[^a-z0-9-])'))
    and p.id <> (select author from public.posts where id = new.post)
    and not exists (select 1 from public.blocks b where b.member = p.id and b.target = new.author);
  return null;
exception when others then return null;
end $$;

-- Les réponses déjà écrites avec @pseudo rejoignent leur commentaire.
update public.comments c set parent = (select d.id from public.comments d join public.profiles a on a.id = d.author where d.post = c.post and d.created_at < c.created_at and d.author <> c.author and c.body like '@' || a.handle || ' %' order by d.created_at desc limit 1) where c.body like '@%';
update public.comments c set body = btrim(regexp_replace(c.body, '^@[a-z0-9-]+\s+', '')) where c.parent is not null and private.ours(c.author) and btrim(regexp_replace(c.body, '^@[a-z0-9-]+\s+', '')) <> '';

drop function public.comment_as(uuid, uuid, text); drop function private.comment_as(uuid, uuid, text);
create function private.comment_as(who uuid, what uuid, say text, parent uuid) returns uuid language plpgsql security definer set search_path = '' as $$
declare n uuid;
begin
  perform private.may_as(who, what);
  insert into public.comments (author, post, body, parent) values (who, what, btrim(say), comment_as.parent) returning id into n; return n;
end $$;
create function public.comment_as(who uuid, what uuid, say text, parent uuid default null) returns uuid language sql security invoker set search_path = '' as $$ select private.comment_as(who, what, say, parent) $$;
revoke execute on function private.comment_as(uuid, uuid, text, uuid), public.comment_as(uuid, uuid, text, uuid) from public;
revoke execute on function public.comment_as(uuid, uuid, text, uuid) from anon;
grant execute on function private.comment_as(uuid, uuid, text, uuid), public.comment_as(uuid, uuid, text, uuid) to authenticated;

create or replace function private.inbox_as() returns table (kind text, id uuid, me uuid, actor uuid, body text, post uuid, thread uuid, about text, photo text, created_at timestamptz, done boolean) language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_team() then raise exception 'interdit' using errcode = '42501'; end if;
  return query select * from (
    select 'comment'::text, c.id, h.id, c.author, c.body, c.post, null::uuid, p.model, p.photo, c.created_at,
      exists (select 1 from public.comments d join public.profiles a on a.id = c.author where d.post = c.post and d.author = h.id and d.created_at > c.created_at and (d.parent = c.id or position('@' || a.handle in d.body) > 0))
    from public.comments c join public.posts p on p.id = c.post left join public.comments q on q.id = c.parent
      join public.profiles h on private.ours(h.id) and (h.id = q.author or (q.id is null and h.id = p.author) or c.body ~ ('(^|[^a-z0-9-])@' || h.handle || '($|[^a-z0-9-])'))
    where not private.ours(c.author)
    union all
    select 'reply'::text, r.id, h.id, r.author, r.body, null::uuid, r.thread, t.title, null::text, r.created_at, exists (select 1 from public.replies d where d.parent = r.id and d.author = h.id)
    from public.replies r join public.threads t on t.id = r.thread left join public.replies q on q.id = r.parent join public.profiles h on private.ours(h.id) and h.id = coalesce(q.author, t.author)
    where not private.ours(r.author)
  ) x order by 10 desc limit 100;
end $$;

-- Le lendemain matin, un seul rappel par mail : une réponse ou un commentaire déjà annoncé, pas lu, et personne n'est revenu depuis.
alter table private.reach add column again bigint not null default 0;
create function private.reminders(room int) returns jsonb language plpgsql security definer set search_path = '' as $$
declare out jsonb := '[]'; r record; items jsonb; top bigint; low bigint;
begin
  for r in
    select x.member, x.last, x.again, x.token, u.email, p.handle, p.lang, (select max(coalesce(z.refreshed_at at time zone 'UTC', z.created_at)) from auth.sessions z where z.user_id = x.member) came, f::public.push_prefs f
    from private.reach x join public.profiles p on p.id = x.member join auth.users u on u.id = x.member left join public.push_prefs f on f.member = x.member
    where u.email_confirmed_at is not null and u.email is not null and private.wants('reply', f, true) and extract(hour from now() at time zone coalesce(f.tz, 'Europe/Zurich')) between 8 and 10
      and (x.news_at is null or x.news_at < now() - interval '8 hours') order by x.news_at nulls first
  loop
    exit when room <= 0;
    with un as (select n.* from public.notifications n where n.member = r.member and not n.seen and n.kind in ('comment', 'reply') and n.id > r.again and n.id <= r.last
        and n.created_at between now() - interval '3 days' and now() - interval '10 hours' and n.created_at > coalesce(r.came, '-infinity')),
      g as (select kind, post, thread, max(id) id, min(id) low from un group by kind, post, thread)
    -- « news.ts » écrit « @ » puis l'auteur pour une sorte qu'il ne connaît pas : la phrase du rappel passe donc entière par « actor ».
    select jsonb_agg(jsonb_build_object('kind', 'rappel', 'n', 1, 'post', g.post, 'thread', g.thread, 'brand', null, 'photo', (select photo from public.posts where id = g.post),
        'actor', a.handle || case r.lang when 'en' then case g.kind when 'reply' then ' replied to you. You haven’t read it yet' else ' commented on your photo. You haven’t read it yet' end
          when 'de' then case g.kind when 'reply' then ' hat dir geantwortet. Du hast es noch nicht gelesen' else ' hat dein Foto kommentiert. Du hast es noch nicht gelesen' end
          when 'it' then case g.kind when 'reply' then ' ti ha risposto. Non l’hai ancora letto' else ' ha commentato la tua foto. Non l’hai ancora letto' end
          else case g.kind when 'reply' then ' vous a répondu. Vous ne l’avez pas encore lu' else ' a commenté votre photo. Vous ne l’avez pas encore lu' end end,
        'said', left(case when g.thread is null then (select body from public.comments c where c.post = g.post and c.author = l.actor order by created_at desc limit 1) else (select body from public.replies c where c.thread = g.thread and c.author = l.actor order by created_at desc limit 1) end, 160))
        order by g.id desc), max(g.id), min(g.low)
      into items, top, low from g join public.notifications l on l.id = g.id join public.profiles a on a.id = l.actor;
    continue when items is null;
    update private.reach set again = top, news_at = now() where member = r.member; room := room - 1;
    out := out || jsonb_build_object('kind', 'activite', 'member', r.member, 'to', r.email, 'handle', r.handle, 'lang', r.lang, 'token', r.token, 'prev', low - 1, 'last', top || '-rappel', 'items', items);
  end loop;
  return out;
end $$;
revoke execute on function private.reminders(int) from public;

-- Dans le mail : le texte d'une réponse écrite sous une photo, puis les rappels.
do $$ declare d text := pg_get_functiondef('public.news_due(text)'::regprocedure); e text; begin
  e := replace(d, 'when ''reply'' then (select body from public.replies c where c.thread = g.thread and c.author = l.actor order by created_at desc limit 1) end', 'when ''reply'' then case when g.thread is null then (select body from public.comments c where c.post = g.post and c.author = l.actor order by created_at desc limit 1) else (select body from public.replies c where c.thread = g.thread and c.author = l.actor order by created_at desc limit 1) end end');
  if e = d then raise exception 'news_due : texte introuvable'; end if; d := e;
  e := regexp_replace(d, '\n  -- Dimanche dès 18 h', E'\n  out := out || private.reminders(room);\n  -- Dimanche dès 18 h'); if e = d then raise exception 'news_due : place introuvable'; end if;
  execute e; end $$;
notify pgrst, 'reload schema';
