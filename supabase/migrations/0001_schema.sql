-- 10-10 : schéma complet. Tout le monde lit, seuls les membres écrivent, chacun chez soi.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated;

create table public.profiles (
  id uuid primary key,
  handle text not null unique check (handle ~ '^[a-z0-9][a-z0-9-]{1,18}[a-z0-9]$'),
  name text not null check (char_length(name) between 1 and 40),
  bio text not null default '' check (char_length(bio) <= 240),
  city text not null default '' check (char_length(city) <= 60),
  avatar text check (char_length(avatar) <= 200),
  role text not null default 'membre' check (role in ('membre', 'equipe')),
  followers int not null default 0,
  following int not null default 0,
  posts int not null default 0,
  created_at timestamptz not null default now()
);
create table public.brands (
  slug text primary key, name text not null unique,
  followers int not null default 0, posts int not null default 0, threads int not null default 0
);
create table public.posts (
  id uuid primary key default gen_random_uuid(),
  author uuid not null default auth.uid() references public.profiles on delete cascade,
  photo text not null check (char_length(photo) <= 200),
  w int not null check (w between 100 and 6000), h int not null check (h between 100 and 6000),
  brand text not null references public.brands,
  model text not null default '' check (char_length(model) <= 60),
  caption text not null default '' check (char_length(caption) <= 1000),
  credit text,
  likes int not null default 0, comments int not null default 0, reposts int not null default 0,
  created_at timestamptz not null default now()
);
create index on public.posts (created_at desc);
create index on public.posts (author, created_at desc);
create index on public.posts (brand, created_at desc);
create table public.likes (
  post uuid not null references public.posts on delete cascade,
  member uuid not null default auth.uid() references public.profiles on delete cascade,
  created_at timestamptz not null default now(), primary key (member, post)
);
create index on public.likes (post);
create table public.reposts (
  post uuid not null references public.posts on delete cascade,
  member uuid not null default auth.uid() references public.profiles on delete cascade,
  created_at timestamptz not null default now(), primary key (member, post)
);
create index on public.reposts (post);
create index on public.reposts (member, created_at desc);
create table public.saves (
  post uuid not null references public.posts on delete cascade,
  member uuid not null default auth.uid() references public.profiles on delete cascade,
  created_at timestamptz not null default now(), primary key (member, post)
);
create index on public.saves (post);
create table public.comments (
  id uuid primary key default gen_random_uuid(),
  post uuid not null references public.posts on delete cascade,
  author uuid not null default auth.uid() references public.profiles on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index on public.comments (post, created_at);
create index on public.comments (author, created_at);
create table public.follows (
  member uuid not null default auth.uid() references public.profiles on delete cascade,
  target uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default now(), primary key (member, target), check (member <> target)
);
create index on public.follows (target);
create table public.brand_follows (
  member uuid not null default auth.uid() references public.profiles on delete cascade,
  brand text not null references public.brands,
  created_at timestamptz not null default now(), primary key (member, brand)
);
create index on public.brand_follows (brand);
create table public.blocks (
  member uuid not null default auth.uid() references public.profiles on delete cascade,
  target uuid not null references public.profiles on delete cascade,
  primary key (member, target), check (member <> target)
);
create index on public.blocks (target);
create table public.watches (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references public.profiles on delete cascade,
  brand text not null references public.brands,
  model text not null check (char_length(btrim(model)) between 1 and 60),
  year int check (year between 1700 and 2100),
  note text not null default '' check (char_length(note) <= 200),
  created_at timestamptz not null default now()
);
create index on public.watches (owner);
create index on public.watches (brand);
create table public.threads (
  id uuid primary key default gen_random_uuid(),
  brand text not null references public.brands,
  author uuid not null default auth.uid() references public.profiles on delete cascade,
  title text not null check (char_length(btrim(title)) between 5 and 120),
  body text not null check (char_length(btrim(body)) between 1 and 5000),
  replies int not null default 0,
  last_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index on public.threads (last_at desc);
create index on public.threads (brand, last_at desc);
create index on public.threads (author, created_at);
create table public.replies (
  id uuid primary key default gen_random_uuid(),
  thread uuid not null references public.threads on delete cascade,
  author uuid not null default auth.uid() references public.profiles on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 5000),
  useful int not null default 0,
  created_at timestamptz not null default now()
);
create index on public.replies (thread, created_at);
create index on public.replies (author, created_at);
create table public.useful (
  reply uuid not null references public.replies on delete cascade,
  member uuid not null default auth.uid() references public.profiles on delete cascade,
  primary key (member, reply)
);
create index on public.useful (reply);
create table public.contests (
  id text primary key check (id ~ '^[a-z0-9-]{3,60}$'),
  title text not null check (char_length(title) between 1 and 60),
  brief text not null check (char_length(brief) <= 400),
  cover text not null,
  starts_at timestamptz not null, ends_at timestamptz not null, check (ends_at > starts_at)
);
create table public.entries (
  id uuid primary key default gen_random_uuid(),
  contest text not null references public.contests on delete cascade,
  post uuid not null references public.posts on delete cascade,
  author uuid not null default auth.uid() references public.profiles on delete cascade,
  votes int not null default 0,
  created_at timestamptz not null default now(),
  unique (contest, author), unique (contest, post), unique (id, contest)
);
create index on public.entries (post);
create index on public.entries (author);
create table public.votes (
  contest text not null, entry uuid not null,
  member uuid not null default auth.uid() references public.profiles on delete cascade,
  primary key (contest, member),
  foreign key (entry, contest) references public.entries (id, contest) on delete cascade
);
create index on public.votes (entry, contest);
create index on public.votes (member);
create table public.notifications (
  id bigint generated always as identity primary key,
  member uuid not null references public.profiles on delete cascade,
  actor uuid not null references public.profiles on delete cascade,
  kind text not null, post uuid references public.posts on delete cascade,
  thread uuid references public.threads on delete cascade,
  seen boolean not null default false, created_at timestamptz not null default now()
);
create index on public.notifications (member, created_at desc);
create index on public.notifications (actor);
create index on public.notifications (post);
create index on public.notifications (thread);
create unique index notifications_once on public.notifications (member, actor, kind, coalesce(post, '00000000-0000-0000-0000-000000000000')) where kind in ('like', 'repost', 'follow', 'vote');
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  member uuid not null default auth.uid() references public.profiles on delete cascade,
  kind text not null check (kind in ('posts', 'comments', 'threads', 'replies', 'profiles')),
  target uuid not null, path text not null check (path ~ '^/[a-z0-9/-]*$' and char_length(path) <= 120),
  reason text not null check (char_length(btrim(reason)) between 3 and 500),
  created_at timestamptz not null default now(), unique (member, target)
);
create table public.market_interest (
  member uuid primary key default auth.uid() references public.profiles on delete cascade,
  created_at timestamptz not null default now()
);

