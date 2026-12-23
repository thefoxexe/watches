-- Le profil se modifie en entier : pseudo, nom, langue et deux détails de passionné.
alter table public.profiles
  add column lang text check (lang in ('fr', 'en', 'de', 'it')),
  add column dream text not null default '' check (char_length(dream) <= 60),
  add column since int check (since between 1930 and 2100);
grant update (handle, lang, dream, since) on public.profiles to authenticated;

-- Quelques pseudos restent libres pour le site : personne ne se fait passer pour lui.
create function private.reserved(h text) returns boolean language sql immutable set search_path = '' as
$$ select h = any (array['10-10', '1010', '10-10-watch', 'admin', 'administrateur', 'moderation', 'moderateur', 'support', 'equipe', 'team', 'aide', 'help', 'contact', 'marketplace', 'officiel', 'official']) $$;
grant execute on function private.reserved(text) to anon, authenticated;
create or replace function public.handle_free(h text) returns boolean language sql stable security invoker set search_path = '' as
$$ select not private.reserved(h) and not exists (select 1 from public.profiles where handle = h) $$;
create function private.check_handle() returns trigger language plpgsql set search_path = '' as $$
begin
  if private.reserved(new.handle) then raise exception 'pseudo réservé' using errcode = '23505'; end if;
  return new;
end $$;
create trigger h1 before insert or update of handle on public.profiles for each row execute function private.check_handle();

