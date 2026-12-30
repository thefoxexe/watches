-- Une story ne vit plus 24 heures : à chaque 10 h 10 (heure de son auteur), toutes disparaissent et la journée repart de zéro.
alter table public.moments add column until timestamptz;
create function private.beat_end(t timestamptz, z text) returns timestamptz language sql stable set search_path = '' as $$ select ((private.beat_day(t, z) + 1) + time '10:10') at time zone z $$;
revoke execute on function private.beat_end(timestamptz, text) from public, anon, authenticated;
do $$ declare d text := pg_get_functiondef('private.beat()'::regprocedure); e text; begin
  e := replace(d, 'd := private.beat_day(new.created_at, z);', 'd := private.beat_day(new.created_at, z); new.until := private.beat_end(new.created_at, z);');
  if e = d then raise exception 'beat a changé'; end if; execute e;
  d := pg_get_functiondef('private.stats()'::regprocedure); e := replace(d, 'm.created_at > now() - interval ''24 hours''', 'm.until > now()');
  if e = d then raise exception 'stats a changé'; end if; execute e;
end $$;
update public.moments m set until = private.beat_end(m.created_at, coalesce((select x.tz from public.push_prefs x where x.member = m.author), 'Europe/Zurich'));
alter table public.moments alter column until set not null;
create index on public.moments (until);
alter policy lire on public.moments using (author = (select auth.uid()) or private.flagged(id) or (until > now() and private.sees(author)) or ((select private.is_team()) and author::text like '00000000-0000-4000-8000-10000000%'));
notify pgrst, 'reload schema';
