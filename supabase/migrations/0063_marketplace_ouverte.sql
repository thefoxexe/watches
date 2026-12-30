-- La marketplace s'ouvre à tous : annonces, chat et offres tout de suite. La carte s'active à part, une fois la clé Stripe posée.
alter table public.market_settings add column cards boolean not null default false, add constraint carte_vraie check (not cards or pay = 'stripe');

-- Le compte Stripe d'un vendeur : on ne garde que son numéro et ce qu'il a le droit de faire. Identité et IBAN restent chez Stripe.
create table public.market_accounts (
  seller uuid primary key references public.profiles on delete cascade, account text not null unique check (account ~ '^acct_[A-Za-z0-9]+$'),
  country text not null check (country ~ '^[A-Z]{2}$'), sent boolean not null default false, ready boolean not null default false, bank text not null default '' check (char_length(bank) <= 4), updated_at timestamptz not null default now()
);
alter table public.market_accounts enable row level security; revoke all on public.market_accounts from anon, authenticated; grant select on public.market_accounts to authenticated;
create policy lire on public.market_accounts for select to authenticated using (seller = (select auth.uid()));

-- « net » : ce que le vendeur touchera vraiment, frais de carte déduits, dans la monnaie où Stripe a encaissé.
alter table public.market_orders add column session text, add column charge text, add column net int check (net > 0), add column net_cur text check (net_cur ~ '^[A-Z]{3}$'), add column contested boolean not null default false;
alter table private.market_jobs add column tries int not null default 0, add column next_at timestamptz not null default now(), add column ref text, add column error text;
create index on private.market_jobs (next_at) where done_at is null;

