-- Les publications sont publiques ; la collection, au choix de son propriétaire.
alter table public.profiles add column closed boolean not null default false; -- vrai : lui seul voit sa collection
grant update (closed) on public.profiles to authenticated;
drop policy lire on public.watches;
create policy lire on public.watches for select using (owner = (select auth.uid()) or not exists (select 1 from public.profiles p where p.id = owner and p.closed));

-- Retrouver les membres qui ont la même montre : référence sans espaces, points ni tirets.
alter table public.watches add column key text generated always as (lower(regexp_replace(ref, '[^a-zA-Z0-9]', '', 'g'))) stored;
create index on public.watches (brand, key);
create index on public.watches (brand, lower(model));

-- Retirer un abonné de sa liste.
create function public.drop_follower(who uuid) returns void language sql security definer set search_path = '' as $$ delete from public.follows where member = who and target = auth.uid() $$;
revoke execute on function public.drop_follower(uuid) from public, anon;
grant execute on function public.drop_follower(uuid) to authenticated;
