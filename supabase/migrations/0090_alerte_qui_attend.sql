-- L'alerte du téléphone attend vingt secondes : un j'aime, un abonnement ou un commentaire retiré entre-temps n'en envoie aucune.
-- Les messages privés et la marketplace partent toujours tout de suite.
create table private.push_wait (id bigint primary key references public.notifications on delete cascade, at timestamptz not null default now() + interval '20 seconds');
create or replace function private.push() returns trigger language plpgsql security definer set search_path = '' as $$
declare k private.push_keys; p public.push_prefs;
begin
  select * into k from private.push_keys;
  if k.url is null or k.pub is null or not exists (select 1 from public.push_subs where member = new.member) then return null; end if;
  select * into p from public.push_prefs where member = new.member;
  if not private.wants(new.kind, p, false) or (coalesce(p.quiet, true) and private.night(p)) then return null; end if;
  if new.kind = 'post' and (select count(*) from public.notifications where member = new.member and kind = 'post' and created_at > now() - interval '20 hours') > 3 then return null; end if;
  if new.kind in ('like', 'repost', 'slike', 'follow', 'ask', 'comment', 'reply', 'post') then insert into private.push_wait (id) values (new.id) on conflict do nothing; return null; end if;
  execute 'select net.http_post(url := $1, body := $2, headers := $3)' using k.url, jsonb_build_object('id', new.id), jsonb_build_object('content-type', 'application/json', 'x-push', k.secret);
  return null;
exception when others then return null;
end $$;
create function private.push_later() returns void language plpgsql security definer set search_path = '' as $$
declare k private.push_keys; r record;
begin
  select * into k from private.push_keys;
  for r in delete from private.push_wait w using public.notifications n where n.id = w.id and w.at <= now() returning n.id, n.member, n.kind, n.seen loop
    continue when r.seen; -- déjà vue dans l'appli
    if r.kind in ('like', 'repost') then
      insert into private.reach as x (member, likes_at) values (r.member, now()) on conflict (member) do update set likes_at = now() where x.likes_at is null or x.likes_at < now() - interval '30 minutes';
      continue when not found;
    end if;
    execute 'select net.http_post(url := $1, body := $2, headers := $3)' using k.url, jsonb_build_object('id', r.id), jsonb_build_object('content-type', 'application/json', 'x-push', k.secret);
  end loop;
end $$;
revoke all on private.push_wait from public, anon, authenticated;
revoke all on function private.push_later(), private.push() from public, anon, authenticated;
do $$ begin
  if to_regprocedure('cron.schedule(text,text,text)') is null then return; end if;
  perform cron.schedule('alertes', '10 seconds', 'select private.push_later()');
  perform cron.schedule('journal-cron', '17 4 * * *', $q$delete from cron.job_run_details where end_time < now() - interval '2 days'$q$);
end $$;
