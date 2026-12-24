-- Toutes les cinq minutes, les mails dus partent. L'équipe a déjà reçu sa bienvenue en essai.
insert into private.mails (member, kind) select member, 'bienvenue' from private.team on conflict do nothing;
do $$ begin
  if not exists (select 1 from pg_extension where extname = 'pg_cron') then return; end if; -- absent de la base d'essai
  perform cron.schedule('mails', '*/5 * * * *', $j$select net.http_post(url := replace(k.url, '/push', '/mail'), body := '{}'::jsonb, headers := jsonb_build_object('content-type', 'application/json', 'x-push', k.secret), timeout_milliseconds := 60000) from private.push_keys k where k.url is not null$j$);
end $$;
