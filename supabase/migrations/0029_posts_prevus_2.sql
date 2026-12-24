-- Suite : la Panthère au 17 décembre, la Datejust le 24 à 22 h 32 (heure suisse).
insert into public.posts (author, photo, w, h, brand, model, caption, created_at)
  select id, 'site/poignet-panthere.jpg', 1600, 1280, 'cartier', 'Panthère', '', '2026-12-17 14:52+01' from public.profiles where id = '00000000-0000-4000-8000-100000000005';
do $$ begin
  if not exists (select 1 from pg_extension where extname = 'pg_cron') then return; end if; -- absent de la base d'essai
  perform cron.schedule('datejust-24-decembre', '32 21 24 12 *', $j$
    insert into public.posts (author, photo, w, h, brand, model) select id, 'site/poignet-datejust-24.jpg', 1600, 1563, 'rolex', 'Datejust' from public.profiles
      where id = '00000000-0000-4000-8000-100000000007' and not exists (select 1 from public.posts where photo = 'site/poignet-datejust-24.jpg');
    select cron.unschedule('datejust-24-decembre'); $j$);
end $$;
