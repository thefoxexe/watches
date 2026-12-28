-- Un cœur suffit : ce que mon compte a aimé n'attend plus de réponse. Dans une discussion, ce cœur est un vote pour.
do $$ declare d text := pg_get_functiondef('private.inbox_as()'::regprocedure); e text; begin
  e := replace(d, 'c.created_at,
      exists (', 'c.created_at,
      exists (select 1 from public.comment_likes l where l.comment = c.id and l.member = h.id) or exists ('); if e = d then raise exception 'inbox_as : commentaires introuvables'; end if; d := e;
  e := replace(d, 'r.created_at, exists (', 'r.created_at, exists (select 1 from public.reply_votes l where l.target = r.id and l.member = h.id and l.value = 1) or exists ('); if e = d then raise exception 'inbox_as : réponses introuvables'; end if;
  execute e; end $$;
create or replace function private.like_comment_as(who uuid, what uuid, yes boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.replies where id = what) then
    perform private.only_ours(who);
    if yes then insert into public.reply_votes (member, target, value) values (who, what, 1) on conflict (member, target) do update set value = 1; else delete from public.reply_votes l where l.member = who and l.target = what; end if;
    return;
  end if;
  perform private.may_as(who, (select post from public.comments where id = what));
  if yes then insert into public.comment_likes (member, comment) values (who, what) on conflict do nothing; else delete from public.comment_likes l where l.member = who and l.comment = what; end if;
end $$;
create or replace function private.comment_likes_as(comments uuid[]) returns table (comment uuid, member uuid) language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_team() then raise exception 'interdit' using errcode = '42501'; end if;
  return query select l.comment, l.member from public.comment_likes l where l.comment = any (comments) and private.ours(l.member)
    union all select l.target, l.member from public.reply_votes l where l.target = any (comments) and private.ours(l.member) and l.value = 1;
end $$;

-- D'où viennent les visites, et où l'inscription s'arrête. Des compteurs par jour, sans rien sur la personne.
create table private.steps (day date not null default (now() at time zone 'Europe/Zurich')::date, source text not null, step text not null, n int not null default 0, primary key (day, source, step));
create function private.step(source text, what text) returns void language plpgsql security definer set search_path = '' as $$
declare s text := source; today date := (now() at time zone 'Europe/Zurich')::date;
begin
  if what not in ('visite', 'ouvert', 'ecrit', 'bloque-pseudo', 'bloque-email', 'bloque-mot', 'bloque-case', 'pseudo-pris', 'email-pris', 'erreur') then return; end if;
  if s is null or s !~ '^[a-z0-9.-]{1,40}$' then s := 'autre'; end if;
  -- N'importe qui peut appeler ce compteur : le nombre de sources par jour est donc borné.
  if (select count(distinct x.source) from private.steps x where x.day = today) >= 60 and not exists (select 1 from private.steps x where x.day = today and x.source = s) then s := 'autre'; end if;
  insert into private.steps as x (day, source, step, n) values (today, s, what, 1) on conflict on constraint steps_pkey do update set n = x.n + 1;
end $$;
create function public.step(source text, what text) returns void language sql security invoker set search_path = '' as $$ select private.step(source, what) $$;
-- Les inscrits et les premières photos viennent des comptes eux-mêmes, pas du compteur.
create function private.funnel(days int) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare debut date := (now() at time zone 'Europe/Zurich')::date - least(greatest(days, 1), 365) + 1; out jsonb;
begin
  if not private.is_team() then raise exception 'interdit' using errcode = '42501'; end if;
  with a as (select source, step, sum(n)::int n from private.steps where day >= debut group by 1, 2),
    b as (select case when u.raw_user_meta_data ->> 'source' ~ '^[a-z0-9.-]{1,40}$' then u.raw_user_meta_data ->> 'source' else 'autre' end source, p.id, p.posts from auth.users u join public.profiles p on p.id = u.id where u.raw_user_meta_data ? 'source' and (p.created_at at time zone 'Europe/Zurich')::date >= debut),
    c as (select source, step, n from a union all select source, 'inscrit', count(*)::int from b group by 1 union all select source, 'photo', count(*)::int from b where posts > 0 group by 1
      union all select source, 'alerte', count(*)::int from b where exists (select 1 from public.push_subs s where s.member = b.id) group by 1)
  select coalesce(jsonb_agg(jsonb_build_object('source', source, 'steps', steps) order by total desc, source), '[]') into out from (select source, jsonb_object_agg(step, n) steps, sum(n) filter (where step in ('visite', 'inscrit')) total from c group by source) x;
  return out;
end $$;
create function public.funnel(days int) returns jsonb language sql stable security invoker set search_path = '' as $$ select private.funnel(days) $$;
revoke execute on function private.step(text, text), public.step(text, text), private.funnel(int), public.funnel(int) from public;
revoke execute on function public.funnel(int) from anon;
grant execute on function private.step(text, text), public.step(text, text) to anon, authenticated;
grant execute on function private.funnel(int), public.funnel(int) to authenticated;
notify pgrst, 'reload schema';