create function private.market_card(who uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select s.pay = 'essai' or (s.cards and exists (select 1 from public.market_accounts a where a.seller = who and a.ready)) from public.market_settings s $$;

create or replace function public.market_access() returns jsonb language sql stable security definer set search_path = '' as $$
  select case when not private.market_in() then jsonb_build_object('in', false) else jsonb_build_object('in', true, 'phase', s.phase, 'test', s.pay = 'essai', 'cards', s.cards or s.pay = 'essai', 'ready', auth.uid() is not null and private.market_card(auth.uid()),
    'fee', case when auth.uid() is null then s.fee else private.market_fee(auth.uid()) end, 'done', case when auth.uid() is null then 0 else private.market_done(auth.uid()) end, 'ship_days', s.ship_days, 'confirm_days', s.confirm_days,
    'unread', (select count(*) from public.market_chats c join public.listings l on l.id = c.listing and l.test = (s.pay = 'essai') where (c.buyer = auth.uid() or c.seller = auth.uid()) and exists (select 1 from public.market_messages m where m.chat = c.id and m.author is distinct from auth.uid() and m.created_at > case when c.buyer = auth.uid() then c.buyer_seen else c.seller_seen end)),
    'unread_s', (select count(*) from public.market_chats c join public.listings l on l.id = c.listing and l.test = (s.pay = 'essai') where c.seller = auth.uid() and exists (select 1 from public.market_messages m where m.chat = c.id and m.author is distinct from auth.uid() and m.created_at > c.seller_seen)),
    'todo_s', (select count(*) from public.market_orders o where o.seller = auth.uid() and o.status = 'payee' and o.test = (s.pay = 'essai')),
    'todo', (select count(*) from public.market_orders o where o.test = (s.pay = 'essai') and ((o.buyer = auth.uid() and o.status in ('a_payer', 'envoyee')) or (o.seller = auth.uid() and o.status = 'payee')))) end from public.market_settings s $$;
create or replace function public.market_seller(who uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select case when private.market_in() then jsonb_build_object('sold', (select count(*) from public.market_orders where seller = who and status = 'terminee' and test = private.market_test()), 'bought', (select count(*) from public.market_orders where buyer = who and status = 'terminee' and test = private.market_test()),
    'watches', (select count(*) from public.watches w join public.profiles p on p.id = w.owner where w.owner = who and not p.closed and private.sees(who)), 'since', (select created_at from public.profiles where id = who), 'card', private.market_card(who)) end $$;

-- Pas de commande si la carte n'est pas active, ou si le vendeur ne peut pas encore être payé.
do $$ declare s text := pg_get_functiondef('public.market_buy(uuid,jsonb)'::regprocedure); a text := 'if x.status <> ''active'''; begin
  if position(a in s) = 0 then raise exception 'market_buy : repère introuvable'; end if;
  execute replace(s, a, 'if not private.market_card(x.seller) then raise exception ''marche_carte''; end if; ' || a); end $$;

-- Un paiement contesté auprès de la banque ne part jamais chez le vendeur, et ne se rembourse pas deux fois.
do $$ declare s text := pg_get_functiondef('private.market_end(uuid,boolean,uuid)'::regprocedure); a text := 'update public.market_orders set status = case when back'; b text := 'if back and not x.test then'; begin
  if position(a in s) = 0 or position(b in s) = 0 then raise exception 'market_end : repère introuvable'; end if;
  s := replace(s, a, 'if x.contested and not back then raise exception ''marche_conteste''; end if; ' || a); execute replace(s, b, 'if back and not x.test and not x.contested then'); end $$;

-- Ce que la fonction « stripe » a le droit de faire, et elle seule. ---------------------------------
create function public.stripe_order(o uuid, who uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', x.id, 'title', x.title, 'photo', x.photo, 'price', x.price, 'fee', x.fee, 'total', x.total, 'currency', x.currency, 'status', x.status, 'session', x.session, 'open', x.status = 'a_payer' and x.pay_by > now(),
    'card', private.market_card(x.seller)) from public.market_orders x where x.id = o and x.buyer = who and not x.test $$;
-- La page de paiement de Stripe vit au moins trente minutes : la réservation dure autant qu'elle.
create function public.stripe_session(o uuid, s text, until_ timestamptz) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if s is null then update public.market_orders set session = null where id = o and pay_ref is null and not test; return found; end if; -- page expirée sans paiement
  update public.market_orders set session = s, pay_by = least(until_, now() + interval '40 minutes') where id = o and status = 'a_payer' and pay_by > now() and not test; return found;
end $$;
-- Les pages de paiement ouvertes dont on n'a pas de nouvelles : on va les demander, même si Stripe n'a pas su nous prévenir.
create function public.stripe_pending() returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'session', x.session)), '[]') from (select id, session from public.market_orders where session is not null and pay_ref is null and not test and created_at > now() - interval '2 days' order by created_at limit 30) x $$;
create function public.stripe_paid(o uuid, pi text, ch text, sum_ int, cur text, n int, n_cur text) returns boolean language plpgsql security definer set search_path = '' as $$
declare x public.market_orders;
begin
  select * into x from public.market_orders where id = o and not test for update;
  if x.id is null or x.total <> sum_ or x.currency <> upper(cur) then raise exception 'montant inattendu pour %', o; end if;
  if x.pay_ref is not null then update public.market_orders set charge = coalesce(charge, ch), net = coalesce(net, n), net_cur = coalesce(net_cur, upper(n_cur)) where id = o and pay_ref = pi; return false; end if;
  update public.market_orders set charge = ch, net = n, net_cur = upper(n_cur) where id = o; return private.market_paid(o, pi);
end $$;
create function public.stripe_account(who uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('handle', p.handle, 'team', exists (select 1 from private.team t where t.member = who), 'account', a.account, 'country', a.country, 'sent', coalesce(a.sent, false), 'ready', coalesce(a.ready, false)) from public.profiles p left join public.market_accounts a on a.seller = p.id where p.id = who $$;
create function public.stripe_account_save(who uuid, acct text, land text, sent_ boolean, ready_ boolean, bank_ text) returns void language sql security definer set search_path = '' as $$
  insert into public.market_accounts (seller, account, country, sent, ready, bank) values (who, acct, land, sent_, ready_, coalesce(bank_, ''))
  on conflict (seller) do update set account = excluded.account, country = excluded.country, sent = excluded.sent, ready = excluded.ready, bank = excluded.bank, updated_at = now() $$;
create function public.stripe_net(o uuid, n int, cur text) returns void language sql security definer set search_path = '' as $$ update public.market_orders set net = n, net_cur = upper(cur) where id = o $$;
-- Les virements et remboursements à faire. Un échec revient plus tard, de plus en plus espacé.
create function public.stripe_jobs() returns jsonb language plpgsql security definer set search_path = '' as $$
declare r jsonb;
begin
  with due as (select j.id from private.market_jobs j where j.done_at is null and j.next_at <= now() order by j.id limit 20 for update skip locked),
    took as (update private.market_jobs j set tries = j.tries + 1, next_at = now() + least(interval '1 day', interval '2 minutes' * power(2, least(j.tries, 10))) from due where j.id = due.id returning j.*)
  select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'kind', t.kind, 'amount', t.amount, 'order', o.id, 'title', o.title, 'pi', o.pay_ref, 'price', o.price, 'total', o.total, 'contested', o.contested, 'account', a.account)), '[]') into r
    from took t join public.market_orders o on o.id = t."order" left join public.market_accounts a on a.seller = o.seller;
  return r;
