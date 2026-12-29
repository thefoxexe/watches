-- L'ordre de la collection, choisi par son propriétaire et vu de tous : par prestige, récentes, par marque, par année, ou à la main.
alter table public.profiles add column shelf text not null default 'prestige' check (shelf in ('prestige', 'recent', 'brand', 'year', 'mine'));
grant update (shelf) on public.profiles to authenticated;
alter table public.watches add column rank smallint not null default 0; -- 0 : pas encore rangée, donc en tête

-- Range d'un coup ses propres montres, dans l'ordre reçu. Celles des autres ne bougent pas.
create function private.order_watches(list uuid[]) returns void language sql security definer set search_path = '' as $$
  update public.watches w set rank = x.n from unnest(list[1:200]) with ordinality x(id, n) where w.id = x.id and w.owner = auth.uid();
  update public.profiles set shelf = 'mine' where id = auth.uid();
$$;
create function public.order_watches(list uuid[]) returns void language sql security invoker set search_path = '' as $$ select private.order_watches(list) $$;
revoke execute on function private.order_watches(uuid[]) from public;
revoke execute on function public.order_watches(uuid[]) from public, anon;
grant execute on function private.order_watches(uuid[]), public.order_watches(uuid[]) to authenticated;
notify pgrst, 'reload schema';
