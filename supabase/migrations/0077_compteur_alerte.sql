-- Le compteur dans l'alerte (Android et ordinateur ; l'iPhone ne le permet pas aux sites) : l'appareil fait avancer les secondes,
-- mais le système l'arrête au bout de 90 s. La base le relance donc à chaque minute, jusqu'à 10 h 15, sauf si l'alerte a été fermée, ouverte, ou la photo déjà faite.
alter table private.nudges add column off boolean not null default false, drop constraint nudges_kind_check, add constraint nudges_kind_check check (kind in ('matin', 'jour', 'jour-essai'));
create or replace function private.push_ten() returns boolean language plpgsql security definer set search_path = '' as $$
declare k private.push_keys; t bigint;
begin
  if auth.uid() is null then raise exception 'non connecté'; end if;
  select * into k from private.push_keys;
  if k.url is null or k.pub is null or not exists (select 1 from public.push_subs where member = auth.uid()) then return false; end if;
  if exists (select 1 from private.nudges where member = auth.uid() and kind = 'jour-essai' and at > now() - interval '5 seconds') then return true; end if;
  update private.nudges set off = true where member = auth.uid() and kind = 'jour-essai';
  insert into private.nudges (member, kind, n) values (auth.uid(), 'jour-essai', 1) returning id into t;
  execute 'select net.http_post(url := $1, body := $2, headers := $3)' using k.url, jsonb_build_object('nudge', t), jsonb_build_object('content-type', 'application/json', 'x-push', k.secret);
  return true;
end $$;
-- `until` : la fin des cinq minutes, en millisecondes.
create or replace function public.push_nudge(job bigint, s text) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from private.push_keys where secret = s) then raise exception 'interdit' using errcode = '42501'; end if;
  return (select jsonb_build_object('kind', split_part(x.kind, '-', 1), 'post', null, 'thread', null, 'brand', null, 'actor', '', 'others', x.n, 'lang', m.lang, 'off', x.off,
    'until', case x.kind when 'jour' then extract(epoch from date_trunc('minute', x.at) + interval '5 minutes') * 1000 when 'jour-essai' then floor(extract(epoch from x.at + interval '5 minutes')) * 1000 end,
    'unread', (select count(*) from public.notifications u where u.member = x.member and not u.seen),
    'jwk', (select jwk from private.push_keys), 'pub', (select pub from private.push_keys),
    'subs', (select coalesce(jsonb_agg(jsonb_build_object('id', d.id, 'endpoint', d.endpoint, 'p256dh', d.p256dh, 'auth', d.auth)), '[]') from public.push_subs d where d.member = x.member))
    from private.nudges x join public.profiles m on m.id = x.member where x.id = job);
end $$;
create function private.tick() returns int language plpgsql security definer set search_path = '' as $$
declare k private.push_keys; r record; c int := 0;
begin
  select * into k from private.push_keys; if k.url is null then return 0; end if;
  for r in select x.id from private.nudges x where x.kind in ('jour', 'jour-essai') and not x.off and x.at between now() - interval '290 seconds' and now() - interval '20 seconds'
      and exists (select 1 from public.push_subs d where d.member = x.member and d.endpoint not like 'https://web.push.apple.com/%')
      and (x.kind = 'jour-essai' or not exists (select 1 from private.beats b where b.member = x.member and b.at >= x.at)) loop
    execute 'select net.http_post(url := $1, body := $2, headers := $3)' using k.url, jsonb_build_object('nudge', r.id, 'tick', true), jsonb_build_object('content-type', 'application/json', 'x-push', k.secret); c := c + 1;
  end loop; return c;
end $$;
-- L'alerte fermée ou touchée ne revient plus. L'adresse de l'appareil, impossible à deviner, fait office de preuve.
create function public.push_hush(e text) returns void language sql security definer set search_path = '' as $$
  update private.nudges set off = true where kind like 'jour%' and at > now() - interval '6 minutes' and member = (select d.member from public.push_subs d where d.endpoint = e) $$;
revoke execute on function private.tick(), public.push_hush(text) from public, anon, authenticated;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then grant execute on function public.push_hush(text) to service_role; end if;
  if exists (select 1 from pg_extension where extname = 'pg_cron') then perform cron.schedule('compteur', '* * * * *', 'select private.tick()'); end if;
end $$;
notify pgrst, 'reload schema';
