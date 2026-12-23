-- « What are you wearing? » : une photo prise sur le moment, visible 24 heures.
create table public.moments (
  id uuid primary key default gen_random_uuid(),
  author uuid not null default auth.uid() references public.profiles on delete cascade,
  photo text not null unique check (char_length(photo) <= 200),
  w int not null check (w between 100 and 6000), h int not null check (h between 100 and 6000),
  brand text references public.brands,
  model text not null default '' check (char_length(model) <= 60),
  line text not null default '' check (char_length(line) <= 120),
  created_at timestamptz not null default now()
);
create index on public.moments (created_at desc);
create index on public.moments (author, created_at desc);
create index on public.moments (brand);
alter table public.moments enable row level security;
revoke all on public.moments from anon, authenticated;
grant select on public.moments to anon, authenticated;
grant insert (photo, w, h, brand, model, line), delete on public.moments to authenticated;
-- Passé 24 heures, plus personne ne la lit, sauf son auteur (pour l'effacer) et l'équipe (signalements).
create policy lire on public.moments for select using (created_at > now() - interval '24 hours' or author = (select auth.uid()) or (select private.is_team()));
create policy ecrire on public.moments for insert to authenticated with check (author = (select auth.uid()) and photo like (select auth.uid())::text || '/%');
create policy effacer on public.moments for delete to authenticated using (author = (select auth.uid()) or (select private.is_team()));
create trigger r1 before insert on public.moments for each row execute function private.limit_rate('10', 'author');
alter table public.reports drop constraint reports_kind_check, add constraint reports_kind_check check (kind in ('posts', 'comments', 'threads', 'replies', 'profiles', 'watches', 'moments'));

-- Rangement privé : sans lien signé, pas de photo. Le lien n'est délivré que tant que la photo est visible.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('moments', 'moments', false, 4194304, array['image/jpeg']);
create policy "direct: deposer chez soi" on storage.objects for insert to authenticated with check (bucket_id = 'moments' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "direct: voir" on storage.objects for select to anon, authenticated using (bucket_id = 'moments' and ((storage.foldername(name))[1] = (select auth.uid())::text or (select private.is_team())
  or exists (select 1 from public.moments m where m.photo = objects.name and m.created_at > now() - interval '24 hours')));
create policy "direct: effacer" on storage.objects for delete to authenticated using (bucket_id = 'moments' and ((storage.foldername(name))[1] = (select auth.uid())::text or (select private.is_team())));
