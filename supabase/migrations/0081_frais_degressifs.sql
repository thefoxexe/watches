-- Frais de service dégressifs, par tranches comme un impôt : 5 % jusqu'à 2'000, 3 % de 2'000 à 10'000, 1,5 % au-dessus. Même calcul que `fee` dans src/lib/money.ts.
-- Les quatre monnaies acceptées valent à peu près autant : les paliers sont les mêmes dans chacune. Remplace les 2 % après dix ventes.
create function private.market_cut(cents bigint) returns int language sql immutable set search_path to '' as $$
  select round((least(cents, 200000) * 500 + greatest(least(cents, 1000000) - 200000, 0) * 300 + greatest(cents - 1000000, 0) * 150) / 10000.0)::int $$;
revoke execute on function private.market_cut(bigint) from public, anon, authenticated;
do $$ declare d text; begin
  d := pg_get_functiondef('public.market_buy(uuid, jsonb)'::regprocedure);
  if position('round(p * private.market_fee(me) / 10000.0)' in d) = 0 then raise exception 'market_buy a changé'; end if;
  execute replace(d, 'round(p * private.market_fee(me) / 10000.0)', 'private.market_cut(p)');
  d := pg_get_functiondef('public.market_access()'::regprocedure);
  if position('case when auth.uid() is null then s.fee else private.market_fee(auth.uid()) end' in d) = 0 then raise exception 'market_access a changé'; end if;
  execute replace(d, 'case when auth.uid() is null then s.fee else private.market_fee(auth.uid()) end', 's.fee');
end $$;
drop function private.market_fee(uuid);
