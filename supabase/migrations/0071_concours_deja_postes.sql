-- Qui a déjà posté une montre participe d'office. Les amis invités comptent tous, quel que soit le jour de leur inscription.
-- « posted » : tous les comptes qui ont posté, ceux de l'équipe compris ; ce n'est pas le nombre de participants au tirage.
create or replace function private.players(g text) returns table (member uuid, post uuid, at timestamptz, friends int, tag int) language sql stable security definer set search_path = '' as $$
  with x as (select * from private.games where id = g and starts_at is not null),
  p as (select distinct on (o.author) o.author, o.id, o.created_at from public.posts o, x where o.created_at < x.ends_at
    and not private.ours(o.author) and not exists (select 1 from private.team t where t.member = o.author) and not exists (select 1 from private.game_out e where e.game = g and e.member = o.author) order by o.author, o.created_at)
  select p.author, p.id, p.created_at, least(10, (select count(*) from private.invited i join p f on f.author = i.member where i.by = p.author))::int, (select count(*) from private.game_tag t where t.game = g and t.member = p.author)::int from p
$$;

create or replace function public.game(g text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare x private.games; me uuid := auth.uid(); boss boolean := coalesce(private.is_team(), false); n int; mine jsonb; faces jsonb; w jsonb; came int := 0;
begin
  select * into x from private.games where id = g; if not found or (x.starts_at is null and not boss) then return null; end if;
  select count(*) into n from private.players(g);
  if me is not null then
    select jsonb_build_object('post', post, 'friends', friends, 'tag', tag > 0) into mine from private.players(g) where member = me;
    select count(*) into came from private.invited where by = me;
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('id', q.post, 'handle', q.handle, 'photo', q.photo) order by q.at desc), '[]') into faces from (
    select y.post, y.at, r.handle, o.photo from private.players(g) y join public.profiles r on r.id = y.member join public.posts o on o.id = y.post where private.sees(y.member) order by y.at desc limit 12) q;
  if x.drawn_at is not null then select jsonb_build_object('handle', handle) into w from public.profiles where id = x.winner; end if;
  return jsonb_build_object('state', case when x.starts_at is null then 'cache' when now() < x.ends_at then 'ouvert' when x.drawn_at is null then 'fini' else 'tire' end,
    'starts', x.starts_at, 'ends', x.ends_at, 'players', n, 'posted', (select count(distinct author) from public.posts), 'mine', mine, 'came', came, 'faces', faces, 'winner', w, 'among', x.among, 'tickets', x.tickets, 'boss', boss);
end $$;
notify pgrst, 'reload schema';
