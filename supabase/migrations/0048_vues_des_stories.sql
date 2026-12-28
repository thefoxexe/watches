-- Qui a regardé une story : une vue par membre, visible de son auteur seul (et de l'équipe pour ses propres comptes).
create table public.moment_views (
  moment uuid not null references public.moments on delete cascade,
  member uuid not null default auth.uid() references public.profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key (moment, member)
);
create index on public.moment_views (member);
alter table public.moment_views enable row level security;
revoke all on public.moment_views from anon, authenticated;
grant select, insert (moment) on public.moment_views to authenticated;
create policy lire on public.moment_views for select to authenticated using (exists (select 1 from public.moments m where m.id = moment and (m.author = (select auth.uid()) or ((select private.is_team()) and private.ours(m.author)))));
-- La sous-requête suit les règles des stories : on ne peut pas « voir » une story passée ou privée.
create policy ecrire on public.moment_views for insert to authenticated with check (member = (select auth.uid()) and exists (select 1 from public.moments m where m.id = moment and m.author <> (select auth.uid())));
create function public.saw(what uuid) returns void language sql security invoker set search_path = '' as $$ insert into public.moment_views (moment) values (what) on conflict do nothing $$;
revoke execute on function public.saw(uuid) from public, anon; grant execute on function public.saw(uuid) to authenticated;
notify pgrst, 'reload schema';
