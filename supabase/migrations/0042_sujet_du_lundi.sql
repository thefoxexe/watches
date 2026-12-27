-- Chaque lundi, un sujet « What did you wear this week? » ouvert depuis le compte du fondateur. Le site garde celui de la semaine en haut des discussions.
alter table public.threads add column week date unique; -- le lundi ; les membres ne peuvent pas l'écrire
create function private.weekly() returns void language sql security definer set search_path = '' as $$
  insert into public.threads (brand, author, title, body, week)
  select 'horlogerie', p.id, 'What did you wear this week?', (array[
    'One watch all week, or a different one every day? Tell us what was on your wrist.',
    'Which one got the most wrist time, and why that one?',
    'Work, weekend, sport: did you switch, or keep the same watch on?',
    'New strap, new watch, or the usual one? Give the reference if you know it.',
    'Which one stayed in the box this week, and which one did not?',
    'If you could only keep the one you wore this week, would you be fine with that?',
    'Did anyone notice your watch this week? Which one was it?',
    'Cheap, expensive, vintage, whatever. What did you wear and how did it do?'
  ])[1 + (d.monday - date '2026-01-26') / 7 % 8], d.monday
  from public.profiles p, (select date_trunc('week', now() at time zone 'utc')::date monday) d where p.id = '62359f1f-699b-4730-99a9-30f2cdd91988'
  on conflict (week) do nothing $$;
revoke execute on function private.weekly() from public, anon, authenticated;
do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then perform cron.schedule('sujet-du-lundi', '0 7 * * 1', 'select private.weekly()'); end if;
end $$;
