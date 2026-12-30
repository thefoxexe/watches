-- Un concours : poster sa montre donne une chance, chaque ami venu qui poste aussi en donne une de plus.
-- Rien n'est recopié : les participants se lisent dans les photos publiées. Une photo supprimée sort donc du tirage.
create table private.games (
  id text primary key, starts_at timestamptz, ends_at timestamptz check (ends_at > starts_at),
  winner uuid references public.profiles on delete set null, drawn_at timestamptz, among int, tickets int
);
insert into private.games (id) values ('casio-verte');
create table private.game_out (game text not null references private.games on delete cascade, member uuid not null references public.profiles on delete cascade, primary key (game, member));
-- A tagué un ami sous la vidéo : l'équipe le constate, et ça donne une chance, une fois.
create table private.game_tag (game text not null references private.games on delete cascade, member uuid not null references public.profiles on delete cascade, primary key (game, member));
create table private.invited (member uuid primary key references public.profiles on delete cascade, by uuid not null references public.profiles on delete cascade, created_at timestamptz not null default now(), check (member <> by));
create index on private.invited (by);
alter table private.games enable row level security; alter table private.game_out enable row level security; alter table private.game_tag enable row level security; alter table private.invited enable row level security;

-- « Je viens de la part de… » : dans les deux jours qui suivent l'inscription, une seule fois, et jamais l'un pour l'autre.
create function public.came_from(h text) returns boolean language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); b uuid;
begin
  select id into b from public.profiles where handle = lower(h);
  if me is null or b is null or b = me or not exists (select 1 from public.profiles where id = me and created_at > now() - interval '2 days')
    or exists (select 1 from private.invited where member = b and by = me) then return false; end if;
  insert into private.invited (member, by) values (me, b) on conflict do nothing; return found;
end $$;

-- Les participants. Ni les comptes 10-10, ni l'équipe, ni les personnes écartées. Cinq amis au plus, venus pendant le concours.
create function private.players(g text) returns table (member uuid, post uuid, at timestamptz, friends int, tag int) language sql stable security definer set search_path = '' as $$
  with x as (select * from private.games where id = g and starts_at is not null),
  p as (select distinct on (o.author) o.author, o.id, o.created_at from public.posts o, x where o.created_at >= x.starts_at and o.created_at < x.ends_at
    and not private.ours(o.author) and not exists (select 1 from private.team t where t.member = o.author) and not exists (select 1 from private.game_out e where e.game = g and e.member = o.author) order by o.author, o.created_at)
  select p.author, p.id, p.created_at, least(5, (select count(*) from private.invited i join p f on f.author = i.member join public.profiles r on r.id = i.member, x where i.by = p.author and r.created_at >= x.starts_at))::int, (select count(*) from private.game_tag t where t.game = g and t.member = p.author)::int from p
$$;

