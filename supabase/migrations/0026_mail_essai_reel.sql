-- L'essai porte le vrai numéro de la personne qui le reçoit, comme un vrai mail.
create or replace function public.mail_try(s text, what text) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from private.push_keys where secret = s) or what not in ('bienvenue', 'rappel') then raise exception 'interdit' using errcode = '42501'; end if;
  return (select jsonb_build_array(jsonb_build_object('member', p.id, 'kind', what, 'to', u.email, 'handle', p.handle, 'lang', p.lang, 'num', x.num, 'sealed', x.sealed and what = 'bienvenue', 'until', now() + interval '4 days'))
    from private.team t join auth.users u on u.id = t.member join public.profiles p on p.id = t.member join private.seats x on x.member = t.member limit 1);
end $$;
