-- Le compte officiel ne fait pas le 10-10 : sa story dure 24 heures pleines, sans retard ni flamme, et ne s'efface pas à 10 h 10.
do $$ declare d text := pg_get_functiondef('private.beat()'::regprocedure); e text; begin
  e := replace(d, 'new.created_at := coalesce(new.created_at, now());', 'new.created_at := coalesce(new.created_at, now());
  if new.author = ''00000000-0000-4000-8000-1000000000ff'' then new.until := new.created_at + interval ''24 hours''; return new; end if;');
  if e = d then raise exception 'beat a changé'; end if; execute e;
end $$;
