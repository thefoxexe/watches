-- Le concours : un ami venu par le lien vaut trois chances (dix amis au plus), un tag en vaut une. Le lien sert dès l'inscription.
create or replace function private.players(g text) returns table (member uuid, post uuid, at timestamptz, friends int, tag int) language sql stable security definer set search_path = '' as $$
  with x as (select * from private.games where id = g and starts_at is not null),
  p as (select distinct on (o.author) o.author, o.id, o.created_at from public.posts o, x where o.created_at >= x.starts_at and o.created_at < x.ends_at
    and not private.ours(o.author) and not exists (select 1 from private.team t where t.member = o.author) and not exists (select 1 from private.game_out e where e.game = g and e.member = o.author) order by o.author, o.created_at)
  select p.author, p.id, p.created_at, least(10, (select count(*) from private.invited i join p f on f.author = i.member join public.profiles r on r.id = i.member, x where i.by = p.author and r.created_at >= x.starts_at))::int, (select count(*) from private.game_tag t where t.game = g and t.member = p.author)::int from p
$$;

-- En plus : combien d'amis se sont inscrits avec mon lien pendant le concours, qu'ils aient posté ou non.
create or replace function public.game(g text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare x private.games; me uuid := auth.uid(); boss boolean := coalesce(private.is_team(), false); n int; mine jsonb; faces jsonb; w jsonb; came int := 0;
begin
  select * into x from private.games where id = g; if not found or (x.starts_at is null and not boss) then return null; end if;
  select count(*) into n from private.players(g);
  if me is not null then
    select jsonb_build_object('post', post, 'friends', friends, 'tag', tag > 0) into mine from private.players(g) where member = me;
    select count(*) into came from private.invited i join public.profiles r on r.id = i.member where i.by = me and r.created_at >= x.starts_at;
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('id', q.post, 'handle', q.handle, 'photo', q.photo) order by q.at desc), '[]') into faces from (
    select y.post, y.at, r.handle, o.photo from private.players(g) y join public.profiles r on r.id = y.member join public.posts o on o.id = y.post where private.sees(y.member) order by y.at desc limit 12) q;
  if x.drawn_at is not null then select jsonb_build_object('handle', handle) into w from public.profiles where id = x.winner; end if;
  return jsonb_build_object('state', case when x.starts_at is null then 'cache' when now() < x.ends_at then 'ouvert' when x.drawn_at is null then 'fini' else 'tire' end,
    'starts', x.starts_at, 'ends', x.ends_at, 'players', n, 'mine', mine, 'came', came, 'faces', faces, 'winner', w, 'among', x.among, 'tickets', x.tickets, 'boss', boss);
end $$;

create or replace function public.game_draw(g text, again boolean default false) returns text language plpgsql security definer set search_path = '' as $$
declare x private.games; w uuid; n int; t int;
begin
  perform private.boss(); select * into x from private.games where id = g for update;
  if x.ends_at is null or now() < x.ends_at then raise exception 'pas_fini'; end if;
  if x.drawn_at is not null then
    if not again then raise exception 'deja_tire'; end if;
    if x.winner is not null then insert into private.game_out values (g, x.winner) on conflict do nothing; end if;
  end if;
  select count(*), coalesce(sum(1 + 3 * friends + tag), 0) into n, t from private.players(g); if n = 0 then raise exception 'personne'; end if;
  select member into w from private.players(g) order by -ln(1 - random()) / (1 + 3 * friends + tag) limit 1;
  update private.games set winner = w, drawn_at = now(), among = n, tickets = t where id = g;
  return (select handle from public.profiles where id = w);
end $$;
notify pgrst, 'reload schema';
