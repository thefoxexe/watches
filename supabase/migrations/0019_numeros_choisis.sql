-- Numéros choisis par le créateur du site : 007 pour @tgoldstein, 003 pour lui. Le 001 est rendu au prochain inscrit.
do $$ declare t uuid; o uuid; n int; begin
  select id into t from public.profiles where handle = 'tgoldstein'; if t is null then return; end if;
  perform pg_advisory_xact_lock(1010);
  select member into o from private.seats where num = 7;
  if o is distinct from t then
    select max(num) + 1 into n from private.seats;
    update public.profiles set num = null where id in (t, o);
    update private.seats set num = n where member = o;
    delete from private.seats where member = t or num = 7;
    insert into private.seats (num, member) values (7, t);
    update public.profiles p set num = s.num from private.seats s where s.member = p.id and p.id = o and s.sealed;
  end if;
  update private.seats set sealed = true where member = t;
  update public.profiles set num = 7 where id = t;
end $$;
