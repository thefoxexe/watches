-- Messages privés entre membres. Une conversation par paire ; celle d'un inconnu attend d'être acceptée.
-- Rien n'apparaît dans Activité : la pastille des messages et l'alerte du téléphone suffisent.

create table public.dm_chats (
  id uuid primary key default gen_random_uuid(),
  a uuid not null references public.profiles on delete cascade, b uuid not null references public.profiles on delete cascade,
  starter uuid not null, ok boolean not null default false,
  a_seen timestamptz not null default 'epoch', b_seen timestamptz not null default 'epoch', last_at timestamptz, created_at timestamptz not null default now(),
  check (a < b), unique (a, b));
create index dm_chats_b on public.dm_chats (b);
create table public.dm_messages (
  id uuid primary key, chat uuid not null references public.dm_chats on delete cascade, author uuid not null references public.profiles on delete cascade,
  kind text not null check (kind in ('mot', 'photo')), body text not null check (char_length(body) <= 2000), heart boolean not null default false, gone boolean not null default false,
  created_at timestamptz not null default clock_timestamp());
create index dm_messages_chat on public.dm_messages (chat, created_at desc);
create index dm_messages_author on public.dm_messages (author, created_at);
create table private.here (member uuid primary key references public.profiles on delete cascade, at timestamptz not null default now());
alter table public.dm_chats enable row level security;
alter table public.dm_messages enable row level security;
revoke all on public.dm_chats, public.dm_messages from anon, authenticated;

create function private.in_dm(c text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.dm_chats x where x.id::text = c and auth.uid() in (x.a, x.b)) $$;
/** Lue par l'équipe seulement quand l'un des deux l'a signalée. */
create function private.dm_told(c text) returns boolean language sql stable security definer set search_path = '' as $$
  select private.is_team() and exists (select 1 from public.reports r where r.kind = 'dm' and r.target::text = c) $$;
revoke all on function private.in_dm(text), private.dm_told(text) from public;
grant execute on function private.in_dm(text), private.dm_told(text) to authenticated;
grant select on public.dm_messages to authenticated;
create policy lire on public.dm_messages for select to authenticated using (private.in_dm(chat::text));