-- Fonctions internes ---------------------------------------------------------
create function private.is_team() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'equipe') $$;

-- bump(table cible, colonne compteur, clé cible, colonne source)
create function private.bump() returns trigger language plpgsql security definer set search_path = '' as $$
declare r jsonb := to_jsonb(case when tg_op = 'INSERT' then new else old end);
begin
  execute format('update public.%I set %I = %I + $1 where %I::text = $2', tg_argv[0], tg_argv[1], tg_argv[1], tg_argv[2])
    using case when tg_op = 'INSERT' then 1 else -1 end, r ->> tg_argv[3];
  return null;
end $$;

-- limit_rate(maximum par heure, colonne auteur)
create function private.limit_rate() returns trigger language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if auth.uid() is null or private.is_team() then return new; end if;
  execute format('select count(*) from public.%I where %I = $1 and created_at > now() - interval ''1 hour''', tg_table_name, tg_argv[1]) into n using auth.uid();
  if n >= tg_argv[0]::int then raise exception 'trop_rapide'; end if;
  return new;
end $$;

create function private.notify() returns trigger language plpgsql security definer set search_path = '' as $$
declare who uuid; act uuid; p uuid; t uuid;
begin
  case tg_table_name
    when 'likes' then p := new.post; act := new.member; select author into who from public.posts where id = p;
    when 'reposts' then p := new.post; act := new.member; select author into who from public.posts where id = p;
    when 'comments' then p := new.post; act := new.author; select author into who from public.posts where id = p;
    when 'follows' then act := new.member; who := new.target;
    when 'replies' then t := new.thread; act := new.author; select author into who from public.threads where id = t;
      update public.threads set last_at = now() where id = t;
    when 'votes' then act := new.member; select author, post into who, p from public.entries where id = new.entry;
  end case;
  if who is distinct from act and not exists (select 1 from public.blocks where member = who and target = act) then
    insert into public.notifications (member, actor, kind, post, thread)
    values (who, act, case tg_table_name when 'likes' then 'like' when 'reposts' then 'repost' when 'comments' then 'comment' when 'follows' then 'follow' when 'replies' then 'reply' else 'vote' end, p, t)
    on conflict do nothing;
  end if;
  return null;
end $$;

create function private.new_member() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, handle, name) values (new.id, new.raw_user_meta_data ->> 'handle', btrim(new.raw_user_meta_data ->> 'name'));
  return new;
end $$;
create trigger new_member after insert on auth.users for each row execute function private.new_member();
create function private.gone_member() returns trigger language plpgsql security definer set search_path = '' as
$$ begin delete from public.profiles where id = old.id; return old; end $$;
create trigger gone_member after delete on auth.users for each row execute function private.gone_member();

