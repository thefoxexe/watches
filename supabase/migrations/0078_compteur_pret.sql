-- Une ancienne version de l'appli ferait sonner chaque relance. La base ne relance donc que si l'appareil a répondu « live: » à la première alerte.
alter table private.nudges alter column off set default true;
create or replace function public.push_hush(e text) returns void language sql security definer set search_path = '' as $$
  update private.nudges set off = e not like 'live:%' where id = (select max(n.id) from private.nudges n where n.kind like 'jour%' and n.at > now() - interval '6 minutes'
    and n.member = (select d.member from public.push_subs d where d.endpoint = regexp_replace(e, '^live:', ''))) $$;