-- Les photos des conversations : un dossier par membre, le nom commence par la conversation.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('messages', 'messages', false, 5242880, '{image/jpeg}') on conflict do nothing;
create policy "messages: deposer" on storage.objects for insert to authenticated with check (bucket_id = 'messages' and (storage.foldername(name))[1] = (select auth.uid())::text and private.in_dm(left(split_part(name, '/', 2), 36)));
create policy "messages: voir" on storage.objects for select to authenticated using (bucket_id = 'messages' and ((storage.foldername(name))[1] = (select auth.uid())::text or private.in_dm(left(split_part(name, '/', 2), 36)) or private.dm_told(left(split_part(name, '/', 2), 36))));
create policy "messages: effacer" on storage.objects for delete to authenticated using (bucket_id = 'messages' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- En direct : chacun écoute son propre canal ; « en train d'écrire » passe par le canal de la conversation.
create function private.dm_ring(c uuid, what text) returns void language plpgsql security definer set search_path = '' as $$
declare x public.dm_chats;
begin
  select * into x from public.dm_chats where id = c;
  execute 'select realtime.send($1, ''dm'', ''dm:'' || u, true) from unnest($2) u' using jsonb_build_object('chat', c, 'what', what), array[x.a, x.b];
exception when others then return; -- sans direct, l'écran redemande de lui-même
end $$;
do $$ begin
  if to_regprocedure('realtime.topic()') is null then return; end if;
  execute $p$create policy "dm: ecouter" on realtime.messages for select to authenticated using (realtime.topic() = 'dm:' || (select auth.uid())::text or (realtime.topic() like 'fil:%' and private.in_dm(substr(realtime.topic(), 5))))$p$;
  execute $p$create policy "dm: dire" on realtime.messages for insert to authenticated with check (realtime.topic() like 'fil:%' and private.in_dm(substr(realtime.topic(), 5)))$p$;
end $$;

-- Les alertes ------------------------------------------------------------------
alter table public.notifications add column dm uuid references public.dm_chats on delete cascade;
create index notifications_dm on public.notifications (member, dm) where dm is not null;
drop policy lire on public.notifications; drop policy modifier on public.notifications;
create policy lire on public.notifications for select to authenticated using (member = (select auth.uid()) and dm is null);
create policy modifier on public.notifications for update to authenticated using (member = (select auth.uid()) and dm is null);
alter table public.push_prefs add column messages boolean not null default true, add column mail_messages boolean not null default true;
grant insert (messages, mail_messages), update (messages, mail_messages) on public.push_prefs to authenticated;
create or replace function private.wants(kind text, p public.push_prefs, by_mail boolean) returns boolean language sql immutable set search_path = '' as $$
  select case when kind = 'clike' then false when kind = 'slike' then not by_mail and coalesce(p.likes, true) when by_mail then coalesce(p.mail, true) and coalesce(case when kind in ('like', 'repost') then p.mail_likes when kind in ('comment', 'reply') then p.mail_comments when kind in ('follow', 'ask', 'accepted') then p.mail_follows when kind = 'post' then p.mail_friends when kind like 'm\_%' then p.mail_market when kind in ('dm', 'dmask') then p.mail_messages end, true)
    else coalesce(case when kind in ('like', 'repost') then p.likes when kind = 'comment' then p.comments when kind = 'reply' then p.replies when kind in ('follow', 'ask', 'accepted') then p.follows when kind = 'post' then p.friends when kind like 'm\_%' then p.market when kind in ('dm', 'dmask') then p.messages end, true) end $$;
create or replace function public.push_job(n bigint, s text) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from private.push_keys where secret = s) then raise exception 'interdit' using errcode = '42501'; end if;
  return (select jsonb_build_object('kind', x.kind, 'post', x.post, 'thread', x.thread, 'brand', x.brand, 'note', x.note, 'chat', x.chat, 'order', x."order", 'listing', x.listing, 'actor', a.handle, 'lang', m.lang,
    'dm', x.dm, 'said', case when x.kind = 'dm' then (select case d.kind when 'mot' then left(regexp_replace(d.body, '\s+', ' ', 'g'), 140) else '' end from public.dm_messages d where d.id = x.note and not d.gone) end,
    'others', case when x.kind in ('like', 'repost', 'comment') then (select count(distinct o.actor) from public.notifications o where o.member = x.member and o.kind = x.kind and o.post = x.post and o.actor <> x.actor and not o.seen) else 0 end,
    'unread', (select count(*) from public.notifications u where u.member = x.member and not u.seen),
    'jwk', (select jwk from private.push_keys), 'pub', (select pub from private.push_keys),
    'subs', (select coalesce(jsonb_agg(jsonb_build_object('id', d.id, 'endpoint', d.endpoint, 'p256dh', d.p256dh, 'auth', d.auth)), '[]') from public.push_subs d where d.member = x.member))
    from (select kind, post, thread, brand, actor, member, chat, "order", listing, note, dm from public.notifications where id = n union all select kind, null, null, null, member, member, null, null, null, null, null from private.push_tests where id = -n) x join public.profiles a on a.id = x.actor join public.profiles m on m.id = x.member);
end $$;

-- Écrire, lire, répondre -------------------------------------------------------
create function private.dm_shut(x uuid, y uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.blocks k where (k.member = x and k.target = y) or (k.member = y and k.target = x)) $$;
create function public.dm_open(who uuid) returns uuid language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); r uuid; lo uuid := least(me, who); hi uuid := greatest(me, who);
begin
  if me is null or who is null or me = who or private.ours(who) or private.dm_shut(me, who) or not exists (select 1 from public.profiles where id = who) then raise exception 'dm_ferme'; end if;
  insert into public.dm_chats (a, b, starter) values (lo, hi, me) on conflict (a, b) do nothing;
  select id into r from public.dm_chats where a = lo and b = hi; return r;
