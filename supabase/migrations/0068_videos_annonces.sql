-- Des vidéos dans les annonces : chacune garde son image d'attente dans « p » et son fichier dans « v ».
update storage.buckets set file_size_limit = 52428800, allowed_mime_types = array['image/jpeg', 'video/mp4', 'video/webm'] where id = 'photos';
create function private.sans_video(list jsonb) returns jsonb language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(list) <> 'array' then list else (select coalesce(jsonb_agg(case when jsonb_typeof(e) = 'object' then e - 'v' else e end order by n), '[]') from jsonb_array_elements(list) with ordinality t(e, n)) end $$;
create function private.videos_ok(list jsonb, owner uuid) returns boolean language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(list) <> 'array' then false else (select count(*) <= 3 and coalesce(bool_and(jsonb_typeof(e -> 'v') = 'string' and e ->> 'v' ~ ('^' || owner::text || '/[0-9a-f-]{36}\.(mp4|webm)$')), true) from jsonb_array_elements(list) e where jsonb_typeof(e) = 'object' and e ? 'v') end $$;
revoke execute on function private.sans_video(jsonb), private.videos_ok(jsonb, uuid) from public;
grant execute on function private.sans_video(jsonb), private.videos_ok(jsonb, uuid) to authenticated;
do $$ declare c text; begin
  for c in select conname from pg_constraint where conrelid = 'public.listings'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%slides_ok%' loop execute format('alter table public.listings drop constraint %I', c); end loop; end $$;
alter table public.listings add constraint photos_ok check (jsonb_array_length(photos) > 0 and private.videos_ok(photos, seller) and (private.slides_ok(private.sans_video(photos), seller, 10) or (test and private.slides_demo(photos))));
