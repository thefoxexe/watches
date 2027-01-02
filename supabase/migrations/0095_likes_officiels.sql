-- Le compte officiel aime chaque nouvelle photo, 6 à 45 minutes après, entre 6 h et 23 h (heure suisse). Ce qui tombe la nuit attend 6 h.
create table private.auto_likes (post uuid primary key references public.posts on delete cascade, at timestamptz not null);
create index on private.auto_likes (at);
alter table private.auto_likes enable row level security; revoke all on private.auto_likes from public, anon, authenticated;
create function private.auto_like_at(t timestamptz) returns timestamptz language plpgsql volatile set search_path = '' as $$
declare l timestamp := (t + make_interval(secs => 360 + random() * 2340)) at time zone 'Europe/Zurich';
begin
  if l::time >= '23:00' then l := l::date + 1 + time '06:00' + make_interval(secs => random() * 300);
  elsif l::time < '06:00' then l := l::date + time '06:00' + make_interval(secs => random() * 300); end if; -- étalés sur cinq minutes
  return l at time zone 'Europe/Zurich';
end $$;
create function private.auto_like_plan() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.author <> '00000000-0000-4000-8000-1000000000ff' then insert into private.auto_likes (post, at) values (new.id, private.auto_like_at(greatest(now(), new.created_at))) on conflict do nothing; end if;
  return null;
exception when others then return null; -- ne bloque jamais une publication
end $$;
create trigger z1 after insert on public.posts for each row execute function private.auto_like_plan();
create function private.auto_like() returns int language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if (now() at time zone 'Europe/Zurich')::time not between '06:00' and '23:00' then return 0; end if;
  with due as (delete from private.auto_likes where at <= now() returning post)
  insert into public.likes (member, post) select p.id, o.id from due join public.posts o on o.id = due.post join public.profiles w on w.id = o.author and not w.hidden, public.profiles p where p.id = '00000000-0000-4000-8000-1000000000ff' on conflict do nothing;
  get diagnostics n = row_count; return n;
end $$;
revoke execute on function private.auto_like_at(timestamptz), private.auto_like_plan(), private.auto_like() from public, anon, authenticated;
do $$ begin if exists (select 1 from pg_extension where extname = 'pg_cron') then perform cron.schedule('likes-officiels', '* * * * *', 'select private.auto_like()'); end if; end $$;