end $$;
create function public.stripe_job_done(j bigint, ref_ text, error_ text) returns void language plpgsql security definer set search_path = '' as $$
declare o uuid; p uuid;
begin
  update private.market_jobs set ref = ref_, error = left(error_, 300), done_at = case when error_ is null then now() end where id = j returning "order" into o;
  if error_ is null then select payout into p from public.market_orders where id = o;
    if p is not null and not exists (select 1 from public.market_orders x join private.market_jobs k on k."order" = x.id and k.kind = 'virer' where x.payout = p and k.done_at is null) then update public.market_payouts set landed_at = now() where id = p and landed_at is null; end if; end if;
end $$;
-- La banque de l'acheteur conteste : la vente se fige. Elle lui donne tort : la vente reprend.
create function public.stripe_contest(pi text, on_ boolean) returns void language plpgsql security definer set search_path = '' as $$
declare x public.market_orders;
begin
  select * into x from public.market_orders where pay_ref = pi for update; if x.id is null then return; end if;
  update public.market_orders set contested = on_, status = case when on_ and status in ('payee', 'envoyee') or (on_ and status = 'terminee' and payout is null) then 'litige' else status end, disputed_at = coalesce(disputed_at, case when on_ then now() end), why = case when on_ and why = '' then 'Paiement contesté auprès de la banque.' else why end where id = x.id;
  -- Remboursement décidé pendant la contestation, puis la banque a rendu l'argent : on rembourse pour de bon.
  if not on_ and x.contested and x.status = 'remboursee' then insert into private.market_jobs ("order", kind, amount) values (x.id, 'rembourser', x.total) on conflict do nothing; end if;
  if on_ and not x.contested then insert into public.notifications (member, actor, kind, "order") select t.member, coalesce(x.buyer, x.seller, t.member), 'm_juge', x.id from private.team t; end if;
end $$;
create function public.stripe_cards(on_ boolean) returns void language sql security definer set search_path = '' as $$ update public.market_settings set cards = on_ where one and (not on_ or pay = 'stripe') $$;

-- L'argent des vendeurs qui dort chez Stripe, à ne jamais retirer soi-même, et ce qui coince.
create function public.market_books() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_team() then raise exception 'interdit' using errcode = '42501'; end if;
  return jsonb_build_object('held', (select coalesce(jsonb_agg(jsonb_build_object('currency', c, 'sum', s)), '[]') from (select o.currency c, sum(o.price)::bigint s from public.market_orders o where not o.test and (o.status in ('payee', 'envoyee', 'litige') or (o.status = 'terminee' and not exists (select 1 from private.market_jobs j where j."order" = o.id and j.kind = 'virer' and j.done_at is not null))) group by 1) x),
    'earned', (select coalesce(jsonb_agg(jsonb_build_object('currency', c, 'sum', s)), '[]') from (select o.currency c, sum(o.fee)::bigint s from public.market_orders o where not o.test and o.status = 'terminee' group by 1) x),
    'stuck', (select coalesce(jsonb_agg(jsonb_build_object('order', j."order", 'kind', j.kind, 'error', j.error) order by j.id), '[]') from private.market_jobs j where j.done_at is null and j.tries > 0),
    'sellers', (select count(*) from public.market_accounts where ready), 'mine', coalesce((select ready from public.market_accounts where seller = auth.uid()), false));
end $$;

