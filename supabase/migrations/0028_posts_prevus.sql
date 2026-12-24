-- Comptes animés par 10-10 : une publication datée du cadran, deux autres prévues. Heure suisse ; pg_cron compte en temps universel.
insert into public.posts (author, photo, w, h, brand, model, caption, created_at)
  select id, 'site/poignet-orient.jpg', 1024, 1365, 'orient', 'Bambino', '', '2026-12-23 08:38+01' from public.profiles where id = '00000000-0000-4000-8000-100000000001';
do $$ begin
  if not exists (select 1 from pg_extension where extname = 'pg_cron') then return; end if; -- absent de la base d'essai
  perform cron.schedule('seamaster-24-decembre', '10 21 24 12 *', $j$
    insert into public.posts (author, photo, w, h, brand, model) select id, 'site/poignet-seamaster-cuir.jpg', 980, 980, 'omega', 'Seamaster' from public.profiles
      where id = '00000000-0000-4000-8000-100000000006' and not exists (select 1 from public.posts where photo = 'site/poignet-seamaster-cuir.jpg');
    select cron.unschedule('seamaster-24-decembre'); $j$);
  perform cron.schedule('seamaster-16-janvier', '22 7 16 1 *', $j$
    insert into public.posts (author, photo, w, h, brand, model) select id, 'site/poignet-seamaster-acier.jpg', 1024, 1024, 'omega', 'Seamaster' from public.profiles
      where id = '00000000-0000-4000-8000-100000000004' and not exists (select 1 from public.posts where photo = 'site/poignet-seamaster-acier.jpg');
    select cron.unschedule('seamaster-16-janvier'); $j$);
end $$;
