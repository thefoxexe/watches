-- La marketplace s'ouvre toute seule le lundi 11 janvier 2027 à 10 h 10, heure suisse. La date sert une fois : refermée ensuite à la main, elle reste fermée.
alter table public.market_settings add column opens_at timestamptz;
update public.market_settings set opens_at = '2027-01-11 10:10:00 Europe/Zurich' where phase <> 'ouvert' and pay = 'stripe';
do $$ declare d text; e text; begin
  d := pg_get_functiondef('private.market_tick()'::regprocedure);
  e := replace(d, E'begin\n  update public.market_offers', E'begin\n  update public.market_settings set phase = ''ouvert'', opens_at = null where opens_at <= now() and pay = ''stripe'';\n  update public.market_offers');
  if e = d then raise exception 'market_tick a changé'; end if; execute e;
  d := pg_get_functiondef('public.market_access()'::regprocedure); e := replace(d, 'jsonb_build_object(''in'', false)', 'jsonb_build_object(''in'', false, ''opens'', s.opens_at)');
  if e = d then raise exception 'market_access a changé'; end if; execute e;
end $$;
