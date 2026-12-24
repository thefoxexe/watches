-- Un essai part toujours à l'équipe, jamais à un membre : le même mail, avec un numéro d'exemple.
create function public.mail_try(s text, what text) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from private.push_keys where secret = s) or what not in ('bienvenue', 'rappel') then raise exception 'interdit' using errcode = '42501'; end if;
  return (select jsonb_build_array(jsonb_build_object('member', p.id, 'kind', what, 'to', u.email, 'handle', p.handle, 'lang', p.lang, 'num', 10, 'sealed', false, 'until', now() + case what when 'rappel' then interval '4 days' else interval '14 days' end))
    from private.team t join auth.users u on u.id = t.member join public.profiles p on p.id = t.member limit 1);
end $$;
revoke execute on function public.mail_try(text, text) from public, anon, authenticated;
do $$ begin if exists (select 1 from pg_roles where rolname = 'service_role') then grant execute on function public.mail_try(text, text) to service_role; end if; end $$;
