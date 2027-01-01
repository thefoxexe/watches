-- Le mail du premier 10-10 : une liste figée de membres sans l'alerte, envoyé une seule fois le 1er janvier 2027 à 9 h 30 (heure suisse).
create table private.ten_mail (member uuid primary key references public.profiles on delete cascade, sent timestamptz);
alter table private.ten_mail enable row level security; revoke all on private.ten_mail from public, anon, authenticated;
create function public.ten_mail_due(s text, essai uuid default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare out jsonb;
begin
  if not exists (select 1 from private.push_keys where secret = s) then raise exception 'interdit' using errcode = '42501'; end if;
  if essai is not null then
    insert into private.reach (member) select essai where exists (select 1 from private.team where member = essai) on conflict do nothing;
    return (select coalesce(jsonb_agg(jsonb_build_object('member', p.id, 'to', u.email, 'handle', p.handle, 'lang', p.lang, 'token', r.token)), '[]')
      from private.team t join public.profiles p on p.id = t.member join auth.users u on u.id = p.id join private.reach r on r.member = p.id where t.member = essai);
  end if;
  if now() not between '2027-01-01 09:30 Europe/Zurich' and '2027-01-01 10:05 Europe/Zurich' then return '[]'; end if;
  insert into private.reach (member) select member from private.ten_mail on conflict do nothing;
  with took as (update private.ten_mail x set sent = now() where x.sent is null -- entre-temps, l'alerte a pu être activée, ou les mails coupés
      and not exists (select 1 from public.push_subs b where b.member = x.member) and not exists (select 1 from public.push_prefs f where f.member = x.member and not f.mail) returning x.member)
  select coalesce(jsonb_agg(jsonb_build_object('member', p.id, 'to', u.email, 'handle', p.handle, 'lang', p.lang, 'token', r.token)), '[]') into out
    from took t join public.profiles p on p.id = t.member join auth.users u on u.id = p.id join private.reach r on r.member = p.id where u.email_confirmed_at is not null;
  return out;
end $$;
create function public.ten_mail_failed(s text, who uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from private.push_keys where secret = s) then raise exception 'interdit' using errcode = '42501'; end if;
  update private.ten_mail set sent = null where member = who;
end $$;
revoke execute on function public.ten_mail_due(text, uuid), public.ten_mail_failed(text, uuid) from public, anon, authenticated;
do $$ begin if exists (select 1 from pg_roles where rolname = 'service_role') then grant execute on function public.ten_mail_due(text, uuid), public.ten_mail_failed(text, uuid) to service_role; end if; end $$;
notify pgrst, 'reload schema';
