-- Un retrait dit la vérité : demandé, disponible tel jour, viré à la banque, arrivé. « Arrivé » ne s'écrit que quand Stripe le confirme.
alter table public.market_payouts add column moved_at timestamptz, add column due_on date, add column sent_on date, add column eta date, add column failed boolean not null default false, add column net int, add column checked_at timestamptz;
update public.market_payouts set moved_at = landed_at, landed_at = null where not test and landed_at is not null;

create or replace function public.stripe_job_done(j bigint, ref_ text, error_ text) returns void language plpgsql security definer set search_path = '' as $$
declare o uuid; p uuid;
begin
  update private.market_jobs set ref = ref_, error = left(error_, 300), done_at = case when error_ is null then now() end where id = j returning "order" into o;
  if error_ is null then select payout into p from public.market_orders where id = o;
    if p is not null and not exists (select 1 from public.market_orders x join private.market_jobs k on k."order" = x.id and k.kind = 'virer' where x.payout = p and k.done_at is null) then
      update public.market_payouts set moved_at = now() where id = p and moved_at is null; end if; end if;
end $$;
-- Les retraits dont on attend des nouvelles, relus toutes les trois heures pendant deux mois.
create function private.moves_due() returns setof public.market_payouts language sql stable security definer set search_path = '' as $$
  select * from public.market_payouts where not test and moved_at > now() - interval '60 days' and landed_at is null and not failed and (checked_at is null or checked_at < now() - interval '3 hours') order by checked_at nulls first limit 10 $$;
create function public.stripe_moves() returns jsonb language plpgsql security definer set search_path = '' as $$
declare r jsonb;
begin
  with d as (select id, seller from private.moves_due()), u as (update public.market_payouts p set checked_at = now() from d where p.id = d.id returning p.id)
  select coalesce(jsonb_agg(jsonb_build_object('id', d.id, 'account', a.account, 'ref', (select k.ref from private.market_jobs k join public.market_orders o on o.id = k."order" where o.payout = d.id and k.kind = 'virer' and k.ref is not null order by k.done_at desc limit 1))), '[]') into r
    from d join u on u.id = d.id join public.market_accounts a on a.seller = d.seller;
  return r;
end $$;
create function public.stripe_move_save(p uuid, due date, sent date, eta_ date, paid boolean, bad boolean) returns void language sql security definer set search_path = '' as $$
  update public.market_payouts m set due_on = coalesce(due, due_on), sent_on = coalesce(sent, sent_on), eta = coalesce(eta_, eta), landed_at = case when paid then coalesce(eta_::timestamptz, now()) end, failed = bad,
    net = (select case when count(*) = count(o.net) and bool_and(o.net_cur = m.currency) then sum(o.net)::int end from public.market_orders o where o.payout = m.id) where m.id = p $$;
revoke execute on function private.moves_due(), public.stripe_moves(), public.stripe_move_save(uuid, date, date, date, boolean, boolean), public.stripe_job_done(bigint, text, text) from public, anon, authenticated;
do $$ begin if exists (select 1 from pg_roles where rolname = 'service_role') then grant execute on function public.stripe_moves(), public.stripe_move_save(uuid, date, date, date, boolean, boolean), public.stripe_job_done(bigint, text, text) to service_role; end if; end $$;
do $do$
declare d text := pg_get_functiondef('private.stripe_wake()'::regprocedure); a text := 'where done_at is null and next_at <= now()) and not exists';
begin if strpos(d, a) = 0 then raise exception 'stripe_wake : repère introuvable'; end if; execute replace(d, a, 'where done_at is null and next_at <= now()) and not exists (select 1 from private.moves_due()) and not exists'); end $do$;
notify pgrst, 'reload schema';
