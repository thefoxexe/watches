-- Notifications : l'application toujours, le mail par défaut, le téléphone pour qui l'active. Chacun règle chaque type, sur chaque canal.
create function private.tz_ok(t text) returns boolean language plpgsql immutable set search_path = '' as $$ begin perform now() at time zone t; return true; exception when others then return false; end $$;
alter table public.push_prefs
  add column friends boolean not null default true, add column daily boolean not null default false, add column quiet boolean not null default true,
  add column mail boolean not null default true, add column mail_comments boolean not null default true, add column mail_follows boolean not null default true, add column mail_likes boolean not null default true,
  add column mail_friends boolean not null default true, add column mail_market boolean not null default true, add column mail_weekly boolean not null default true,
  add column tz text not null default 'Europe/Zurich' check (char_length(tz) <= 60 and private.tz_ok(tz));
grant execute on function private.tz_ok(text) to authenticated;
grant insert (friends, daily, quiet, mail, mail_comments, mail_follows, mail_likes, mail_friends, mail_market, mail_weekly, tz), update (friends, daily, quiet, mail, mail_comments, mail_follows, mail_likes, mail_friends, mail_market, mail_weekly, tz) on public.push_prefs to authenticated;

-- Ce que chacun a déjà reçu par mail, et le jeton qui permet de se désinscrire sans se connecter.
create table private.reach (
  member uuid primary key references public.profiles on delete cascade, token uuid not null unique default gen_random_uuid(),
  last bigint not null default 0, news_at timestamptz, week_at timestamptz, likes_at timestamptz
);
create table private.nudges (id bigint generated always as identity primary key, member uuid not null references public.profiles on delete cascade, kind text not null check (kind in ('matin', 'jour')), n int not null default 0, at timestamptz not null default now());
create index on private.nudges (member, kind, at);
alter table private.reach enable row level security; alter table private.nudges enable row level security;
revoke all on private.reach, private.nudges from public, anon, authenticated;
-- Ce qui date d'avant ce système ne repart pas par mail ; et le premier résumé attend la semaine prochaine.
insert into private.reach (member, last) select p.id, coalesce((select max(id) from public.notifications), 0) from public.profiles p join auth.users u on u.id = p.id;

create function private.wants(kind text, p public.push_prefs, by_mail boolean) returns boolean language sql immutable set search_path = '' as $$
  select case when by_mail then coalesce(p.mail, true) and coalesce(case when kind in ('like', 'repost') then p.mail_likes when kind in ('comment', 'reply') then p.mail_comments when kind in ('follow', 'ask', 'accepted') then p.mail_follows when kind = 'post' then p.mail_friends end, true)
    else coalesce(case when kind in ('like', 'repost') then p.likes when kind = 'comment' then p.comments when kind = 'reply' then p.replies when kind in ('follow', 'ask', 'accepted') then p.follows when kind = 'post' then p.friends end, true) end $$;
create function private.night(p public.push_prefs) returns boolean language sql stable set search_path = '' as $$ select extract(hour from now() at time zone coalesce(p.tz, 'Europe/Zurich')) not between 8 and 21 $$;

-- Une nouvelle photo prévient les abonnés : une fois par jour et par auteur, jamais pour une photo antidatée.
create function private.posted() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.created_at < now() - interval '1 hour' then return null; end if;
  insert into public.notifications (member, actor, kind, post)
    select f.member, new.author, 'post', new.id from public.follows f join auth.users u on u.id = f.member
    where f.target = new.author and f.member <> new.author
      and not exists (select 1 from public.blocks b where (b.member = f.member and b.target = new.author) or (b.member = new.author and b.target = f.member))
      and not exists (select 1 from public.notifications n where n.member = f.member and n.actor = new.author and n.kind = 'post' and n.created_at > now() - interval '20 hours');
  return null;
exception when others then return null; -- publier passe avant prévenir
end $$;
create trigger n1 after insert on public.posts for each row execute function private.posted();

