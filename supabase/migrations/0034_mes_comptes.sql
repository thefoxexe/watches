-- L'équipe publie au nom des comptes animés par 10-10, tout de suite ou à une date choisie. Jamais au nom d'un membre.
create function private.ours(who uuid) returns boolean language sql immutable set search_path = '' as $$ select who::text like '00000000-0000-4000-8000-10000000%' $$;
revoke execute on function private.ours(uuid) from public; grant execute on function private.ours(uuid) to authenticated;
create table public.planned (
  id uuid primary key default gen_random_uuid(),
  author uuid not null references public.profiles on delete cascade check (private.ours(author)),
  photo text not null check (char_length(photo) <= 200), w int not null check (w between 100 and 6000), h int not null check (h between 100 and 6000),
  more jsonb not null default '[]',
  brand text not null references public.brands, model text not null default '' check (char_length(model) <= 60), caption text not null default '' check (char_length(caption) <= 1000),
  at timestamptz not null
);
create index on public.planned (at); create index on public.planned (author); create index on public.planned (brand);
alter table public.planned enable row level security;
revoke all on public.planned from public, anon, authenticated; grant select, delete on public.planned to authenticated;
create policy lire on public.planned for select to authenticated using ((select private.is_team()));
create policy effacer on public.planned for delete to authenticated using ((select private.is_team()));
create policy "photos: deposer pour les comptes animes" on storage.objects for insert to authenticated with check (bucket_id = 'photos' and (select private.is_team()) and (storage.foldername(name))[1] like '00000000-0000-4000-8000-10000000%');

create function private.publish_due() returns void language plpgsql security definer set search_path = '' as $$
declare r public.planned;
begin
  for r in select * from public.planned where at <= now() order by at for update skip locked loop
    begin
      insert into public.posts (author, photo, w, h, more, brand, model, caption, created_at) values (r.author, r.photo, r.w, r.h, r.more, r.brand, r.model, r.caption, r.at);
      delete from public.planned where id = r.id;
    exception when others then raise warning 'publication prévue % : %', r.id, sqlerrm; -- les autres partent quand même
    end;
  end loop;
end $$;
revoke execute on function private.publish_due() from public;
create function private.post_as(who uuid, pics jsonb, brand text, model text, caption text, at timestamptz) returns uuid language plpgsql security definer set search_path = '' as $$
declare a jsonb := pics -> 0; n uuid;
begin
  if not private.is_team() or not private.ours(who) then raise exception 'interdit' using errcode = '42501'; end if;
  if jsonb_typeof(pics) <> 'array' or jsonb_array_length(pics) not between 1 and 10 or exists (select 1 from jsonb_array_elements(pics) x where x ->> 'p' is null or x ->> 'p' not like who::text || '/%') then raise exception 'photo invalide'; end if;
  if at > now() then
    insert into public.planned (author, photo, w, h, more, brand, model, caption, at) values (who, a ->> 'p', (a ->> 'w')::int, (a ->> 'h')::int, pics - 0, post_as.brand, post_as.model, btrim(post_as.caption), post_as.at);
    return null;
  end if;
  insert into public.posts (author, photo, w, h, more, brand, model, caption) values (who, a ->> 'p', (a ->> 'w')::int, (a ->> 'h')::int, pics - 0, post_as.brand, post_as.model, btrim(post_as.caption)) returning id into n;
  return n;
end $$;
revoke execute on function private.post_as(uuid, jsonb, text, text, text, timestamptz) from public; grant execute on function private.post_as(uuid, jsonb, text, text, text, timestamptz) to authenticated;
create function public.post_as(who uuid, pics jsonb, brand text, model text, caption text, at timestamptz default null) returns uuid language sql security invoker set search_path = '' as $$ select private.post_as(who, pics, brand, model, caption, at) $$;
revoke execute on function public.post_as(uuid, jsonb, text, text, text, timestamptz) from public, anon; grant execute on function public.post_as(uuid, jsonb, text, text, text, timestamptz) to authenticated;