-- Ce que tout le monde peut lire. Avant le départ : rien, sauf pour l'équipe. Les comptes privés comptent, sans être montrés.
create function public.game(g text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare x private.games; me uuid := auth.uid(); boss boolean := coalesce(private.is_team(), false); n int; mine jsonb; faces jsonb; w jsonb;
begin
  select * into x from private.games where id = g; if not found or (x.starts_at is null and not boss) then return null; end if;
  select count(*) into n from private.players(g);
  select jsonb_build_object('post', post, 'friends', friends, 'tag', tag > 0) into mine from private.players(g) where member = me;
  select coalesce(jsonb_agg(jsonb_build_object('id', q.post, 'handle', q.handle, 'photo', q.photo) order by q.at desc), '[]') into faces from (
    select y.post, y.at, r.handle, o.photo from private.players(g) y join public.profiles r on r.id = y.member join public.posts o on o.id = y.post where private.sees(y.member) order by y.at desc limit 12) q;
  if x.drawn_at is not null then select jsonb_build_object('handle', handle) into w from public.profiles where id = x.winner; end if;
  return jsonb_build_object('state', case when x.starts_at is null then 'cache' when now() < x.ends_at then 'ouvert' when x.drawn_at is null then 'fini' else 'tire' end,
    'starts', x.starts_at, 'ends', x.ends_at, 'players', n, 'mine', mine, 'faces', faces, 'winner', w, 'among', x.among, 'tickets', x.tickets, 'boss', boss);
end $$;

create function private.boss() returns void language plpgsql stable security definer set search_path = '' as $$ begin if not coalesce(private.is_team(), false) then raise exception 'interdit' using errcode = '42501'; end if; end $$;
-- Pour l'équipe : lancer, suivre, écarter, tirer au sort.
create function public.game_start(g text, days int) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.boss(); if days not between 1 and 30 then raise exception 'duree'; end if;
  update private.games set starts_at = now(), ends_at = now() + make_interval(days => days) where id = g and starts_at is null;
end $$;
create function public.game_list(g text) returns table (id uuid, handle text, post uuid, at timestamptz, friends int, tag boolean, joined timestamptz, aside boolean, mail text) language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.boss();
  return query select r.id, r.handle, y.post, y.at, y.friends, y.tag > 0, r.created_at, false, case when x.winner = r.id then u.email::text end
      from private.players(g) y join public.profiles r on r.id = y.member join auth.users u on u.id = r.id cross join private.games x where x.id = g
    union all select r.id, r.handle, null, null, 0, false, r.created_at, true, null from private.game_out e join public.profiles r on r.id = e.member where e.game = g
    order by 8, 4 desc;
end $$;
create function public.game_out(g text, who uuid, yes boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.boss();
  if yes then insert into private.game_out values (g, who) on conflict do nothing; else delete from private.game_out e where e.game = g and e.member = who; end if;
end $$;
create function public.game_tag(g text, who uuid, yes boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.boss();
  if yes then insert into private.game_tag values (g, who) on conflict do nothing; else delete from private.game_tag e where e.game = g and e.member = who; end if;
end $$;
-- Le tirage : chaque chance pèse le même poids. Refaire le tirage écarte d'abord le premier gagnant (sans réponse, par exemple).
create function public.game_draw(g text, again boolean default false) returns text language plpgsql security definer set search_path = '' as $$
declare x private.games; w uuid; n int; t int;
begin
  perform private.boss(); select * into x from private.games where id = g for update;
  if x.ends_at is null or now() < x.ends_at then raise exception 'pas_fini'; end if;
  if x.drawn_at is not null then
    if not again then raise exception 'deja_tire'; end if;
    if x.winner is not null then insert into private.game_out values (g, x.winner) on conflict do nothing; end if;
  end if;
  select count(*), coalesce(sum(1 + friends + tag), 0) into n, t from private.players(g); if n = 0 then raise exception 'personne'; end if;
  select member into w from private.players(g) order by -ln(1 - random()) / (1 + friends + tag) limit 1;
  update private.games set winner = w, drawn_at = now(), among = n, tickets = t where id = g;
  return (select handle from public.profiles where id = w);
end $$;

revoke execute on function private.players(text), private.boss(), public.came_from(text), public.game(text), public.game_start(text, int), public.game_list(text), public.game_out(text, uuid, boolean), public.game_tag(text, uuid, boolean), public.game_draw(text, boolean) from public;
revoke execute on function public.came_from(text), public.game_start(text, int), public.game_list(text), public.game_out(text, uuid, boolean), public.game_tag(text, uuid, boolean), public.game_draw(text, boolean) from anon;
grant execute on function public.game(text) to anon, authenticated;
grant execute on function public.came_from(text), public.game_start(text, int), public.game_list(text), public.game_out(text, uuid, boolean), public.game_tag(text, uuid, boolean), public.game_draw(text, boolean) to authenticated;
notify pgrst, 'reload schema';
