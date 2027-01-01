-- Le rappel du 10-10 par mail, pour qui n'a pas l'alerte sur son téléphone : à 10 h 10 chez soi, sept fois au plus, jamais si la photo est déjà faite. Éteint au départ, allumé le 2 janvier 2027.
alter table public.push_prefs add column mail_daily boolean not null default true;
grant insert (mail_daily), update (mail_daily) on public.push_prefs to authenticated;
create table private.ten_daily (member uuid not null references public.profiles on delete cascade, day date not null, primary key (member, day));
create table private.ten_switch (one boolean primary key default true check (one), live boolean not null default false); insert into private.ten_switch default values;
alter table private.ten_daily enable row level security; alter table private.ten_switch enable row level security; revoke all on private.ten_daily, private.ten_switch from public, anon, authenticated;
create function private.ten_who() returns table (member uuid, day date) language sql stable security definer set search_path = '' as $$
  select p.id, private.beat_day(now(), z.tz) from public.profiles p join auth.users u on u.id = p.id left join public.push_prefs f on f.member = p.id, lateral (select coalesce(f.tz, 'Europe/Zurich') tz) z
  where (select live from private.ten_switch) and u.email_confirmed_at is not null and not private.ours(p.id) and coalesce(f.mail, true) and coalesce(f.mail_daily, true)
    and (now() at time zone z.tz)::time >= '10:10' and (now() at time zone z.tz)::time < '10:15'
    and not exists (select 1 from public.push_subs b where b.member = p.id)
    and not exists (select 1 from private.beats b where b.member = p.id and b.day = private.beat_day(now(), z.tz))
    and not exists (select 1 from private.ten_daily t where t.member = p.id and t.day = private.beat_day(now(), z.tz))
    and (select count(*) from private.ten_daily t where t.member = p.id) < 7 $$;
create or replace function public.ten_mail_due(s text, essai uuid default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare out jsonb;
begin
  if not exists (select 1 from private.push_keys where secret = s) then raise exception 'interdit' using errcode = '42501'; end if;
  if essai is not null then
    insert into private.reach (member) select essai where exists (select 1 from private.team where member = essai) on conflict do nothing;
    return (select coalesce(jsonb_agg(jsonb_build_object('member', p.id, 'to', u.email, 'handle', p.handle, 'lang', p.lang, 'token', r.token)), '[]')
      from private.team t join public.profiles p on p.id = t.member join auth.users u on u.id = p.id join private.reach r on r.member = p.id where t.member = essai);
  end if;
  insert into private.reach (member) select w.member from private.ten_who() w on conflict do nothing;
  with took as (insert into private.ten_daily (member, day) select w.member, w.day from private.ten_who() w limit 20 on conflict do nothing returning member, day)
  select coalesce(jsonb_agg(jsonb_build_object('member', p.id, 'day', t.day, 'to', u.email, 'handle', p.handle, 'lang', p.lang, 'token', r.token)), '[]') into out
    from took t join public.profiles p on p.id = t.member join auth.users u on u.id = p.id join private.reach r on r.member = p.id;
  return out;
end $$;
-- Un envoi raté ne compte pas : on réessaie à la minute suivante.
create or replace function public.ten_mail_failed(s text, who uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from private.push_keys where secret = s) then raise exception 'interdit' using errcode = '42501'; end if;
  delete from private.ten_daily where (member, day) in (select t.member, t.day from private.ten_daily t where t.member = who order by t.day desc limit 1);
end $$;
create function private.ten_wake() returns boolean language plpgsql security definer set search_path = '' as $$
declare k private.push_keys;
begin
  if not exists (select 1 from private.ten_who()) then return false; end if;
  select * into k from private.push_keys; if k.url is null then return false; end if;
  execute 'select net.http_post(url := $1, body := $2, headers := $3, timeout_milliseconds := 50000)' using replace(k.url, '/push', '/dix'), '{}'::jsonb, jsonb_build_object('content-type', 'application/json', 'x-push', k.secret); return true;
end $$;
-- Le lien au bas de ce mail ne coupe que ce rappel.
create or replace function private.mail_stop(t uuid, what text) returns boolean language plpgsql security definer set search_path = '' as $$
declare m uuid;
begin
  select member into m from private.reach where token = t; if m is null then return false; end if;
  insert into public.push_prefs (member) values (m) on conflict do nothing;
  update public.push_prefs set mail = mail and what in ('semaine', 'dix'), mail_weekly = mail_weekly and what <> 'semaine', mail_daily = mail_daily and what <> 'dix' where member = m;
  return true;
end $$;
revoke execute on function private.ten_who(), private.ten_wake() from public, anon, authenticated;
do $$ begin if exists (select 1 from pg_extension where extname = 'pg_cron') then perform cron.schedule('rappel-dix', '10-14,40-44 * * * *', 'select private.ten_wake()'); end if; end $$;
notify pgrst, 'reload schema';