-- Alertes sur le téléphone : les appareils inscrits, et ce que chacun veut recevoir.
create table public.push_subs (
  id uuid primary key default gen_random_uuid(),
  member uuid not null default auth.uid() references public.profiles on delete cascade,
  -- Seuls les vrais services d'alertes des navigateurs : la fonction d'envoi n'écrit nulle part ailleurs.
  endpoint text not null unique check (char_length(endpoint) <= 1000 and endpoint ~ '^https://([a-z0-9-]+\.)*(googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)/'),
  p256dh text not null check (p256dh ~ '^[A-Za-z0-9_-]{87}$'),
  auth text not null check (auth ~ '^[A-Za-z0-9_-]{22}$'),
  created_at timestamptz not null default now()
);
create index on public.push_subs (member);
create table public.push_prefs (
  member uuid primary key default auth.uid() references public.profiles on delete cascade,
  market boolean not null default true, comments boolean not null default true, replies boolean not null default true,
  follows boolean not null default true, likes boolean not null default true
);
alter table public.push_subs enable row level security;
alter table public.push_prefs enable row level security;
revoke all on public.push_subs, public.push_prefs from anon, authenticated;
grant select, delete on public.push_subs to authenticated;
grant select, insert (market, comments, replies, follows, likes), update (market, comments, replies, follows, likes) on public.push_prefs to authenticated;
create policy lire on public.push_subs for select to authenticated using (member = (select auth.uid()));
create policy effacer on public.push_subs for delete to authenticated using (member = (select auth.uid()));
create policy lire on public.push_prefs for select to authenticated using (member = (select auth.uid()));
create policy ecrire on public.push_prefs for insert to authenticated with check (member = (select auth.uid()));
create policy modifier on public.push_prefs for update to authenticated using (member = (select auth.uid())) with check (member = (select auth.uid()));
-- Un appareil suit la dernière personne qui s'y connecte ; dix appareils au plus par membre.
create function private.save_push(e text, p text, a text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'non connecté'; end if;
  insert into public.push_subs (member, endpoint, p256dh, auth) values (auth.uid(), e, p, a)
    on conflict (endpoint) do update set member = excluded.member, p256dh = excluded.p256dh, auth = excluded.auth, created_at = now();
  delete from public.push_subs where member = auth.uid() and id not in (select id from public.push_subs where member = auth.uid() order by created_at desc limit 10);
end $$;
create function public.save_push(e text, p text, a text) returns void language sql security invoker set search_path = '' as $$ select private.save_push(e, p, a) $$;
revoke execute on function private.save_push(text, text, text), public.save_push(text, text, text) from public, anon;
grant execute on function private.save_push(text, text, text), public.save_push(text, text, text) to authenticated;

-- Les clés d'envoi naissent dans la fonction « push » et ne quittent jamais cette table ; seule la clé publique se lit.
create table private.push_keys (
  one boolean primary key default true check (one),
  secret text not null default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  pub text, jwk jsonb, url text
);
alter table private.push_keys enable row level security;
revoke all on private.push_keys from public, anon, authenticated;
insert into private.push_keys default values;
create function private.push_key() returns text language sql stable security definer set search_path = '' as $$ select pub from private.push_keys $$;
create function public.push_key() returns text language sql stable security invoker set search_path = '' as $$ select private.push_key() $$;
revoke execute on function private.push_key(), public.push_key() from public, anon;
grant execute on function private.push_key(), public.push_key() to authenticated;

-- À chaque activité, un appel discret à la fonction d'envoi, si la personne a un appareil inscrit et n'a pas coupé ce type.
create function private.push() returns trigger language plpgsql security definer set search_path = '' as $$
declare k private.push_keys; p public.push_prefs; yes boolean;
begin
  select * into k from private.push_keys;
  if k.url is null or k.pub is null or not exists (select 1 from public.push_subs where member = new.member) then return null; end if;
  select * into p from public.push_prefs where member = new.member;
  yes := case new.kind when 'like' then p.likes when 'repost' then p.likes when 'comment' then p.comments when 'reply' then p.replies when 'follow' then p.follows else true end;
  if coalesce(yes, true) then
    execute 'select net.http_post(url := $1, body := $2, headers := $3)' using k.url, jsonb_build_object('id', new.id), jsonb_build_object('content-type', 'application/json', 'x-push', k.secret);
  end if;
  return null;
exception when others then return null; -- une alerte manquée ne doit jamais bloquer un commentaire
end $$;
create trigger p1 after insert on public.notifications for each row execute function private.push();

-- Réservé à la fonction d'envoi : tout ce qu'il faut pour une alerte, contre le bon secret.
create function public.push_job(n bigint, s text) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from private.push_keys where secret = s) then raise exception 'interdit' using errcode = '42501'; end if;
  return (select jsonb_build_object('kind', x.kind, 'post', x.post, 'thread', x.thread, 'brand', x.brand, 'actor', a.handle, 'lang', m.lang,
    'unread', (select count(*) from public.notifications u where u.member = x.member and not u.seen),
    'jwk', (select jwk from private.push_keys), 'pub', (select pub from private.push_keys),
    'subs', (select coalesce(jsonb_agg(jsonb_build_object('id', d.id, 'endpoint', d.endpoint, 'p256dh', d.p256dh, 'auth', d.auth)), '[]') from public.push_subs d where d.member = x.member))
    from public.notifications x join public.profiles a on a.id = x.actor join public.profiles m on m.id = x.member where x.id = n);
end $$;
create function public.push_gone(ids uuid[]) returns void language sql security definer set search_path = '' as $$ delete from public.push_subs where id = any (ids) $$;
-- Une seule fois : la première paire de clés est gardée, les suivantes ignorées.
create function public.push_setup(p text, j jsonb, u text) returns boolean language plpgsql security definer set search_path = '' as $$
begin update private.push_keys set pub = p, jwk = j, url = u where pub is null; return found; end $$;
revoke execute on function public.push_job(bigint, text), public.push_gone(uuid[]), public.push_setup(text, jsonb, text), private.push(), private.check_handle() from public, anon, authenticated;
do $$ begin if exists (select 1 from pg_roles where rolname = 'service_role') then
  grant execute on function public.push_job(bigint, text), public.push_gone(uuid[]), public.push_setup(text, jsonb, text) to service_role; end if; end $$;
do $$ begin if exists (select 1 from pg_available_extensions where name = 'pg_net') then create extension if not exists pg_net; end if; end $$;
