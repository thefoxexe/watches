-- Carrousels, collection avec photos, et listes d'abonnés.
-- Des photos [{p, w, h}] rangées dans le dossier de leur propriétaire, dix au plus.
create function private.slides_ok(list jsonb, owner uuid, most int) returns boolean language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(list) <> 'array' or jsonb_array_length(list) > most then false else not exists (
    select 1 from jsonb_array_elements(list) e where case when jsonb_typeof(e) <> 'object' or jsonb_typeof(e -> 'p') is distinct from 'string' or jsonb_typeof(e -> 'w') is distinct from 'number' or jsonb_typeof(e -> 'h') is distinct from 'number' then true
      else (e - 'p' - 'w' - 'h') <> '{}'::jsonb or char_length(e ->> 'p') > 200 or e ->> 'p' not like owner::text || '/%' or (e ->> 'w')::numeric not between 100 and 6000 or (e ->> 'h')::numeric not between 100 and 6000 end) end
$$;
revoke execute on function private.slides_ok(jsonb, uuid, int) from public;
grant execute on function private.slides_ok(jsonb, uuid, int) to authenticated;

alter table public.watches add column ref text not null default '' check (char_length(ref) <= 40), add column photos jsonb not null default '[]',
  add constraint photos_ok check (private.slides_ok(photos, owner, 10));
grant insert (ref, photos), update (brand, model, year, note, ref, photos) on public.watches to authenticated;
create policy modifier on public.watches for update to authenticated using (owner = (select auth.uid())) with check (owner = (select auth.uid()));

-- « more » : les photos après la première. « watch » : la montre de la collection que l'on voit dessus.
alter table public.posts add column more jsonb not null default '[]', add constraint more_ok check (private.slides_ok(more, author, 9)),
  add column watch uuid references public.watches on delete set null;
create index on public.posts (watch, created_at desc);
grant insert (more, watch), update (watch) on public.posts to authenticated;
drop policy ecrire on public.posts;
create policy ecrire on public.posts for insert to authenticated with check (author = (select auth.uid()) and photo like (select auth.uid())::text || '/%'
  and (watch is null or exists (select 1 from public.watches x where x.id = posts.watch and x.owner = (select auth.uid()))));
drop policy modifier on public.posts;
create policy modifier on public.posts for update to authenticated using (author = (select auth.uid())) with check (author = (select auth.uid())
  and (watch is null or exists (select 1 from public.watches x where x.id = posts.watch and x.owner = (select auth.uid()))));

alter table public.reports drop constraint reports_kind_check, add constraint reports_kind_check check (kind in ('posts', 'comments', 'threads', 'replies', 'profiles', 'watches'));

-- Qui suit un membre, et qui il suit : visible par les membres connectés.
create function public.people(kind text, who uuid) returns table (id uuid, handle text, name text, avatar text) language sql stable security definer set search_path = '' as $$
  select p.id, p.handle, p.name, p.avatar from public.follows f join public.profiles p on p.id = case when kind = 'followers' then f.member else f.target end
  where auth.uid() is not null and case when kind = 'followers' then f.target else f.member end = who order by p.followers desc, p.handle limit 300
$$;
revoke execute on function public.people(text, uuid) from public, anon;
grant execute on function public.people(text, uuid) to authenticated;
