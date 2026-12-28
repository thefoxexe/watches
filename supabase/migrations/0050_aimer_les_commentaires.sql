-- Un seul mail par réponse : le rappel du lendemain disparaît.
do $$ begin execute replace(pg_get_functiondef('public.news_due(text)'::regprocedure), E'\n  out := out || private.reminders(room);', ''); end $$;
drop function private.reminders(int);
alter table private.reach drop column again;

-- Aimer un commentaire. Son auteur le voit dans l'activité, sans mail ni alerte sur le téléphone.
alter table public.comments add column likes int not null default 0;
create table public.comment_likes (
  member uuid not null default auth.uid() references public.profiles on delete cascade,
  comment uuid not null references public.comments on delete cascade,
  created_at timestamptz not null default now(), primary key (member, comment)
);
create index on public.comment_likes (comment);
alter table public.comment_likes enable row level security;
revoke all on public.comment_likes from anon, authenticated;
grant select, insert (comment), delete on public.comment_likes to authenticated;
create policy lire on public.comment_likes for select to authenticated using (member = (select auth.uid()));
-- Seulement un commentaire qu'on peut lire, et pas chez quelqu'un qui nous a masqué.
create policy ecrire on public.comment_likes for insert to authenticated with check (member = (select auth.uid()) and exists (select 1 from public.comments c where c.id = comment));
create policy effacer on public.comment_likes for delete to authenticated using (member = (select auth.uid()));
create trigger c1 after insert or delete on public.comment_likes for each row execute function private.bump('comments', 'likes', 'id', 'comment');
create trigger r1 before insert on public.comment_likes for each row execute function private.limit_rate('300', 'member');
create function private.comment_liked() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.notifications (member, actor, kind, post) select c.author, new.member, 'clike', c.post from public.comments c
    where c.id = new.comment and c.author <> new.member and not exists (select 1 from public.blocks b where b.member = c.author and b.target = new.member)
      and not exists (select 1 from public.notifications n where n.member = c.author and n.actor = new.member and n.kind = 'clike' and n.post = c.post);
  return null;
exception when others then return null;
end $$;
revoke execute on function private.comment_liked() from public;
create trigger n1 after insert on public.comment_likes for each row execute function private.comment_liked();
do $$ declare d text := pg_get_functiondef('private.wants(text, public.push_prefs, boolean)'::regprocedure); e text; begin
  e := replace(d, 'select case when by_mail', 'select case when kind = ''clike'' then false when by_mail'); if e = d then raise exception 'wants : texte introuvable'; end if; execute e; end $$;

-- L'équipe, au nom de ses propres comptes.
create function private.like_comment_as(who uuid, what uuid, yes boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.may_as(who, (select post from public.comments where id = what));
  if yes then insert into public.comment_likes (member, comment) values (who, what) on conflict do nothing; else delete from public.comment_likes l where l.member = who and l.comment = what; end if;
end $$;
create function private.comment_likes_as(comments uuid[]) returns table (comment uuid, member uuid) language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_team() then raise exception 'interdit' using errcode = '42501'; end if;
  return query select l.comment, l.member from public.comment_likes l where l.comment = any (comments) and private.ours(l.member);
end $$;
create function public.like_comment_as(who uuid, what uuid, yes boolean) returns void language sql security invoker set search_path = '' as $$ select private.like_comment_as(who, what, yes) $$;
create function public.comment_likes_as(comments uuid[]) returns table (comment uuid, member uuid) language sql stable security invoker set search_path = '' as $$ select * from private.comment_likes_as(comments) $$;
revoke execute on function private.like_comment_as(uuid, uuid, boolean), private.comment_likes_as(uuid[]), public.like_comment_as(uuid, uuid, boolean), public.comment_likes_as(uuid[]) from public;
revoke execute on function public.like_comment_as(uuid, uuid, boolean), public.comment_likes_as(uuid[]) from anon;
grant execute on function private.like_comment_as(uuid, uuid, boolean), private.comment_likes_as(uuid[]), public.like_comment_as(uuid, uuid, boolean), public.comment_likes_as(uuid[]) to authenticated;
notify pgrst, 'reload schema';