end $$;
create function public.dm_say(c uuid, m uuid, what text, pic boolean default false) returns void language plpgsql security definer set search_path = '' as $$
declare x public.dm_chats; me uuid := auth.uid(); him uuid; t text := btrim(what); empty boolean;
begin
  select * into x from public.dm_chats where id = c and me in (a, b) for update; if not found then raise exception 'dm_ferme'; end if;
  him := case when me = x.a then x.b else x.a end;
  if private.dm_shut(me, him) or private.ours(him) then raise exception 'dm_ferme'; end if;
  if t = '' or t is null then return; end if; if char_length(t) > 2000 then raise exception 'dm_long'; end if;
  if pic and (t not like me::text || '/' || c::text || '_%' or t !~ '^[0-9a-f/_-]+\.jpg$') then raise exception 'dm_ferme'; end if;
  empty := not exists (select 1 from public.dm_messages where chat = c);
  if empty then update public.dm_chats set starter = me where id = c; x.starter := me; end if; -- ouverte par l'un, mais c'est l'autre qui écrit en premier
  if not x.ok then
    if x.starter <> me or exists (select 1 from public.follows where member = him and target = me) then update public.dm_chats set ok = true where id = c; x.ok := true; -- répondre, c'est accepter
    else
      if pic then raise exception 'dm_photo'; end if;
      if (select count(*) from public.dm_messages where chat = c) >= 3 then raise exception 'dm_attente'; end if;
      if empty and not private.is_team() and (select count(*) from public.dm_chats where starter = me and not ok and last_at > now() - interval '1 day') >= 10 then raise exception 'trop_rapide'; end if;
    end if;
  end if;
  if (select count(*) from public.dm_messages where author = me and created_at > now() - interval '1 hour') >= 300 then raise exception 'trop_rapide'; end if;
  insert into public.dm_messages (id, chat, author, kind, body) values (m, c, me, case when pic then 'photo' else 'mot' end, t) on conflict (id) do nothing; if not found then return; end if;
  update public.dm_chats set last_at = clock_timestamp(), a_seen = case when me = a then clock_timestamp() else a_seen end, b_seen = case when me = b then clock_timestamp() else b_seen end where id = c;
  perform private.dm_ring(c, 'mot');
  -- Pas d'alerte à qui a la conversation sous les yeux. Une demande n'alerte qu'une fois, sans montrer le texte.
  if (case when me = x.a then x.b_seen else x.a_seen end) > now() - interval '25 seconds' then return; end if;
  if not x.ok then if empty then insert into public.notifications (member, actor, kind, dm, note) values (him, me, 'dmask', c, m); end if; return; end if;
  delete from public.notifications where member = him and dm = c; -- une seule ligne par conversation : la dernière
  insert into public.notifications (member, actor, kind, dm, note) values (him, me, 'dm', c, m);
end $$;
create function public.dm_seen(c uuid) returns void language plpgsql security definer set search_path = '' as $$
declare x public.dm_chats; me uuid := auth.uid(); was timestamptz;
begin
  select * into x from public.dm_chats where id = c and me in (a, b); if not found then return; end if;
  was := case when me = x.a then x.a_seen else x.b_seen end;
  update public.dm_chats set a_seen = case when me = a then clock_timestamp() else a_seen end, b_seen = case when me = b then clock_timestamp() else b_seen end where id = c;
  delete from public.notifications where member = me and dm = c;
  if exists (select 1 from public.dm_messages where chat = c and author <> me and created_at > was) then perform private.dm_ring(c, 'vu'); end if;
end $$;
create function public.dm_accept(c uuid, yes boolean) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if not exists (select 1 from public.dm_chats where id = c and me in (a, b) and starter <> me and not ok) then return; end if;
  if yes then update public.dm_chats set ok = true where id = c; perform private.dm_ring(c, 'oui'); else delete from public.dm_chats where id = c; end if;
end $$;
create function public.dm_heart(m uuid, yes boolean) returns void language plpgsql security definer set search_path = '' as $$
declare c uuid;
begin
  update public.dm_messages d set heart = yes from public.dm_chats x where d.id = m and x.id = d.chat and x.ok and auth.uid() in (x.a, x.b) and d.author <> auth.uid() and not d.gone returning d.chat into c;
  if c is not null then perform private.dm_ring(c, 'coeur'); end if;
end $$;
create function public.dm_remove(m uuid) returns void language plpgsql security definer set search_path = '' as $$
declare c uuid;
begin
  update public.dm_messages set gone = true, body = '', heart = false where id = m and author = auth.uid() returning chat into c;
  if c is not null then delete from public.notifications where dm = c and note = m; perform private.dm_ring(c, 'retire'); end if;
