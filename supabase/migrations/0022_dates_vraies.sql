-- Comptes animés par 10-10 : pas de photo de profil, pas de story, et des publications datées comme la montre sur la photo.
update public.profiles set avatar = null where id::text like '00000000-0000-4000-8000-1%';
delete from public.moments where author::text like '00000000-0000-4000-8000-1%';
update public.posts set caption = 'Wrist check', created_at = '2026-12-22 16:46+01' where photo = 'site/poignet-datejust.jpg';
-- La Polerouter affiche le 5, à 11 h 50 : elle paraît le 5 janvier, une seule fois.
delete from public.posts where photo = 'site/poignet-polerouter.jpg';
do $$ begin
  if not exists (select 1 from pg_available_extensions where name = 'pg_cron') then return; end if; -- absent de la base d'essai
  create extension if not exists pg_cron;
  perform cron.schedule('polerouter-5-janvier', '50 10 5 1 *', $j$
    insert into public.posts (author, photo, w, h, brand, model, caption)
      select id, 'site/poignet-polerouter.jpg', 1200, 1600, 'universal-geneve', 'Polerouter Date', 'Polerouter Date' from public.profiles
      where id = '00000000-0000-4000-8000-100000000007' and not exists (select 1 from public.posts where photo = 'site/poignet-polerouter.jpg');
    select cron.unschedule('polerouter-5-janvier'); $j$);
end $$;