-- Le téléphone : rien la nuit, un seul « j'aime » par demi-heure, trois photos d'amis par jour.
create or replace function private.push() returns trigger language plpgsql security definer set search_path = '' as $$
declare k private.push_keys; p public.push_prefs;
begin
  select * into k from private.push_keys;
  if k.url is null or k.pub is null or not exists (select 1 from public.push_subs where member = new.member) then return null; end if;
  select * into p from public.push_prefs where member = new.member;
  if not private.wants(new.kind, p, false) or (coalesce(p.quiet, true) and private.night(p)) then return null; end if;
  if new.kind = 'post' and (select count(*) from public.notifications where member = new.member and kind = 'post' and created_at > now() - interval '20 hours') > 3 then return null; end if;
  if new.kind in ('like', 'repost') then
    insert into private.reach as r (member, likes_at) values (new.member, now()) on conflict (member) do update set likes_at = now() where r.likes_at is null or r.likes_at < now() - interval '30 minutes';
    if not found then return null; end if;
  end if;
  execute 'select net.http_post(url := $1, body := $2, headers := $3)' using k.url, jsonb_build_object('id', new.id), jsonb_build_object('content-type', 'application/json', 'x-push', k.secret);
  return null;
exception when others then return null;
end $$;

-- « Et 3 autres » : l'alerte dit combien de personnes sont derrière la même photo.
create or replace function public.push_job(n bigint, s text) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from private.push_keys where secret = s) then raise exception 'interdit' using errcode = '42501'; end if;
  return (select jsonb_build_object('kind', x.kind, 'post', x.post, 'thread', x.thread, 'brand', x.brand, 'actor', a.handle, 'lang', m.lang,
    'others', case when x.kind in ('like', 'repost', 'comment') then (select count(distinct o.actor) from public.notifications o where o.member = x.member and o.kind = x.kind and o.post = x.post and o.actor <> x.actor and not o.seen) else 0 end,
    'unread', (select count(*) from public.notifications u where u.member = x.member and not u.seen),
    'jwk', (select jwk from private.push_keys), 'pub', (select pub from private.push_keys),
    'subs', (select coalesce(jsonb_agg(jsonb_build_object('id', d.id, 'endpoint', d.endpoint, 'p256dh', d.p256dh, 'auth', d.auth)), '[]') from public.push_subs d where d.member = x.member))
    from (select kind, post, thread, brand, actor, member from public.notifications where id = n union all select 'essai', null, null, null, member, member from private.push_tests where id = -n) x join public.profiles a on a.id = x.actor join public.profiles m on m.id = x.member);
end $$;
create function public.push_nudge(job bigint, s text) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from private.push_keys where secret = s) then raise exception 'interdit' using errcode = '42501'; end if;
  return (select jsonb_build_object('kind', x.kind, 'post', null, 'thread', null, 'brand', null, 'actor', '', 'others', x.n, 'lang', m.lang,
    'unread', (select count(*) from public.notifications u where u.member = x.member and not u.seen),
    'jwk', (select jwk from private.push_keys), 'pub', (select pub from private.push_keys),
    'subs', (select coalesce(jsonb_agg(jsonb_build_object('id', d.id, 'endpoint', d.endpoint, 'p256dh', d.p256dh, 'auth', d.auth)), '[]') from public.push_subs d where d.member = x.member))
    from private.nudges x join public.profiles m on m.id = x.member where x.id = job);
end $$;

-- À 8 h, ce qui est arrivé la nuit, en une seule fois ; à 10 h 10, « What are you wearing? » pour qui l'a demandé et n'a encore rien montré.
create function private.nudge() returns int language plpgsql security definer set search_path = '' as $$
declare k private.push_keys; r record; c int := 0;
begin
  delete from private.nudges where at < now() - interval '3 days';
  select * into k from private.push_keys;
  for r in
    with d as (select m.member, p.*::public.push_prefs p, now() at time zone coalesce(p.tz, 'Europe/Zurich') t from (select distinct member from public.push_subs) m left join public.push_prefs p on p.member = m.member),
      due as (
        select d.member, 'matin' kind, (select count(*)::int from public.notifications n where n.member = d.member and not n.seen and n.created_at > now() - interval '11 hours' and private.wants(n.kind, d.p, false)
          and extract(hour from n.created_at at time zone coalesce((d.p).tz, 'Europe/Zurich')) not between 8 and 21) n from d where coalesce((d.p).quiet, true) and extract(hour from d.t) = 8
        union all
        select d.member, 'jour', 1 from d where (d.p).daily and d.t::time between '10:10' and '10:25'
          and not exists (select 1 from public.moments x where x.author = d.member and x.created_at > now() - interval '10 hours')
      )
    insert into private.nudges (member, kind, n) select due.member, due.kind, due.n from due where due.n > 0 and not exists (select 1 from private.nudges x where x.member = due.member and x.kind = due.kind and x.at > now() - interval '20 hours') returning id
  loop
    c := c + 1;
    if k.url is not null then execute 'select net.http_post(url := $1, body := $2, headers := $3)' using k.url, jsonb_build_object('nudge', r.id), jsonb_build_object('content-type', 'application/json', 'x-push', k.secret); end if;
  end loop;
  return c;