end $$;

create function private.dm_row(x public.dm_chats, me uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', x.id, 'ok', x.ok, 'asked', not x.ok and x.starter <> me and l.id is not null, 'who', jsonb_build_object('id', p.id, 'handle', p.handle, 'name', p.name, 'avatar', p.avatar), 'since', p.created_at, 'last_at', x.last_at,
    'here', x.ok and exists (select 1 from private.here h where h.member = p.id and h.at > now() - interval '150 seconds'),
    'seen', case when x.ok then case when me = x.a then x.b_seen else x.a_seen end end, 'shut', private.dm_shut(me, p.id),
    'last', case when l.id is not null then jsonb_build_object('author', l.author, 'kind', l.kind, 'body', left(l.body, 120), 'gone', l.gone) end,
    'fresh', (select count(*) from public.dm_messages d where d.chat = x.id and d.author <> me and not d.gone and d.created_at > case when me = x.a then x.a_seen else x.b_seen end))
  from public.profiles p left join lateral (select * from public.dm_messages d where d.chat = x.id order by d.created_at desc limit 1) l on true where p.id = case when me = x.a then x.b else x.a end $$;
create function public.dm_list() returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(private.dm_row(x, auth.uid()) order by x.last_at desc), '[]') from (select * from public.dm_chats where auth.uid() in (a, b) and last_at is not null and not private.dm_shut(a, b) order by last_at desc limit 200) x $$;
create function public.dm_one(c uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select private.dm_row(x, auth.uid()) from public.dm_chats x where x.id = c and auth.uid() in (x.a, x.b) $$;
/** La pastille : conversations non lues. Dit aussi que le membre est là. */
create function public.dm_tick() returns int language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then return 0; end if;
  insert into private.here (member) select me where exists (select 1 from public.profiles where id = me) on conflict (member) do update set at = now();
  return (select count(*) from public.dm_chats x where me in (x.a, x.b) and not private.dm_shut(x.a, x.b) and exists (select 1 from public.dm_messages d where d.chat = x.id and d.author <> me and not d.gone and d.created_at > case when me = x.a then x.a_seen else x.b_seen end));
end $$;

-- Signaler ---------------------------------------------------------------------
alter table public.reports drop constraint reports_kind_check, add constraint reports_kind_check check (kind in ('posts', 'comments', 'threads', 'replies', 'profiles', 'watches', 'moments', 'listings', 'wants', 'dm'));
create function private.dm_report() returns trigger language plpgsql security definer set search_path = '' as $$
begin if new.kind = 'dm' and not private.in_dm(new.target::text) then raise exception 'dm_ferme'; end if; return new; end $$;
create trigger dm before insert on public.reports for each row execute function private.dm_report();
create function public.dm_told(r uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_team() then raise exception 'interdit' using errcode = '42501'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('id', d.id, 'by', p.handle, 'kind', d.kind, 'body', d.body, 'gone', d.gone, 'created_at', d.created_at) order by d.created_at), '[]')
    from (select m.* from public.dm_messages m join public.reports t on t.target::text = m.chat::text where t.id = r and t.kind = 'dm' and m.created_at <= t.created_at order by m.created_at desc limit 40) d join public.profiles p on p.id = d.author);
end $$;

revoke all on function private.dm_ring(uuid, text), private.dm_shut(uuid, uuid), private.dm_row(public.dm_chats, uuid), private.dm_report() from public, anon, authenticated;
revoke all on function public.dm_open(uuid), public.dm_say(uuid, uuid, text, boolean), public.dm_seen(uuid), public.dm_accept(uuid, boolean), public.dm_heart(uuid, boolean), public.dm_remove(uuid), public.dm_list(), public.dm_one(uuid), public.dm_tick(), public.dm_told(uuid) from public, anon;
grant execute on function public.dm_open(uuid), public.dm_say(uuid, uuid, text, boolean), public.dm_seen(uuid), public.dm_accept(uuid, boolean), public.dm_heart(uuid, boolean), public.dm_remove(uuid), public.dm_list(), public.dm_one(uuid), public.dm_tick(), public.dm_told(uuid) to authenticated;
