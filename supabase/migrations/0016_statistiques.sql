-- Les chiffres du site, pour l'équipe seule. Les comptes animés par 10-10 n'ont pas de connexion : ils ne sont jamais comptés.
create function private.stats() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare z constant text := 'Europe/Zurich'; today date := (now() at time zone 'Europe/Zurich')::date; out jsonb;
begin
  if not private.is_team() then raise exception 'interdit' using errcode = '42501'; end if;
  with real as materialized (select p.* from public.profiles p join auth.users u on u.id = p.id),
    px as materialized (select x.id, x.brand, x.created_at from public.posts x join real r on r.id = x.author),
    days as (select generate_series(today - 29, today, interval '1 day')::date d)
  select jsonb_build_object(
    'membres', (select count(*) from real),
    'jour', (select count(*) from real where (created_at at time zone z)::date = today),
    'semaine', (select count(*) from real where (created_at at time zone z)::date > today - 7),
    'actifs', (select count(distinct s.user_id) from auth.sessions s join real r on r.id = s.user_id where coalesce(s.refreshed_at at time zone 'UTC', s.created_at) > now() - interval '7 days'),
    'prives', (select count(*) from real where hidden),
    'posts', (select count(*) from px), 'posts_semaine', (select count(*) from px where (created_at at time zone z)::date > today - 7),
    'commentaires', (select count(*) from public.comments c join real r on r.id = c.author),
    'jaime', (select count(*) from public.likes l join real r on r.id = l.member),
    'reposts', (select count(*) from public.reposts l join real r on r.id = l.member),
    'sujets', (select count(*) from public.threads t join real r on r.id = t.author),
    'reponses', (select count(*) from public.replies t join real r on r.id = t.author),
    'montres', (select count(*) from public.watches w join real r on r.id = w.owner),
    'moments', (select count(*) from public.moments m join real r on r.id = m.author where m.created_at > now() - interval '24 hours'),
    'abonnements', (select count(*) from public.follows f join real r on r.id = f.member),
    'marche', (select count(*) from public.market_interest i join real r on r.id = i.member),
    'alertes', (select count(distinct s.member) from public.push_subs s join real r on r.id = s.member),
    'jours', (select jsonb_agg(jsonb_build_object('d', d, 'membres', (select count(*) from real where (created_at at time zone z)::date = d), 'posts', (select count(*) from px where (created_at at time zone z)::date = d)) order by d) from days),
    'marques', (select coalesce(jsonb_agg(m), '[]') from (select b.name, count(*) n from (select brand from px where brand not in ('horlogerie', 'vintage', 'autres') union all select w.brand from public.watches w join real r on r.id = w.owner) x join public.brands b on b.slug = x.brand group by b.name order by n desc, b.name limit 8) m),
    'langues', (select coalesce(jsonb_agg(l), '[]') from (select coalesce(lang, '?') lang, count(*) n from real group by 1 order by n desc) l),
    'derniers', (select coalesce(jsonb_agg(l), '[]') from (select id, handle, name, avatar, posts, created_at from real order by created_at desc limit 12) l)
  ) into out;
  return out;
end $$;
revoke execute on function private.stats() from public, anon;
grant execute on function private.stats() to authenticated;
create function public.stats() returns jsonb language sql stable security invoker set search_path = '' as $$ select private.stats() $$;
revoke execute on function public.stats() from public, anon;
grant execute on function public.stats() to authenticated;
