-- Imite le strict nécessaire de Supabase pour tester les migrations sur un PostgreSQL local.
do $$ begin
  if not exists (select 1 from pg_roles where rolname='anon') then create role anon nologin; create role authenticated nologin; create role authenticator login password 'x' noinherit; grant anon, authenticated to authenticator; end if; end $$;
create schema auth; create schema storage; grant usage on schema auth, storage, public to anon, authenticated;
create table auth.users (id uuid primary key default gen_random_uuid(), email text unique, pw text, raw_user_meta_data jsonb);
create table auth.sessions (id uuid primary key default gen_random_uuid(), user_id uuid references auth.users on delete cascade, created_at timestamptz default now(), refreshed_at timestamp);
create function auth.uid() returns uuid language sql stable as $$ select nullif(coalesce(nullif(current_setting('request.jwt.claim.sub', true), ''), nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub'), '')::uuid $$;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid default gen_random_uuid(), bucket_id text, name text, unique (bucket_id, name)); alter table storage.objects enable row level security;
grant select, insert, delete on storage.objects to authenticated; grant select on storage.objects to anon;
create function storage.foldername(n text) returns text[] language sql immutable as $$ select (string_to_array(n, '/'))[1:array_length(string_to_array(n, '/'), 1) - 1] $$;
grant execute on all functions in schema auth, storage to anon, authenticated;
alter table auth.users add column email_confirmed_at timestamptz default now();
