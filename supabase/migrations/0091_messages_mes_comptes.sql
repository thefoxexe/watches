-- Les comptes tenus par l'équipe reçoivent aussi des messages privés ; l'équipe les lit et y répond en leur nom. Ils n'écrivent jamais les premiers.
create function private.dm_ours(c text) returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(private.is_team(), false) and exists (select 1 from public.dm_chats x where x.id::text = c and (private.ours(x.a) or private.ours(x.b))) $$;
create or replace function private.in_dm(c text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.dm_chats x where x.id::text = c and auth.uid() in (x.a, x.b)) or private.dm_ours(c) $$;
create or replace function private.dm_ring(c uuid, what text) returns void language plpgsql security definer set search_path = '' as $$
declare x public.dm_chats;
begin
  select * into x from public.dm_chats where id = c;
  execute 'select realtime.send($1, ''dm'', ''dm:'' || u, true) from unnest($2) u' using jsonb_build_object('chat', c, 'what', what),
    array[x.a, x.b] || case when private.ours(x.a) or private.ours(x.b) then array(select t.member from private.team t where t.member not in (x.a, x.b)) else '{}'::uuid[] end;
exception when others then return;
end $$;
create or replace function public.dm_open(who uuid) returns uuid language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); r uuid; lo uuid := least(me, who); hi uuid := greatest(me, who);
begin
  if me is null or who is null or me = who or private.dm_shut(me, who) or not exists (select 1 from public.profiles where id = who) then raise exception 'dm_ferme'; end if;
  insert into public.dm_chats (a, b, starter) values (lo, hi, me) on conflict (a, b) do nothing;
  select id into r from public.dm_chats where a = lo and b = hi; return r;
end $$;
do $$ declare d text := pg_get_functiondef('public.dm_say(uuid,uuid,text,boolean)'::regprocedure);
begin
  d := replace(d, 'if private.dm_shut(me, him) or private.ours(him) then', 'if private.dm_shut(me, him) then');
  d := replace(d, 'if x.starter <> me or exists', 'if x.starter <> me or private.ours(him) or exists');
  d := replace(d, 'delete from public.notifications where member = him and dm = c;', 'if private.ours(him) then -- l''alerte va à l''équipe
    delete from public.notifications where dm = c and member <> me; insert into public.notifications (member, actor, kind, dm, note) select t.member, me, ''dm'', c, m from private.team t where t.member <> me; return;
  end if;
  delete from public.notifications where member = him and dm = c;');
  if d not like '%private.ours(him) or exists%' or d not like '%alerte va%' or d like '%or private.ours(him) then%' then raise exception 'dm_say a changé'; end if;
  execute d;
  d := pg_get_functiondef('public.dm_seen(uuid)'::regprocedure);
  d := replace(d, 'where member = me and dm = c;', 'where dm = c and (member = me or (private.ours(me) and actor <> me and member not in (x.a, x.b)));');
  if d not like '%private.ours(me)%' then raise exception 'dm_seen a changé'; end if; execute d;
end $$;
create function private.dm_fresh(u uuid) returns int language sql stable security definer set search_path = '' as $$
  select count(*)::int from public.dm_chats x where u in (x.a, x.b) and not private.dm_shut(x.a, x.b) and exists (select 1 from public.dm_messages d where d.chat = x.id and d.author <> u and not d.gone and d.created_at > case when u = x.a then x.a_seen else x.b_seen end) $$;
create or replace function public.dm_tick() returns int language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then return 0; end if;
  insert into private.here (member) select me where exists (select 1 from public.profiles where id = me) on conflict (member) do update set at = now();
  return private.dm_fresh(me) + case when private.is_team() then (select coalesce(sum(private.dm_fresh(p.id)), 0) from public.profiles p where private.ours(p.id) and p.id <> me) else 0 end;
end $$;
/* Les comptes tenus par l'équipe, avec ce qui les attend. */
create function public.dm_desk() returns jsonb language sql stable security definer set search_path = '' as $$
  select case when private.is_team() then (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'handle', p.handle, 'name', p.name, 'avatar', p.avatar, 'fresh', private.dm_fresh(p.id)) order by private.dm_fresh(p.id) desc, p.handle), '[]')
    from public.profiles p where private.ours(p.id) and exists (select 1 from public.dm_chats x where p.id in (x.a, x.b) and x.last_at is not null)) else '[]'::jsonb end $$;
/* Le compte de l'équipe à qui cette conversation appartient. */
create function public.dm_whose(c uuid) returns uuid language sql stable security definer set search_path = '' as $$
  select case when private.ours(x.a) then x.a else x.b end from public.dm_chats x where x.id = c and private.dm_ours(c::text) $$;
/* Agir au nom d'un de ces comptes : les mêmes fonctions, avec les mêmes limites. */
create function public.dm_as(who uuid, f text, a jsonb default '{}') returns jsonb language plpgsql security definer set search_path = '' as $$
declare was text := current_setting('request.jwt.claims', true); r jsonb;
begin
  perform private.boss(); if not private.ours(who) then raise exception 'interdit' using errcode = '42501'; end if;
  if f = 'dm_say' and not exists (select 1 from public.dm_messages where chat = (a->>'c')::uuid and author <> who) then raise exception 'dm_ferme'; end if;
  perform set_config('request.jwt.claims', jsonb_build_object('sub', who, 'role', 'authenticated')::text, true);
  case f when 'dm_list' then r := public.dm_list();
    when 'dm_one' then r := public.dm_one((a->>'c')::uuid);
    when 'dm_seen' then perform public.dm_seen((a->>'c')::uuid);
    when 'dm_say' then perform public.dm_say((a->>'c')::uuid, (a->>'m')::uuid, a->>'what', false);
    when 'dm_heart' then perform public.dm_heart((a->>'m')::uuid, (a->>'yes')::boolean);
    when 'dm_remove' then perform public.dm_remove((a->>'m')::uuid);
    else raise exception 'interdit' using errcode = '42501'; end case;
  perform set_config('request.jwt.claims', coalesce(was, ''), true); return r;
end $$;
revoke all on function private.dm_ours(text), private.dm_fresh(uuid) from public, anon, authenticated; grant execute on function private.dm_ours(text) to authenticated;
revoke all on function public.dm_desk(), public.dm_whose(uuid), public.dm_as(uuid, text, jsonb) from public, anon;
grant execute on function public.dm_desk(), public.dm_whose(uuid), public.dm_as(uuid, text, jsonb) to authenticated;