-- Les publications déjà prévues rejoignent la même liste ; un seul passage par minute remplace les tâches une à une.
insert into public.planned (author, photo, w, h, brand, model, caption, at) select id, 'site/poignet-seamaster-cuir.jpg', 980, 980, 'omega', 'Seamaster', '', '2026-12-24 22:10+01' from public.profiles where id = '00000000-0000-4000-8000-100000000006' and not exists (select 1 from public.posts where photo = 'site/poignet-seamaster-cuir.jpg');
insert into public.planned (author, photo, w, h, brand, model, caption, at) select id, 'site/poignet-datejust-24.jpg', 1600, 1563, 'rolex', 'Datejust', '', '2026-12-24 22:32+01' from public.profiles where id = '00000000-0000-4000-8000-100000000007' and not exists (select 1 from public.posts where photo = 'site/poignet-datejust-24.jpg');
insert into public.planned (author, photo, w, h, brand, model, caption, at) select id, 'site/poignet-polerouter.jpg', 1200, 1600, 'universal-geneve', 'Polerouter Date', 'Polerouter Date', '2027-01-05 11:50+01' from public.profiles where id = '00000000-0000-4000-8000-100000000007' and not exists (select 1 from public.posts where photo = 'site/poignet-polerouter.jpg');
insert into public.planned (author, photo, w, h, brand, model, caption, at) select id, 'site/poignet-seamaster-acier.jpg', 1024, 1024, 'omega', 'Seamaster', '', '2027-01-16 08:22+01' from public.profiles where id = '00000000-0000-4000-8000-100000000004' and not exists (select 1 from public.posts where photo = 'site/poignet-seamaster-acier.jpg');
do $$ begin
  if not exists (select 1 from pg_extension where extname = 'pg_cron') then return; end if; -- absent de la base d'essai
  perform cron.unschedule(jobname) from cron.job where jobname in ('polerouter-5-janvier', 'seamaster-24-decembre', 'seamaster-16-janvier', 'datejust-24-decembre');
  perform cron.schedule('publications', '* * * * *', 'select private.publish_due()');
end $$;

-- Les chiffres comptent désormais aussi ces comptes, et disent toujours combien ils sont.
create or replace function private.stats() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare z constant text := 'Europe/Zurich'; today date := (now() at time zone 'Europe/Zurich')::date; out jsonb;
begin
  if not private.is_team() then raise exception 'interdit' using errcode = '42501'; end if;
  with real as materialized (select p.*, private.ours(p.id) ours from public.profiles p where private.ours(p.id) or exists (select 1 from auth.users u where u.id = p.id)),
    px as materialized (select x.id, x.brand, x.created_at, r.ours from public.posts x join real r on r.id = x.author),
    busy as materialized (select r.id from real r where r.ours and (exists (select 1 from public.posts x where x.author = r.id and x.created_at > now() - interval '7 days') or exists (select 1 from public.comments x where x.author = r.id and x.created_at > now() - interval '7 days')
      or exists (select 1 from public.threads x where x.author = r.id and x.created_at > now() - interval '7 days') or exists (select 1 from public.replies x where x.author = r.id and x.created_at > now() - interval '7 days'))),
    days as (select generate_series(today - 29, today, interval '1 day')::date d)
  select jsonb_build_object(
    'membres', (select count(*) from real), 'a_nous', (select count(*) from real where ours), 'posts_a_nous', (select count(*) from px where ours), 'actifs_a_nous', (select count(*) from busy),
    'jour', (select count(*) from real where (created_at at time zone z)::date = today),
    'semaine', (select count(*) from real where (created_at at time zone z)::date > today - 7),
    'actifs', (select count(distinct s.user_id) from auth.sessions s join real r on r.id = s.user_id where coalesce(s.refreshed_at at time zone 'UTC', s.created_at) > now() - interval '7 days') + (select count(*) from busy),
    'prives', (select count(*) from real where hidden),
    'posts', (select count(*) from px), 'posts_semaine', (select count(*) from px where (created_at at time zone z)::date > today - 7),
    'commentaires', (select count(*) from public.comments c join real r on r.id = c.author),
    'jaime', (select count(*) from public.likes l join real r on r.id = l.member),
    'reposts', (select count(*) from public.reposts l join real r on r.id = l.member),
    'sujets', (select count(*) from public.threads t join real r on r.id = t.author),
    'reponses', (select count(*) from public.replies t join real r on r.id = t.author),
    'montres', (select count(*) from public.watches w join real r on r.id = w.owner),
    'moments', (select count(*) from public.moments m join real r on r.id = m.author where m.created_at > now() - interval '24 hours'),
    'abonnements', (select count(*) from public.follows f join real r on r.id = f.member),
    'marche', (select count(*) from public.market_interest i join real r on r.id = i.member),
    'alertes', (select count(distinct s.member) from public.push_subs s join real r on r.id = s.member),
    'jours', (select jsonb_agg(jsonb_build_object('d', d, 'membres', (select count(*) from real where (created_at at time zone z)::date = d), 'posts', (select count(*) from px where (created_at at time zone z)::date = d)) order by d) from days),
    'marques', (select coalesce(jsonb_agg(m), '[]') from (select b.name, count(*) n from (select brand from px where brand not in ('horlogerie', 'vintage', 'autres') union all select w.brand from public.watches w join real r on r.id = w.owner) x join public.brands b on b.slug = x.brand group by b.name order by n desc, b.name limit 8) m),
    'langues', (select coalesce(jsonb_agg(l), '[]') from (select coalesce(lang, '?') lang, count(*) n from real where not ours group by 1 order by n desc) l),
    'derniers', (select coalesce(jsonb_agg(l), '[]') from (select id, handle, name, avatar, posts, created_at from real where not ours order by created_at desc limit 12) l)
  ) into out;
  return out;
end $$;
