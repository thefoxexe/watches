-- Qui a aimé, qui a reposté : visible des membres, pour toute photo qu'ils peuvent voir.
create function public.reactions(kind text, what uuid) returns table (id uuid, handle text, name text, avatar text) language sql stable security definer set search_path = '' as $$
  select p.id, p.handle, p.name, p.avatar from (
    select member, created_at from public.likes where kind = 'likes' and post = what
    union all select member, created_at from public.reposts where kind = 'reposts' and post = what
  ) x join public.profiles p on p.id = x.member
  where auth.uid() is not null and exists (select 1 from public.posts o where o.id = what and private.sees(o.author))
    and (kind = 'likes' or private.sees(p.id))
    and not exists (select 1 from public.blocks b where (b.member = auth.uid() and b.target = p.id) or (b.member = p.id and b.target = auth.uid()))
  order by x.created_at desc limit 300
$$;
revoke execute on function public.reactions(text, uuid) from public, anon; grant execute on function public.reactions(text, uuid) to authenticated;

-- Le fil de tout le monde : une photo repostée y remonte, au nom de la dernière personne qui l'a repostée. Elle n'y est qu'une fois.
create function private.muted(who uuid) returns boolean language sql stable security definer set search_path = '' as $$ select exists (select 1 from public.blocks where member = auth.uid() and target = who) $$;
revoke execute on function private.muted(uuid) from public; grant execute on function private.muted(uuid) to anon, authenticated;
create function public.all_feed(before timestamptz, n int) returns table (post uuid, reposter uuid, at timestamptz) language sql stable security invoker set search_path = '' as $$
  select * from (
    select distinct on (x.post) x.post, x.reposter, x.at from (
      select p.id as post, null::uuid as reposter, p.created_at as at from public.posts p
      union all
      select r.post, r.member, r.created_at from public.reposts r where not private.muted(r.member)
    ) x order by x.post, x.at desc
  ) y where before is null or y.at < before order by y.at desc limit least(n, 60)
$$;
revoke execute on function public.all_feed(timestamptz, int) from public; grant execute on function public.all_feed(timestamptz, int) to anon, authenticated;
