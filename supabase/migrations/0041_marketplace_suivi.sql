-- L'envoi : le vendeur peut joindre la photo du reçu, et corriger le numéro tant que le colis est en route.
alter table public.market_orders add column receipt text not null default '' check (char_length(receipt) <= 200);
drop function public.market_ship(uuid, text, text);
create function public.market_ship(o uuid, by_ text, no_ text, pic text default '') returns void language plpgsql security definer set search_path = '' as $$
declare x public.market_orders := private.market_order(o, 'seller', 'payee', 'envoyee'); p text := coalesce(pic, '');
begin
  if coalesce(btrim(by_), '') = '' or char_length(coalesce(btrim(no_), '')) < 4 then raise exception 'marche_suivi'; end if;
  if p <> '' and (p not like auth.uid()::text || '/' || x.chat::text || '/%' or p !~ '^[0-9a-f/-]+\.jpg$') then raise exception 'marche_etat'; end if;
  update public.market_orders set carrier = btrim(by_), track = btrim(no_), receipt = case when p = '' then receipt else p end where id = o;
  if x.status = 'envoyee' then return; end if; -- une simple correction : ni le délai ni l'alerte ne repartent
  update public.market_orders set status = 'envoyee', shipped_at = now(), confirm_by = now() + make_interval(days => (select confirm_days from public.market_settings)) where id = o;
  perform private.market_fact(x.chat, 'envoye'); perform private.market_tell(x.buyer, x.seller, 'm_envoi', x.chat, o);
end $$;
revoke execute on function public.market_ship(uuid, text, text, text) from public, anon; grant execute on function public.market_ship(uuid, text, text, text) to authenticated;

-- L'argent du vendeur : bloqué pendant la vente, disponible ensuite, et c'est lui qui le vire.
create table public.market_payouts (
  id uuid primary key default gen_random_uuid(), seller uuid references public.profiles on delete set null, amount int not null check (amount > 0),
  currency text not null check (currency in ('EUR', 'CHF', 'GBP', 'USD')), test boolean not null, created_at timestamptz not null default now(), landed_at timestamptz
);
create index on public.market_payouts (seller, created_at desc);
alter table public.market_payouts enable row level security; revoke all on public.market_payouts from anon, authenticated; grant select on public.market_payouts to authenticated;
create policy lire on public.market_payouts for select to authenticated using (seller = (select auth.uid()));
alter table public.market_orders add column payout uuid references public.market_payouts on delete set null;
create index on public.market_orders (payout);

create function public.market_wallet() returns table (currency text, held bigint, free bigint, sales bigint) language sql stable security definer set search_path = '' as $$
  select o.currency, coalesce(sum(o.price) filter (where o.status in ('payee', 'envoyee', 'litige')), 0), coalesce(sum(o.price) filter (where o.status = 'terminee' and o.payout is null), 0), count(*) filter (where o.status in ('payee', 'envoyee', 'litige'))
  from public.market_orders o where o.seller = auth.uid() and o.test = private.market_test() and o.status in ('payee', 'envoyee', 'litige', 'terminee') group by o.currency order by o.currency $$;
-- Où virer. On ne garde que la fin de l'IBAN, pour l'afficher ; le vrai numéro sera saisi chez Stripe, jamais chez nous.
create table public.market_banks (seller uuid primary key references public.profiles on delete cascade, name text not null check (char_length(name) between 2 and 80), last4 text not null check (last4 ~ '^[0-9A-Z]{4}$'), test boolean not null, updated_at timestamptz not null default now());
alter table public.market_banks enable row level security; revoke all on public.market_banks from anon, authenticated; grant select on public.market_banks to authenticated;
create policy lire on public.market_banks for select to authenticated using (seller = (select auth.uid()));
create function public.market_bank(who text, last text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.market_test() then raise exception 'marche_etat'; end if;
  insert into public.market_banks (seller, name, last4, test) values (private.market_need(), btrim(who), upper(last), true) on conflict (seller) do update set name = excluded.name, last4 = excluded.last4, test = true, updated_at = now();
exception when check_violation or not_null_violation then raise exception 'marche_banque';
end $$;
create function public.market_payout(cur text) returns uuid language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); ids uuid[]; n bigint; p uuid; t boolean := private.market_test();
begin
  if me is null then raise exception 'marche_ferme'; end if;
  if not exists (select 1 from public.market_banks b where b.seller = me and b.test = t) then raise exception 'marche_banque'; end if;
  select array_agg(x.id), sum(x.price) into ids, n from (select o.id, o.price from public.market_orders o where o.seller = me and o.currency = cur and o.test = t and o.status = 'terminee' and o.payout is null for update) x;
  if n is null then raise exception 'marche_etat'; end if;
  insert into public.market_payouts (seller, amount, currency, test) values (me, n, cur, t) returning id into p;
  update public.market_orders set payout = p where id = any (ids);
  if not t then insert into private.market_jobs ("order", kind, amount) select o.id, 'virer', o.price from public.market_orders o where o.id = any (ids) on conflict do nothing; end if;
  return p;
end $$;
-- En simulation seulement : le virement arrive à la banque.
create function public.market_land(p uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.market_test() then raise exception 'marche_etat'; end if;
  update public.market_payouts set landed_at = now() where id = p and seller = auth.uid() and test and landed_at is null; if not found then raise exception 'marche_etat'; end if;
end $$;
revoke execute on function public.market_wallet(), public.market_bank(text, text), public.market_payout(text), public.market_land(uuid) from public, anon; grant execute on function public.market_wallet(), public.market_bank(text, text), public.market_payout(text), public.market_land(uuid) to authenticated;
-- Un compte ne s'efface pas non plus avec de l'argent à virer.
create or replace function private.market_hold() returns trigger language plpgsql security definer set search_path = '' as $$
begin if exists (select 1 from public.market_orders where (old.id in (buyer, seller) and status in ('payee', 'envoyee', 'litige')) or (old.id = seller and status = 'terminee' and payout is null and not test)) then raise exception 'marche_en_cours'; end if; return old; end $$;
do $$ declare s text; a text[][] := array[
  ['private.market_end(uuid,boolean,uuid)', 'if not x.test then insert into private.market_jobs ("order", kind, amount) values (o, case when back then ''rembourser'' else ''virer'' end, case when back then x.total else x.price end)', 'if back and not x.test then insert into private.market_jobs ("order", kind, amount) values (o, ''rembourser'', x.total)'],
  ['public.market_reset()', 'delete from public.market_orders where test;', 'delete from public.market_orders where test; delete from public.market_payouts where test; delete from public.market_banks where test;'],
  ['public.market_access()', '''todo'', (select', '''unread_s'', (select count(*) from public.market_chats c where c.seller = auth.uid() and exists (select 1 from public.market_messages m where m.chat = c.id and m.author is distinct from auth.uid() and m.created_at > c.seller_seen)), ''todo_s'', (select count(*) from public.market_orders o where o.seller = auth.uid() and o.status = ''payee''), ''todo'', (select']];
begin
  for i in 1 .. 3 loop s := pg_get_functiondef(a[i][1]::regprocedure); if position(a[i][2] in s) = 0 then raise exception 'texte introuvable : %', a[i][1]; end if; execute replace(s, a[i][2], a[i][3]); end loop;
end $$;