create function public.handle_free(h text) returns boolean language sql stable security invoker set search_path = '' as
$$ select not exists (select 1 from public.profiles where handle = h) $$;
-- Fil personnel : photos des membres et salons suivis, et ce que les membres suivis repostent.
create function public.my_feed(before timestamptz, n int) returns table (post uuid, reposter uuid, at timestamptz) language sql stable security invoker set search_path = '' as $$
  select * from (
    select distinct on (x.post) x.post, x.reposter, x.at from (
      select p.id as post, null::uuid as reposter, p.created_at as at from public.posts p
        where p.author in (select target from public.follows where member = auth.uid()) or p.brand in (select brand from public.brand_follows where member = auth.uid())
      union all
      select r.post, r.member, r.created_at from public.reposts r where r.member in (select target from public.follows where member = auth.uid())
    ) x order by x.post, x.at desc
  ) y where before is null or y.at < before order by y.at desc limit least(n, 60)
$$;
revoke execute on function public.my_feed(timestamptz, int) from public, anon;
grant execute on function public.my_feed(timestamptz, int) to authenticated;
create function public.delete_me() returns void language plpgsql security definer set search_path = '' as
$$ begin if auth.uid() is null then raise exception 'non connecté'; end if; delete from auth.users where id = auth.uid(); end $$;
revoke execute on function public.delete_me() from public, anon;
grant execute on function public.delete_me() to authenticated;
revoke execute on all functions in schema private from public;
grant execute on function private.is_team() to anon, authenticated;

create trigger c1 after insert or delete on public.likes for each row execute function private.bump('posts', 'likes', 'id', 'post');
create trigger c1 after insert or delete on public.reposts for each row execute function private.bump('posts', 'reposts', 'id', 'post');
create trigger c1 after insert or delete on public.comments for each row execute function private.bump('posts', 'comments', 'id', 'post');
create trigger c1 after insert or delete on public.follows for each row execute function private.bump('profiles', 'followers', 'id', 'target');
create trigger c2 after insert or delete on public.follows for each row execute function private.bump('profiles', 'following', 'id', 'member');
create trigger c1 after insert or delete on public.brand_follows for each row execute function private.bump('brands', 'followers', 'slug', 'brand');
create trigger c1 after insert or delete on public.posts for each row execute function private.bump('profiles', 'posts', 'id', 'author');
create trigger c2 after insert or delete on public.posts for each row execute function private.bump('brands', 'posts', 'slug', 'brand');
create trigger c1 after insert or delete on public.threads for each row execute function private.bump('brands', 'threads', 'slug', 'brand');
create trigger c1 after insert or delete on public.replies for each row execute function private.bump('threads', 'replies', 'id', 'thread');
create trigger c1 after insert or delete on public.useful for each row execute function private.bump('replies', 'useful', 'id', 'reply');
create trigger c1 after insert or delete on public.votes for each row execute function private.bump('entries', 'votes', 'id', 'entry');
create trigger r1 before insert on public.posts for each row execute function private.limit_rate('20', 'author');
create trigger r1 before insert on public.reposts for each row execute function private.limit_rate('60', 'member');
create trigger r1 before insert on public.comments for each row execute function private.limit_rate('60', 'author');
create trigger r1 before insert on public.threads for each row execute function private.limit_rate('10', 'author');
create trigger r1 before insert on public.replies for each row execute function private.limit_rate('60', 'author');
create trigger r1 before insert on public.follows for each row execute function private.limit_rate('100', 'member');
create trigger r1 before insert on public.reports for each row execute function private.limit_rate('20', 'member');
create trigger n1 after insert on public.likes for each row execute function private.notify();
create trigger n1 after insert on public.reposts for each row execute function private.notify();
create trigger n1 after insert on public.comments for each row execute function private.notify();
create trigger n1 after insert on public.follows for each row execute function private.notify();
create trigger n1 after insert on public.replies for each row execute function private.notify();
create trigger n1 after insert on public.votes for each row execute function private.notify();

