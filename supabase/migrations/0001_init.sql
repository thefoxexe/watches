-- Montres possédées : visibles et modifiables par leur seul propriétaire.
create table public.owned_watches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  watch_id text,
  brand text not null check (char_length(brand) between 1 and 80),
  model text not null check (char_length(model) between 1 and 120),
  ref text not null default '' check (char_length(ref) <= 60),
  purchase_date date not null,
  purchase_price numeric(12, 2) not null check (purchase_price >= 0),
  paid jsonb check (jsonb_typeof(paid) = 'object'),
  photo text check (photo like 'data:image/jpeg;base64,%' and char_length(photo) <= 400000),
  valuations jsonb not null default '[]' check (jsonb_typeof(valuations) = 'array'),
  note text not null default '' check (char_length(note) <= 1000),
  created_at timestamptz not null default now()
);
create index on public.owned_watches (user_id);

create table public.favourites (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  watch_id text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, watch_id)
);

-- Relevés de prix : lisibles par tous, écrits seulement côté serveur (clé secrète).
create table public.watch_prices (
  watch_id text not null,
  date date not null,
  value numeric(12, 2) not null check (value > 0),
  source text not null,
  primary key (watch_id, date)
);

alter table public.owned_watches enable row level security;
alter table public.favourites enable row level security;
alter table public.watch_prices enable row level security;

create policy "own watches" on public.owned_watches for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own favourites" on public.favourites for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "prices are public" on public.watch_prices for select to anon, authenticated using (true);

revoke all on public.owned_watches, public.favourites, public.watch_prices from anon, authenticated;
grant select, insert, update, delete on public.owned_watches, public.favourites to authenticated;
grant select on public.watch_prices to anon, authenticated;
grant all on public.owned_watches, public.favourites, public.watch_prices to service_role;
