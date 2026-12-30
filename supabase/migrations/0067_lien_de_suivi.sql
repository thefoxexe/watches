-- Le suivi tient en un champ : le lien du transporteur, ou à défaut le numéro. Sinon la photo de la quittance.
alter table public.market_orders drop constraint market_orders_track_check, add constraint market_orders_track_check check (char_length(track) <= 500 and (track !~ ':' or track ~ '^https://[^\s<>"]+$'));
do $$ declare s text := pg_get_functiondef('public.market_ship(uuid,text,text,text)'::regprocedure); a text := '(by_ = '''' or char_length(no_) < 4)'; begin
  if position(a in s) = 0 then raise exception 'market_ship : repère introuvable'; end if;
  s := replace(s, a, 'char_length(no_) < 4');
  execute replace(s, 'update public.market_orders set carrier', 'if char_length(no_) > 500 or (no_ ~ '':'' and no_ !~ ''^https://[^\s<>"]+$'') then raise exception ''marche_suivi''; end if;
  update public.market_orders set carrier'); end $$;
