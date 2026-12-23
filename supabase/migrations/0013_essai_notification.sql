-- « Envoyer un essai » : le membre reçoit une vraie notification, par le même chemin que les autres.
create table private.push_tests (id bigint generated always as identity primary key, member uuid not null unique references public.profiles (id) on delete cascade, at timestamptz not null default now());
alter table private.push_tests enable row level security; revoke all on private.push_tests from public, anon, authenticated;
create function private.push_test() returns boolean language plpgsql security definer set search_path = '' as $$
declare k private.push_keys; t bigint;
begin
  if auth.uid() is null then raise exception 'non connecté'; end if;
  select * into k from private.push_keys;
  if k.url is null or k.pub is null or not exists (select 1 from public.push_subs where member = auth.uid()) then return false; end if;
  insert into private.push_tests as x (member) values (auth.uid()) on conflict (member) do update set at = now() where x.at < now() - interval '5 seconds' returning id into t;
  if t is null then return true; end if;
  execute 'select net.http_post(url := $1, body := $2, headers := $3)' using k.url, jsonb_build_object('id', -t), jsonb_build_object('content-type', 'application/json', 'x-push', k.secret);
  return true;
end $$;
create function public.push_test() returns boolean language sql security invoker set search_path = '' as $$ select private.push_test() $$;
revoke execute on function private.push_test(), public.push_test() from public, anon;
grant execute on function private.push_test(), public.push_test() to authenticated;
-- Un numéro négatif désigne un essai.
create or replace function public.push_job(n bigint, s text) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from private.push_keys where secret = s) then raise exception 'interdit' using errcode = '42501'; end if;
  return (select jsonb_build_object('kind', x.kind, 'post', x.post, 'thread', x.thread, 'brand', x.brand, 'actor', a.handle, 'lang', m.lang,
    'unread', (select count(*) from public.notifications u where u.member = x.member and not u.seen),
    'jwk', (select jwk from private.push_keys), 'pub', (select pub from private.push_keys),
    'subs', (select coalesce(jsonb_agg(jsonb_build_object('id', d.id, 'endpoint', d.endpoint, 'p256dh', d.p256dh, 'auth', d.auth)), '[]') from public.push_subs d where d.member = x.member))
    from (select kind, post, thread, brand, actor, member from public.notifications where id = n union all select 'essai', null, null, null, member, member from private.push_tests where id = -n) x join public.profiles a on a.id = x.actor join public.profiles m on m.id = x.member);
end $$;