-- Droits : colonnes modifiables d'abord, lignes ensuite ----------------------
revoke all on all tables in schema public from anon, authenticated;
grant select on public.profiles, public.brands, public.posts, public.comments, public.watches, public.threads, public.replies, public.contests, public.entries, public.reposts to anon, authenticated;
grant select on public.likes, public.saves, public.follows, public.brand_follows, public.blocks, public.useful, public.votes, public.notifications, public.reports, public.market_interest to authenticated;
grant update (name, bio, city, avatar) on public.profiles to authenticated;
grant insert (photo, w, h, brand, model, caption), update (brand, model, caption), delete on public.posts to authenticated;
grant insert (post), delete on public.likes, public.saves, public.reposts to authenticated;
grant insert (post, body), delete on public.comments to authenticated;
grant insert (target), delete on public.follows, public.blocks to authenticated;
grant insert (brand), delete on public.brand_follows to authenticated;
grant insert (brand, model, year, note), delete on public.watches to authenticated;
grant insert (brand, title, body), delete on public.threads to authenticated;
grant insert (thread, body), delete on public.replies to authenticated;
grant insert (reply), delete on public.useful to authenticated;
grant insert (id, title, brief, cover, starts_at, ends_at), update (title, brief, cover, starts_at, ends_at), delete on public.contests to authenticated;
grant insert (contest, post), delete on public.entries to authenticated;
grant insert (contest, entry), delete on public.votes to authenticated;
grant update (seen) on public.notifications to authenticated;
grant insert (kind, target, path, reason), delete on public.reports to authenticated;
grant insert (member), delete on public.market_interest to authenticated;

do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop execute format('alter table public.%I enable row level security', t); end loop;
  foreach t in array array['profiles','brands','posts','comments','watches','threads','replies','contests','entries','reposts'] loop
    execute format('create policy lire on public.%I for select using (true)', t);
  end loop;
  foreach t in array array['posts','comments','threads','replies','entries'] loop
    execute format('create policy effacer on public.%I for delete to authenticated using (author = (select auth.uid()) or (select private.is_team()))', t);
  end loop;
  foreach t in array array['comments','threads','replies'] loop
    execute format('create policy ecrire on public.%I for insert to authenticated with check (author = (select auth.uid()))', t);
  end loop;
  foreach t in array array['likes','saves','follows','brand_follows','blocks','useful','votes','market_interest'] loop
    execute format('create policy lire on public.%I for select to authenticated using (member = (select auth.uid()))', t);
    execute format('create policy effacer on public.%I for delete to authenticated using (member = (select auth.uid()))', t);
  end loop;
  foreach t in array array['likes','saves','reposts','follows','brand_follows','blocks','useful','market_interest','reports'] loop
    execute format('create policy ecrire on public.%I for insert to authenticated with check (member = (select auth.uid()))', t);
  end loop;
end $$;
create policy effacer on public.reposts for delete to authenticated using (member = (select auth.uid()));
create policy modifier on public.profiles for update to authenticated using (id = (select auth.uid()))
  with check (id = (select auth.uid()) and (avatar is null or avatar like (select auth.uid())::text || '/%'));
create policy ecrire on public.posts for insert to authenticated with check (author = (select auth.uid()) and photo like (select auth.uid())::text || '/%');
create policy modifier on public.posts for update to authenticated using (author = (select auth.uid())) with check (author = (select auth.uid()));
create policy ecrire on public.watches for insert to authenticated with check (owner = (select auth.uid()));
create policy effacer on public.watches for delete to authenticated using (owner = (select auth.uid()));
create policy ecrire on public.entries for insert to authenticated with check (
  author = (select auth.uid())
  and exists (select 1 from public.posts p where p.id = post and p.author = (select auth.uid()))
  and exists (select 1 from public.contests c where c.id = contest and now() between c.starts_at and c.ends_at));
create policy ecrire on public.votes for insert to authenticated with check (
  member = (select auth.uid())
  and exists (select 1 from public.entries e where e.id = entry and e.author <> (select auth.uid()))
  and exists (select 1 from public.contests c where c.id = contest and now() between c.starts_at and c.ends_at));
drop policy effacer on public.votes;
create policy effacer on public.votes for delete to authenticated using (
  member = (select auth.uid()) and exists (select 1 from public.contests c where c.id = contest and now() between c.starts_at and c.ends_at));
create policy ecrire on public.contests for insert to authenticated with check ((select private.is_team()));
create policy modifier on public.contests for update to authenticated using ((select private.is_team())) with check ((select private.is_team()));
create policy effacer on public.contests for delete to authenticated using ((select private.is_team()));
create policy lire on public.notifications for select to authenticated using (member = (select auth.uid()));
create policy modifier on public.notifications for update to authenticated using (member = (select auth.uid())) with check (member = (select auth.uid()));
create policy lire on public.reports for select to authenticated using ((select private.is_team()));
create policy effacer on public.reports for delete to authenticated using ((select private.is_team()));

-- Photos ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('photos', 'photos', true, 4194304, array['image/jpeg']);
create policy "photos: deposer chez soi" on storage.objects for insert to authenticated with check (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "photos: voir les siennes" on storage.objects for select to authenticated using (bucket_id = 'photos' and ((storage.foldername(name))[1] = (select auth.uid())::text or (select private.is_team())));
create policy "photos: effacer" on storage.objects for delete to authenticated using (bucket_id = 'photos' and ((storage.foldername(name))[1] = (select auth.uid())::text or (select private.is_team())));
