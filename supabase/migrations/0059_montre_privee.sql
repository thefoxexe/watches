-- Une montre peut rester privée dans une collection publique : la base ne la montre qu'à son propriétaire.
alter table public.watches add column secret boolean not null default false;
grant insert (secret), update (secret) on public.watches to authenticated;
alter policy lire on public.watches using (owner = (select auth.uid()) or private.flagged(id) or (not secret and private.sees(owner) and not exists (select 1 from public.profiles p where p.id = owner and p.closed)));
create or replace function public.market_seller(who uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select case when private.market_in() then jsonb_build_object('sold', (select count(*) from public.market_orders where seller = who and status = 'terminee' and test = private.market_test()), 'bought', (select count(*) from public.market_orders where buyer = who and status = 'terminee' and test = private.market_test()),
    'watches', (select count(*) from public.watches w join public.profiles p on p.id = w.owner where w.owner = who and not p.closed and not w.secret and private.sees(who)), 'since', (select created_at from public.profiles where id = who)) end $$;
