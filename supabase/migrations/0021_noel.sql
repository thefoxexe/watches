-- Comptes animés par 10-10 : trois photos de poignet, en publication et en story, à la place des photos de catalogue ; moins d'abonnements croisés.
delete from public.posts where author::text like '00000000-0000-4000-8000-1%';
delete from public.follows f using public.profiles a, public.profiles b where a.id = f.member and b.id = f.target
  and a.id::text like '00000000-0000-4000-8000-1%' and b.id::text like '00000000-0000-4000-8000-1%'
  and (a.handle, b.handle) not in (('lucas-mottier', 'yannlegall'), ('samrochaz', 'yannlegall'), ('ninakellner', 'marcobernasca'), ('theo-marchand', 'marcobernasca'), ('elodie-girardet', 'lucas-mottier'), ('theo-marchand', 'lucas-mottier'), ('ninakellner', 'samrochaz'), ('yannlegall', 'ninakellner'), ('elodie-girardet', 'theo-marchand'));
insert into public.posts (author, photo, w, h, brand, model, caption, created_at)
select p.id, 'site/poignet-' || v.f || '.jpg', 1200, 1600, v.b, v.m, v.c, v.t::timestamptz from (values
  ('yannlegall', 'polerouter', 'universal-geneve', 'Polerouter Date', 'Universal Genève Polerouter Date', '2026-12-24 12:04+01'),
  ('samrochaz', 'datejust', 'rolex', 'Datejust', 'Christmas wrist check 🎄', '2026-12-24 16:12+01'),
  ('marcobernasca', 'seiko-5', 'seiko', '', '', '2026-12-24 16:41+01')) v(h, f, b, m, c, t) join public.profiles p on p.handle = v.h;
insert into public.moments (author, photo, w, h, brand, model, line, created_at)
select author, replace(photo, '.jpg', '-v.jpg'), 1080, 1920, brand, model, case when brand = 'rolex' then caption else '' end, created_at from public.posts where photo like 'site/poignet-%';
