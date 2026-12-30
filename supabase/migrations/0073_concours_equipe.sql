-- L'équipe voit la page comme un membre (« Vous participez ») dès qu'elle a posté. Elle reste hors du tirage : private.players ne change pas.
do $$ declare d text := pg_get_functiondef('public.game(text)'::regprocedure); e text; begin
  e := replace(d, '    select count(*) into came from', '    if mine is null and boss then select jsonb_build_object(''post'', o.id, ''friends'', 0, ''tag'', false) into mine from public.posts o where o.author = me order by o.created_at limit 1; end if;' || chr(10) || '    select count(*) into came from');
  if e = d then raise exception 'game a changé'; end if; execute e;
end $$;
notify pgrst, 'reload schema';