end $$;

-- Les mails : jamais un par « j'aime ». Une réponse ou un commentaire non vu part après 15 minutes, au plus toutes les 3 heures ;
-- le reste attend le mail du soir. Ce qui a été vu dans l'application ne part pas. Rien la nuit. Quatre-vingts par jour, tous membres confondus.
create function public.news_due(s text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare out jsonb := '[]'; r record; items jsonb; top bigint; room int; best jsonb; talk jsonb;
begin
  if not exists (select 1 from private.push_keys where secret = s) then raise exception 'interdit' using errcode = '42501'; end if;
  if not pg_try_advisory_xact_lock(1010) then return out; end if;
  insert into private.reach (member) select p.id from public.profiles p join auth.users u on u.id = p.id where not exists (select 1 from private.reach x where x.member = p.id) on conflict do nothing;
  select least(15, 80 - (count(*) filter (where news_at > now() - interval '24 hours') + count(*) filter (where week_at > now() - interval '24 hours')))::int into room from private.reach;
  for r in
    select x.member, x.last, x.token, u.email, p.handle, p.lang, f::public.push_prefs f
    from private.reach x join public.profiles p on p.id = x.member join auth.users u on u.id = x.member left join public.push_prefs f on f.member = x.member
    where u.email_confirmed_at is not null and u.email is not null and coalesce(f.mail, true) and not private.night(f) and (x.news_at is null or x.news_at < now() - interval '3 hours')
      and exists (select 1 from public.notifications n where n.member = x.member and not n.seen and n.id > x.last and n.created_at between now() - interval '7 days' and now() - interval '15 minutes' and private.wants(n.kind, f, true)
        and (n.kind not in ('like', 'repost', 'follow', 'post', 'vote') or (extract(hour from now() at time zone coalesce(f.tz, 'Europe/Zurich')) >= 18 and (x.news_at is null or x.news_at < now() - interval '20 hours'))))
    order by x.news_at nulls first limit greatest(room, 0)
  loop
    with un as (select n.* from public.notifications n where n.member = r.member and not n.seen and n.id > r.last and n.created_at > now() - interval '7 days' and private.wants(n.kind, r.f, true)),
      g as (select kind, post, thread, brand, count(distinct actor) n, max(id) id from un group by kind, post, thread, brand)
    select jsonb_agg(jsonb_build_object('kind', g.kind, 'n', g.n, 'actor', a.handle, 'post', g.post, 'thread', g.thread, 'brand', g.brand, 'photo', (select photo from public.posts where id = g.post),
        'said', left(case g.kind when 'comment' then (select body from public.comments c where c.post = g.post and c.author = l.actor order by created_at desc limit 1) when 'reply' then (select body from public.replies c where c.thread = g.thread and c.author = l.actor order by created_at desc limit 1) end, 160))
        order by g.kind in ('like', 'repost', 'follow', 'post', 'vote'), g.id desc), max(g.id)
      into items, top from g join public.notifications l on l.id = g.id join public.profiles a on a.id = l.actor;
    continue when items is null;
    update private.reach set last = top, news_at = now() where member = r.member; room := room - 1;
    out := out || jsonb_build_object('kind', 'activite', 'member', r.member, 'to', r.email, 'handle', r.handle, 'lang', r.lang, 'token', r.token, 'prev', r.last, 'last', top, 'items', items);
  end loop;

  -- Dimanche dès 18 h : les plus belles photos de la semaine. Seulement s'il y en a trois, et à qui est encore venu depuis deux mois.
  for r in
    select x.member, x.token, u.email, p.handle, p.lang from private.reach x join public.profiles p on p.id = x.member join auth.users u on u.id = x.member left join public.push_prefs f on f.member = x.member
    where u.email_confirmed_at is not null and u.email is not null and coalesce(f.mail, true) and coalesce(f.mail_weekly, true) and p.created_at < now() - interval '3 days' and (x.week_at is null or x.week_at < now() - interval '5 days')
      and extract(isodow from now() at time zone coalesce(f.tz, 'Europe/Zurich')) = 7 and extract(hour from now() at time zone coalesce(f.tz, 'Europe/Zurich')) between 18 and 21
      and exists (select 1 from auth.sessions z where z.user_id = x.member and coalesce(z.refreshed_at at time zone 'UTC', z.created_at) > now() - interval '60 days')
    order by x.week_at nulls first limit greatest(room, 0)
  loop
    select jsonb_agg(jsonb_build_object('id', b.id, 'photo', b.photo, 'actor', b.handle, 'what', case when b.brand in ('horlogerie', 'autres', 'vintage') then b.model else btrim(b.name || ' ' || b.model) end)) into best from (
      select o.id, o.photo, a.handle, o.brand, o.model, c.name from public.posts o join public.profiles a on a.id = o.author join public.brands c on c.slug = o.brand
      where o.created_at between now() - interval '7 days' and now() and o.author <> r.member and (not a.hidden or exists (select 1 from public.follows w where w.member = r.member and w.target = o.author))
        and not exists (select 1 from public.blocks b where (b.member = r.member and b.target = o.author) or (b.member = o.author and b.target = r.member))
      order by exists (select 1 from public.follows w where w.member = r.member and w.target = o.author) desc, o.likes desc, o.created_at desc limit 3) b;
    continue when coalesce(jsonb_array_length(best), 0) < 3;
    select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'title', t.title, 'n', t.replies)), '[]') into talk from (select t.id, t.title, t.replies from public.threads t where t.last_at > now() - interval '7 days' and t.author <> r.member
      and not exists (select 1 from public.blocks b where b.member = r.member and b.target = t.author) order by t.replies desc, t.last_at desc limit 2) t;
    update private.reach set week_at = now() where member = r.member;
    out := out || jsonb_build_object('kind', 'semaine', 'member', r.member, 'to', r.email, 'handle', r.handle, 'lang', r.lang, 'token', r.token, 'best', best, 'talk', talk,
      'likes', (select count(*) from public.notifications n where n.member = r.member and n.kind = 'like' and n.created_at > now() - interval '7 days'),
      'fans', (select count(*) from public.notifications n where n.member = r.member and n.kind = 'follow' and n.created_at > now() - interval '7 days'));
  end loop;
  return out;
