-- Les numéros 1 à 9 sont pris par les comptes déjà là : le prochain inscrit reçoit le 010.
do $$ declare e uuid; begin
  select id into e from public.profiles where handle = 'elodie-girardet'; if e is null then return; end if;
  perform pg_advisory_xact_lock(1010);
  if exists (select 1 from private.seats where num = 1) then return; end if;
  update private.seats set num = 1 where member = e;
  update public.profiles set num = 1 where id = e;
end $$;
