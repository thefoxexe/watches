-- Le 10-10 : chaque jour à 10 h 10 (heure du membre), cinq minutes pour montrer sa montre en story. Après, ça compte encore, avec le retard affiché.
-- Une « journée » va de 10 h 10 à 10 h 10 le lendemain. Une flamme par journée de suite.
alter table public.moments add column late int; -- minutes depuis 10 h 10 ; 0 : à l'heure (jusqu'à 10 h 15) ; vide : une story de plus dans la même journée
alter table public.profiles add column flames int not null default 0, add column flame_day date, add column flame_best int not null default 0, add column joker_day date; -- le dernier jour manqué que le joker a couvert : un par semaine
create function private.lit(p public.profiles, d date) returns int language sql immutable set search_path = '' as $$ select case when p.flame_day = d - 1 or (p.flame_day = d - 2 and (p.joker_day is null or p.joker_day <= d - 8)) then p.flames else 0 end $$;
create table private.beats (member uuid not null references public.profiles on delete cascade, day date not null, late int not null, at timestamptz not null, primary key (member, day));
alter table private.beats enable row level security; revoke all on private.beats from public, anon, authenticated;
create function private.beat_day(t timestamptz, tz text) returns date language sql stable set search_path = '' as $$ select ((t at time zone tz) - interval '10 hours 10 minutes')::date $$;
create function private.beat() returns trigger language plpgsql security definer set search_path = '' as $$
declare z text; l timestamp; d date; m int; n int; p public.profiles; f int;
begin
  new.late := null; new.created_at := coalesce(new.created_at, now());
  select coalesce((select x.tz from public.push_prefs x where x.member = new.author), 'Europe/Zurich') into z;
  begin l := new.created_at at time zone z; exception when others then z := 'Europe/Zurich'; l := new.created_at at time zone z; end;
  d := private.beat_day(new.created_at, z); if d < '2027-01-01' then return new; end if; -- le premier 10-10
  m := floor(extract(epoch from l - (d + time '10:10')) / 60)::int; if m < 6 then m := 0; end if; -- 10 h 15 compris : le temps d'envoyer la photo
  insert into private.beats (member, day, late, at) values (new.author, d, m, new.created_at) on conflict do nothing; get diagnostics n = row_count;
  if n = 1 then
    new.late := m;
    select * into p from public.profiles where id = new.author for update; f := private.lit(p, d) + 1;
    if p.flame_day is null or p.flame_day < d then
      update public.profiles set flames = f, flame_day = d, flame_best = greatest(p.flame_best, f), joker_day = case when f > 1 and p.flame_day = d - 2 then d - 1 else p.joker_day end where id = new.author;
    end if;
  end if;
  return new;
end $$;
create trigger r2 before insert on public.moments for each row execute function private.beat();
revoke execute on function private.beat_day(timestamptz, text), private.lit(public.profiles, date), private.beat() from public, anon, authenticated;
-- Le rappel de 10 h 10 devient le cœur du site : actif par défaut, réglable dans Notifications.
alter table public.push_prefs alter column daily set default true; update public.push_prefs set daily = true;
-- Il part à 10 h 10, jamais plus tard : passé 10 h 15, « cinq minutes » serait faux. Il porte le nombre de flammes en jeu.
create or replace function private.nudge() returns int language plpgsql security definer set search_path = '' as $$
declare k private.push_keys; r record; c int := 0;
begin
  delete from private.nudges where at < now() - interval '3 days';
  select * into k from private.push_keys;
  for r in
    with d as (select m.member, p.*::public.push_prefs p, coalesce(p.tz, 'Europe/Zurich') z, now() at time zone coalesce(p.tz, 'Europe/Zurich') t from (select distinct member from public.push_subs) m left join public.push_prefs p on p.member = m.member),
      due as (
        select d.member, 'matin' kind, (select count(*)::int from public.notifications n where n.member = d.member and not n.seen and n.created_at > now() - interval '11 hours' and private.wants(n.kind, d.p, false)
          and extract(hour from n.created_at at time zone coalesce((d.p).tz, 'Europe/Zurich')) not between 8 and 21) n from d where coalesce((d.p).quiet, true) and extract(hour from d.t) = 8
        union all
        select d.member, 'jour', greatest(1, (select private.lit(f, private.beat_day(now(), d.z)) from public.profiles f where f.id = d.member)) from d
          where coalesce((d.p).daily, true) and d.t::time >= '10:10' and d.t::time < '10:14' and d.t::date >= '2027-01-01' and not exists (select 1 from private.beats x where x.member = d.member and x.day = private.beat_day(now(), d.z))
      )
    insert into private.nudges (member, kind, n) select due.member, due.kind, due.n from due where due.n > 0 and not exists (select 1 from private.nudges x where x.member = due.member and x.kind = due.kind and x.at > now() - interval '20 hours') returning id
  loop
    c := c + 1;
    if k.url is not null then execute 'select net.http_post(url := $1, body := $2, headers := $3)' using k.url, jsonb_build_object('nudge', r.id), jsonb_build_object('content-type', 'application/json', 'x-push', k.secret); end if;
  end loop;
  return c;
end $$;
-- Un cœur sur une story : son auteur est prévenu, lui seul voit de qui.
create table public.moment_likes (moment uuid not null references public.moments on delete cascade, member uuid not null default auth.uid() references public.profiles on delete cascade, created_at timestamptz not null default now(), primary key (moment, member));
create index on public.moment_likes (member);
alter table public.moment_likes enable row level security; revoke all on public.moment_likes from anon, authenticated; grant select, insert (moment), delete on public.moment_likes to authenticated;
create policy lire on public.moment_likes for select to authenticated using (member = (select auth.uid()) or exists (select 1 from public.moments m where m.id = moment and (m.author = (select auth.uid()) or ((select private.is_team()) and private.ours(m.author)))));
create policy ecrire on public.moment_likes for insert to authenticated with check (member = (select auth.uid()) and exists (select 1 from public.moments m where m.id = moment and m.author <> (select auth.uid())));
create policy effacer on public.moment_likes for delete to authenticated using (member = (select auth.uid()));
create function private.loved() returns trigger language plpgsql security definer set search_path = '' as $$
declare who uuid;
begin
  select author into who from public.moments where id = new.moment;
  if who <> new.member and not exists (select 1 from public.blocks where member = who and target = new.member) and not exists (select 1 from public.notifications where member = who and actor = new.member and kind = 'slike' and created_at > now() - interval '1 hour') then
    insert into public.notifications (member, actor, kind) values (who, new.member, 'slike'); end if;
  return null;
end $$;
revoke execute on function private.loved() from public, anon, authenticated;
create trigger n1 after insert on public.moment_likes for each row execute function private.loved();
do $$ declare d text := pg_get_functiondef('private.wants(text, public.push_prefs, boolean)'::regprocedure); e text; begin
  e := replace(d, 'when kind = ''clike'' then false', 'when kind = ''clike'' then false when kind = ''slike'' then not by_mail and coalesce(p.likes, true)');
  if e = d then raise exception 'wants a changé'; end if; execute e;
end $$;
notify pgrst, 'reload schema';
