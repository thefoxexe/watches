-- Le mail du concours : l'équipe l'envoie d'un clic, une seule fois par membre. Ni les comptes 10-10, ni l'équipe, ni qui a coupé les mails.
alter table private.games add column mailed_at timestamptz;
create table private.game_mail (game text not null references private.games on delete cascade, member uuid not null references public.profiles on delete cascade, at timestamptz not null default now(), primary key (game, member));
alter table private.game_mail enable row level security; revoke all on private.game_mail from public, anon, authenticated;
create function private.game_people(g text) returns table (member uuid) language sql stable security definer set search_path = '' as $$
  select p.id from public.profiles p join auth.users u on u.id = p.id left join public.push_prefs f on f.member = p.id
  where u.email is not null and u.email_confirmed_at is not null and coalesce(f.mail, true) and not private.ours(p.id) and not exists (select 1 from private.team t where t.member = p.id)
    and not exists (select 1 from private.game_out e where e.game = g and e.member = p.id) and not exists (select 1 from private.game_mail m where m.game = g and m.member = p.id)
$$;
-- « essai » : les deux versions, à l'équipe seulement. Sinon, combien de membres vont le recevoir.
create function public.game_mail(g text, essai boolean default false) returns int language plpgsql security definer set search_path = '' as $$
declare n int; k private.push_keys; x private.games;
begin
  perform private.boss(); select * into x from private.games where id = g for update; select count(*) into n from private.game_people(g);
  if not essai then
    if x.starts_at is null or now() >= x.ends_at then raise exception 'pas_ouvert'; end if;
    update private.games set mailed_at = now() where id = g;
  end if;
  select * into k from private.push_keys limit 1;
  if k.url is not null then execute 'select net.http_post(url := $1, body := $2, headers := $3, timeout_milliseconds := 60000)' using replace(k.url, '/push', '/concours'), case when essai then jsonb_build_object('essai', auth.uid()) else '{}'::jsonb end, jsonb_build_object('content-type', 'application/json', 'x-push', k.secret); end if;
  return n;
end $$;
create function public.game_mail_due(s text, essai uuid default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare out jsonb; x private.games;
begin
  if not exists (select 1 from private.push_keys where secret = s) then raise exception 'interdit' using errcode = '42501'; end if;
  select * into x from private.games where id = 'casio-verte';
  if essai is not null then
    insert into private.reach (member) select essai where exists (select 1 from private.team where member = essai) on conflict do nothing;
    return (select coalesce(jsonb_agg(jsonb_build_object('member', p.id, 'to', u.email, 'handle', p.handle, 'lang', p.lang, 'token', r.token, 'posted', v.b, 'ends', coalesce(x.ends_at, now() + interval '14 days'))), '[]')
      from private.team t join public.profiles p on p.id = t.member join auth.users u on u.id = p.id join private.reach r on r.member = p.id cross join (values (true), (false)) v(b) where t.member = essai);
  end if;
  if x.mailed_at is null or now() >= x.ends_at then return '[]'; end if;
  insert into private.reach (member) select q.member from private.game_people(x.id) q on conflict do nothing;
  with took as (insert into private.game_mail (game, member) select x.id, q.member from private.game_people(x.id) q limit 20 on conflict do nothing returning member)
  select coalesce(jsonb_agg(jsonb_build_object('member', p.id, 'to', u.email, 'handle', p.handle, 'lang', p.lang, 'token', r.token, 'posted', exists (select 1 from public.posts o where o.author = p.id), 'ends', x.ends_at)), '[]') into out
    from took t join public.profiles p on p.id = t.member join auth.users u on u.id = p.id join private.reach r on r.member = p.id;
  return out;
end $$;
create function public.game_mail_failed(s text, who uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from private.push_keys where secret = s) then raise exception 'interdit' using errcode = '42501'; end if;
  delete from private.game_mail where member = who and game = 'casio-verte';
end $$;
-- Pour le panneau : combien l'ont reçu, combien l'attendent.
create function public.game_mail_state(g text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin perform private.boss(); return jsonb_build_object('sent', (select count(*) from private.game_mail where game = g), 'left', (select count(*) from private.game_people(g))); end $$;
revoke execute on function private.game_people(text), public.game_mail(text, boolean), public.game_mail_due(text, uuid), public.game_mail_failed(text, uuid), public.game_mail_state(text) from public, anon, authenticated;
grant execute on function public.game_mail(text, boolean), public.game_mail_state(text) to authenticated;
do $$ begin if exists (select 1 from pg_roles where rolname = 'service_role') then grant execute on function public.game_mail_due(text, uuid), public.game_mail_failed(text, uuid) to service_role; end if; end $$;
notify pgrst, 'reload schema';
