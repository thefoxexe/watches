-- Un message privé sonne aussi la nuit ; tout le reste attend 8 h.
do $$ declare d text := pg_get_functiondef('private.push()'::regprocedure); n text;
begin
  n := replace(d, '(coalesce(p.quiet, true) and private.night(p))', '(new.kind <> ''dm'' and coalesce(p.quiet, true) and private.night(p))');
  if n = d then raise exception 'push a changé'; end if; execute n;
  -- Photos envoyées au nom d'un compte tenu par l'équipe.
  d := pg_get_functiondef('public.dm_as(uuid,text,jsonb)'::regprocedure); n := replace(d, 'a->>''what'', false)', 'a->>''what'', coalesce((a->>''pic'')::boolean, false))');
  if n = d then raise exception 'dm_as a changé'; end if; execute n;
end $$;
create policy "messages: deposer pour un compte" on storage.objects for insert to authenticated with check (bucket_id = 'messages' and (storage.foldername(name))[1] like '00000000-0000-4000-8000-10000000%' and private.dm_ours(left(split_part(name, '/', 2), 36)));
create policy "messages: effacer pour un compte" on storage.objects for delete to authenticated using (bucket_id = 'messages' and (storage.foldername(name))[1] like '00000000-0000-4000-8000-10000000%' and private.dm_ours(left(split_part(name, '/', 2), 36)));
-- L'équipe, c'est @bastiencrypto et personne d'autre : la table refuse tout autre compte.
do $$ begin if exists (select 1 from private.team where member = '62359f1f-699b-4730-99a9-30f2cdd91988') then alter table private.team add constraint un_seul check (member = '62359f1f-699b-4730-99a9-30f2cdd91988'); end if; end $$;
