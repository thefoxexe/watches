-- « Voir l'alerte sur mon téléphone » : la vraie notification de 10 h 10, envoyée à soi-même, à la demande.
alter table private.push_tests add column kind text not null default 'essai';
do $$ declare d text := pg_get_functiondef('private.push_test()'::regprocedure); e text; begin
  e := replace(replace(replace(d, 'private.push_test()', 'private.push_ten()'), '(member) values (auth.uid())', '(member, kind) values (auth.uid(), ''jour'')'), 'set at = now()', 'set at = now(), kind = ''jour''');
  if e not like '%push_ten()%' or e not like '%''jour'')%' or e not like '%kind = ''jour''%' then raise exception 'push_test a changé'; end if; execute e;
  execute replace(d, 'set at = now()', 'set at = now(), kind = ''essai''');
  d := pg_get_functiondef('public.push_job(bigint, text)'::regprocedure); e := replace(d, 'union all select ''essai'',', 'union all select kind,');
  if e = d then raise exception 'push_job a changé'; end if; execute e;
end $$;
create function public.push_ten() returns boolean language sql security invoker set search_path = '' as $$ select private.push_ten() $$;
revoke execute on function private.push_ten(), public.push_ten() from public, anon;
grant execute on function private.push_ten(), public.push_ten() to authenticated;
notify pgrst, 'reload schema';
