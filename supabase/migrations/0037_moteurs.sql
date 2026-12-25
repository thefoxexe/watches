-- Chacun décide si son profil et ses photos peuvent apparaître dans Google et les autres moteurs. Un compte privé n'y figure jamais.
alter table public.profiles add column findable boolean not null default true;
grant update (findable) on public.profiles to authenticated;
