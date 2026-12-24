insert into public.posts (author, photo, w, h, brand, model, caption)
  select id, 'site/poignet-jaeger.jpg', 1280, 1600, 'jaeger-lecoultre', '', '' from public.profiles where id = '00000000-0000-4000-8000-100000000003';