-- Retirer : vers le compte Stripe du vendeur. Et tout seul après deux semaines, pour ne garder l'argent de personne.
create function private.market_pay_out(me uuid, cur text) returns uuid language plpgsql security definer set search_path = '' as $$
declare ids uuid[]; n bigint; p uuid; t boolean := private.market_test();
begin
  if not (case when t then exists (select 1 from public.market_banks b where b.seller = me and b.test) else exists (select 1 from public.market_accounts a where a.seller = me and a.ready) end) then raise exception 'marche_banque'; end if;
  select array_agg(x.id), sum(x.price) into ids, n from (select o.id, o.price from public.market_orders o where o.seller = me and o.currency = cur and o.test = t and o.status = 'terminee' and o.payout is null and not o.contested for update) x;
  if n is null then raise exception 'marche_etat'; end if;
  insert into public.market_payouts (seller, amount, currency, test) values (me, n, cur, t) returning id into p;
  update public.market_orders set payout = p where id = any (ids);
  if not t then insert into private.market_jobs ("order", kind, amount) select o.id, 'virer', o.price from public.market_orders o where o.id = any (ids) on conflict do nothing; end if;
  return p;
end $$;
create or replace function public.market_payout(cur text) returns uuid language plpgsql security definer set search_path = '' as $$
begin if auth.uid() is null then raise exception 'marche_ferme'; end if; return private.market_pay_out(auth.uid(), cur); end $$;
create function private.market_sweep() returns void language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  if private.market_test() then return; end if;
  for r in select o.seller, o.currency from public.market_orders o join public.market_accounts a on a.seller = o.seller and a.ready where not o.test and o.status = 'terminee' and o.payout is null and not o.contested group by 1, 2 having min(o.done_at) < now() - interval '14 days' loop
    begin perform private.market_pay_out(r.seller, r.currency); exception when others then raise warning 'virement automatique % : %', r.seller, sqlerrm; end;
  end loop;
end $$;
-- Réveille la fonction « stripe » quand il y a de l'argent à bouger.
create function private.stripe_wake() returns void language plpgsql security definer set search_path = '' as $$
declare k record;
begin
  perform private.market_sweep();
  if not exists (select 1 from private.market_jobs where done_at is null and next_at <= now()) and not exists (select 1 from public.market_orders where session is not null and pay_ref is null and not test and created_at > now() - interval '2 days') then return; end if;
  select url, secret into k from private.push_keys where url is not null limit 1; if k.url is null then return; end if;
  execute 'select net.http_post(url := $1, body := $2, headers := $3, timeout_milliseconds := 60000)' using replace(k.url, '/push', '/stripe'), '{"act":"run"}'::jsonb, jsonb_build_object('content-type', 'application/json');
end $$;
do $$ begin if exists (select 1 from pg_extension where extname = 'pg_cron') then perform cron.schedule('stripe', '* * * * *', 'select private.stripe_wake()'); end if; end $$;

revoke execute on function private.market_card(uuid), private.market_pay_out(uuid, text), private.market_sweep(), private.stripe_wake(), public.market_books(),
  public.stripe_order(uuid, uuid), public.stripe_session(uuid, text, timestamptz), public.stripe_pending(), public.stripe_paid(uuid, text, text, int, text, int, text), public.stripe_account(uuid), public.stripe_account_save(uuid, text, text, boolean, boolean, text), public.stripe_jobs(), public.stripe_net(uuid, int, text), public.stripe_job_done(bigint, text, text), public.stripe_contest(text, boolean), public.stripe_cards(boolean) from public, anon, authenticated;
grant execute on function public.market_books() to authenticated;
do $$ begin if exists (select 1 from pg_roles where rolname = 'service_role') then
  grant execute on function public.stripe_order(uuid, uuid), public.stripe_session(uuid, text, timestamptz), public.stripe_pending(), public.stripe_paid(uuid, text, text, int, text, int, text), public.stripe_account(uuid), public.stripe_account_save(uuid, text, text, boolean, boolean, text), public.stripe_jobs(), public.stripe_net(uuid, int, text), public.stripe_job_done(bigint, text, text), public.stripe_contest(text, boolean), public.stripe_cards(boolean) to service_role; end if; end $$;
notify pgrst, 'reload schema';
