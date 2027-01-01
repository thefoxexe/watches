-- Une notification de commentaire ou de réponse retient lequel : la toucher y mène tout droit.
alter table public.notifications add column note uuid;
do $$ declare d text; e text; begin
  d := pg_get_functiondef('private.notify()'::regprocedure);
  e := replace(d, 't uuid; k text;', 't uuid; c uuid; k text;');
  e := replace(e, 'when ''comments'' then p := new.post;', 'when ''comments'' then c := new.id; p := new.post;');
  e := replace(e, 'when ''replies'' then t := new.thread;', 'when ''replies'' then c := new.id; t := new.thread;');
  e := replace(e, '(member, actor, kind, post, thread)', '(member, actor, kind, post, thread, note)');
  e := replace(e, 'else ''vote'' end), p, t)', 'else ''vote'' end), p, t, c)');
  if (length(e) - length(d)) <> 43 then raise exception 'notify : texte inattendu (%)', length(e) - length(d); end if; execute e;
  d := pg_get_functiondef('private.cited()'::regprocedure);
  e := replace(replace(d, '(member, actor, kind, post)', '(member, actor, kind, post, note)'), '''reply'', new.post from', '''reply'', new.post, new.id from');
  if length(e) - length(d) <> 14 then raise exception 'cited : texte inattendu'; end if; execute e;
  d := pg_get_functiondef('private.comment_liked()'::regprocedure);
  e := replace(replace(replace(d, '(member, actor, kind, post)', '(member, actor, kind, post, note)'), '''clike'', c.post from', '''clike'', c.post, c.id from'), 'n.post = c.post)', 'n.post = c.post and coalesce(n.note, c.id) = c.id)');
  if length(e) - length(d) <> 46 then raise exception 'comment_liked : texte inattendu (%)', length(e) - length(d); end if; execute e;
  d := pg_get_functiondef('public.push_job(bigint,text)'::regprocedure);
  e := replace(replace(replace(d, '''brand'', x.brand,', '''brand'', x.brand, ''note'', x.note,'), '"order", listing from public.notifications', '"order", listing, note from public.notifications'), 'member, member, null, null, null from', 'member, member, null, null, null, null from');
  if length(e) - length(d) <> 28 then raise exception 'push_job : texte inattendu (%)', length(e) - length(d); end if; execute e;
end $$;
-- Les notifications déjà reçues : le commentaire du même auteur, écrit au même instant.
update public.notifications n set note = c.id from public.comments c where n.kind in ('comment', 'reply') and n.post = c.post and n.actor = c.author and n.created_at = c.created_at;
update public.notifications n set note = r.id from public.replies r where n.kind = 'reply' and n.thread = r.thread and n.actor = r.author and n.created_at = r.created_at;
update public.notifications n set note = c.id from public.comment_likes l join public.comments c on c.id = l.comment where n.kind = 'clike' and n.post = c.post and n.actor = l.member and n.member = c.author
  and (select count(*) from public.comment_likes l2 join public.comments c2 on c2.id = l2.comment where c2.post = c.post and c2.author = c.author and l2.member = l.member) = 1;
notify pgrst, 'reload schema';
