-- Compte privé : ses photos, ses reposts, sa collection et ses photos du jour ne se voient qu'une fois l'abonnement accepté.
alter table public.profiles add column hidden boolean not null default false;
grant update (hidden) on public.profiles to authenticated;
create table public.follow_requests (
  member uuid not null references public.profiles on delete cascade,
  target uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default now(), primary key (member, target)
);
create index on public.follow_requests (target, created_at desc);
alter table public.follow_requests enable row level security;
revoke all on public.follow_requests from anon, authenticated;
grant select, delete on public.follow_requests to authenticated; -- on ne s'y inscrit qu'en s'abonnant
create policy lire on public.follow_requests for select to authenticated using ((select auth.uid()) in (member, target));
create policy effacer on public.follow_requests for delete to authenticated using ((select auth.uid()) in (member, target));

create function private.sees(who uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(who = auth.uid(), false) or not exists (select 1 from public.profiles where id = who and hidden)
    or exists (select 1 from public.follows where member = auth.uid() and target = who) $$;
-- L'équipe n'ouvre un contenu privé que s'il est signalé.
create function private.flagged(what uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select private.is_team() and exists (select 1 from public.reports where target = what) $$;
revoke execute on function private.sees(uuid), private.flagged(uuid) from public;
grant execute on function private.sees(uuid), private.flagged(uuid) to anon, authenticated;

alter policy lire on public.posts using (private.sees(author) or private.flagged(id));
alter policy lire on public.comments using (author = (select auth.uid()) or exists (select 1 from public.posts p where p.id = post) or private.flagged(id));
alter policy lire on public.reposts using (private.sees(member) and exists (select 1 from public.posts p where p.id = post));
alter policy lire on public.entries using (private.sees(author));
alter policy lire on public.watches using (owner = (select auth.uid()) or private.flagged(id) or (private.sees(owner) and not exists (select 1 from public.profiles p where p.id = owner and p.closed)));
alter policy lire on public.moments using (author = (select auth.uid()) or private.flagged(id) or (created_at > now() - interval '24 hours' and private.sees(author)));
alter policy "direct: voir" on storage.objects using (bucket_id = 'moments' and ((storage.foldername(name))[1] = (select auth.uid())::text or exists (select 1 from public.moments m where m.photo = objects.name)));
-- On n'aime, ne commente, ne reposte et ne garde que ce que l'on voit.
do $$ declare t text; begin
  foreach t in array array['likes', 'reposts', 'saves', 'comments'] loop
    execute format('create policy visible on public.%I as restrictive for insert to authenticated with check (exists (select 1 from public.posts p where p.id = post))', t);
  end loop;
end $$;

-- S'abonner à un compte privé, c'est demander. L'abonnement lui-même n'est créé que par la personne suivie.
create function private.ask_first() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is distinct from new.member or not exists (select 1 from public.profiles where id = new.target and hidden)
    or exists (select 1 from public.follows where member = new.member and target = new.target) then return new; end if;
  insert into public.follow_requests (member, target) values (new.member, new.target) on conflict do nothing;
  return null;
end $$;
create trigger a1 before insert on public.follows for each row execute function private.ask_first();
create trigger r1 before insert on public.follow_requests for each row execute function private.limit_rate('100', 'member');

create function private.asked() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'DELETE' then delete from public.notifications where member = old.target and actor = old.member and kind = 'ask';
  elsif not exists (select 1 from public.blocks where member = new.target and target = new.member) then
    insert into public.notifications (member, actor, kind) values (new.target, new.member, 'ask'); end if;
  return null;
end $$;
create trigger n1 after insert or delete on public.follow_requests for each row execute function private.asked();

create function public.accept_follow(who uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  delete from public.follow_requests where member = who and target = auth.uid();
  if not found then return; end if;
  insert into public.follows (member, target) values (who, auth.uid()) on conflict do nothing;
end $$;
revoke execute on function public.accept_follow(uuid) from public, anon;
grant execute on function public.accept_follow(uuid) to authenticated;

-- Redevenir public accepte les demandes en attente.
create function private.opened() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.follows (member, target) select member, target from public.follow_requests where target = new.id and member <> new.id on conflict do nothing;
  delete from public.follow_requests where target = new.id;
  return null;
end $$;
create trigger o1 after update of hidden on public.profiles for each row when (old.hidden and not new.hidden) execute function private.opened();

create or replace function private.notify() returns trigger language plpgsql security definer set search_path = '' as $$
declare who uuid; act uuid; p uuid; t uuid; k text;
begin
  case tg_table_name
    when 'likes' then p := new.post; act := new.member; select author into who from public.posts where id = p;
    when 'reposts' then p := new.post; act := new.member; select author into who from public.posts where id = p;
    when 'comments' then p := new.post; act := new.author; select author into who from public.posts where id = p;
    when 'follows' then act := new.member; who := new.target;
      if auth.uid() = new.target then -- une demande acceptée : c'est l'autre qu'on prévient
        act := new.target; who := new.member; k := 'accepted';
        delete from public.notifications where member = who and actor = act and kind = k;
      end if;
    when 'replies' then t := new.thread; act := new.author;
      if new.parent is null then select author into who from public.threads where id = t; else select author into who from public.replies where id = new.parent; end if;
      update public.threads set last_at = now() where id = t;
    when 'votes' then act := new.member; select author, post into who, p from public.entries where id = new.entry;
  end case;
  if who is distinct from act and not exists (select 1 from public.blocks where member = who and target = act) then
    insert into public.notifications (member, actor, kind, post, thread)
    values (who, act, coalesce(k, case tg_table_name when 'likes' then 'like' when 'reposts' then 'repost' when 'comments' then 'comment' when 'follows' then 'follow' when 'replies' then 'reply' else 'vote' end), p, t)
    on conflict do nothing;
  end if;
  return null;
end $$;

create or replace function private.push() returns trigger language plpgsql security definer set search_path = '' as $$
declare k private.push_keys; p public.push_prefs; yes boolean;
begin
  select * into k from private.push_keys;
  if k.url is null or k.pub is null or not exists (select 1 from public.push_subs where member = new.member) then return null; end if;
  select * into p from public.push_prefs where member = new.member;
  yes := case new.kind when 'like' then p.likes when 'repost' then p.likes when 'comment' then p.comments when 'reply' then p.replies when 'follow' then p.follows when 'ask' then p.follows when 'accepted' then p.follows else true end;
  if coalesce(yes, true) then
    execute 'select net.http_post(url := $1, body := $2, headers := $3)' using k.url, jsonb_build_object('id', new.id), jsonb_build_object('content-type', 'application/json', 'x-push', k.secret);
  end if;
  return null;
exception when others then return null;
end $$;

-- Les abonnés d'un compte privé ne se consultent pas non plus.
create or replace function public.people(kind text, who uuid) returns table (id uuid, handle text, name text, avatar text) language sql stable security definer set search_path = '' as $$
  select p.id, p.handle, p.name, p.avatar from public.follows f join public.profiles p on p.id = case when kind = 'followers' then f.member else f.target end
  where auth.uid() is not null and private.sees(who) and case when kind = 'followers' then f.target else f.member end = who order by p.followers desc, p.handle limit 300
$$;
