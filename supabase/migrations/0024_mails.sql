-- Deux mails par membre au plus : la bienvenue, puis un seul rappel vers le 10e jour si le numéro de fondateur n'est pas encore acquis.
create table private.mails (member uuid not null references public.profiles on delete cascade, kind text not null check (kind in ('bienvenue', 'rappel')), at timestamptz not null default now(), primary key (member, kind));
alter table private.mails enable row level security;
revoke all on private.mails from public, anon, authenticated;
-- Rend les mails dus et les note aussitôt : deux passages simultanés n'envoient jamais deux fois le même.
create function public.mail_due(s text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare out jsonb;
begin
  if not exists (select 1 from private.push_keys where secret = s) then raise exception 'interdit' using errcode = '42501'; end if;
  with due as (
    select p.id, k.kind from public.profiles p join auth.users u on u.id = p.id join private.seats x on x.member = p.id cross join (values ('bienvenue'), ('rappel')) k(kind)
    where u.email_confirmed_at is not null and not exists (select 1 from private.mails m where m.member = p.id and m.kind = k.kind)
      and case k.kind when 'bienvenue' then p.created_at between now() - interval '2 days' and now() - interval '2 minutes'
        else not x.sealed and x.num <= 100 and x.since between now() - interval '13 days' and now() - interval '10 days' end
    limit 20),
  took as (insert into private.mails (member, kind) select id, kind from due on conflict do nothing returning member, kind)
  select coalesce(jsonb_agg(jsonb_build_object('member', t.member, 'kind', t.kind, 'to', u.email, 'handle', p.handle, 'lang', p.lang, 'num', x.num, 'sealed', x.sealed, 'until', x.since + interval '14 days')), '[]') into out
    from took t join auth.users u on u.id = t.member join public.profiles p on p.id = t.member join private.seats x on x.member = t.member;
  return out;
end $$;
-- Un envoi raté redevient dû.
create function public.mail_failed(s text, who uuid, what text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from private.push_keys where secret = s) then raise exception 'interdit' using errcode = '42501'; end if;
  delete from private.mails where member = who and kind = what;
end $$;
revoke execute on function public.mail_due(text), public.mail_failed(text, uuid, text) from public, anon, authenticated;
do $$ begin if exists (select 1 from pg_roles where rolname = 'service_role') then grant execute on function public.mail_due(text), public.mail_failed(text, uuid, text) to service_role; end if; end $$;
-- L'envoi automatique n'est pas lancé ici : il le sera une fois le domaine vérifié et les textes validés.