end $$;
-- Un envoi raté se retente une demi-heure plus tard.
create function public.news_failed(s text, who uuid, what text, prev bigint) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from private.push_keys where secret = s) then raise exception 'interdit' using errcode = '42501'; end if;
  if what = 'semaine' then update private.reach set week_at = null where member = who; else update private.reach set last = prev, news_at = now() - interval '150 minutes' where member = who; end if;
end $$;
-- Se désinscrire d'un clic depuis un mail, sans se connecter : le jeton ne sert qu'à couper ces mails.
create function private.mail_stop(t uuid, what text) returns boolean language plpgsql security definer set search_path = '' as $$
declare m uuid;
begin
  select member into m from private.reach where token = t; if m is null then return false; end if;
  insert into public.push_prefs (member, mail, mail_weekly) values (m, what = 'semaine', what <> 'semaine')
    on conflict (member) do update set mail = case when what = 'semaine' then push_prefs.mail else false end, mail_weekly = case when what = 'semaine' then false else push_prefs.mail_weekly end;
  return true;
end $$;
create function public.mail_stop(t uuid, what text) returns boolean language sql security invoker set search_path = '' as $$ select private.mail_stop(t, what) $$;

revoke execute on function private.wants(text, public.push_prefs, boolean), private.night(public.push_prefs), private.posted(), private.nudge(), private.mail_stop(uuid, text), public.mail_stop(uuid, text), public.push_nudge(bigint, text), public.news_due(text), public.news_failed(text, uuid, text, bigint) from public, anon, authenticated;
grant execute on function private.mail_stop(uuid, text), public.mail_stop(uuid, text) to anon, authenticated;
do $$ begin if exists (select 1 from pg_roles where rolname = 'service_role') then grant execute on function public.push_nudge(bigint, text), public.news_due(text), public.news_failed(text, uuid, text, bigint), public.mail_stop(uuid, text), private.mail_stop(uuid, text) to service_role; grant usage on schema private to service_role; end if; end $$;
do $$ begin
  if not exists (select 1 from pg_extension where extname = 'pg_cron') then return; end if; -- absent de la base d'essai
  perform cron.schedule('rappels', '*/5 * * * *', 'select private.nudge()');
end $$;
