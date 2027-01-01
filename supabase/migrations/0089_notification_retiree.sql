-- Un commentaire supprimé, un j'aime ou un abonnement retiré : sa notification part avec lui.
create function private.unnotify() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  case tg_table_name
    when 'comments', 'replies' then delete from public.notifications where note = old.id; -- y compris les j'aime reçus par ce commentaire
    when 'comment_likes' then delete from public.notifications where note = old.comment and actor = old.member and kind = 'clike';
    when 'likes' then delete from public.notifications where post = old.post and actor = old.member and kind = 'like';
    when 'reposts' then delete from public.notifications where post = old.post and actor = old.member and kind = 'repost';
    when 'follows' then delete from public.notifications where member = old.target and actor = old.member and kind = 'follow';
  end case;
  return null;
exception when others then return null; -- retirer ne doit jamais échouer pour une notification
end $$;
revoke all on function private.unnotify() from public, anon, authenticated;
create index if not exists notifications_note on public.notifications (note) where note is not null;
create trigger n9 after delete on public.comments for each row execute function private.unnotify();
create trigger n9 after delete on public.replies for each row execute function private.unnotify();
create trigger n9 after delete on public.comment_likes for each row execute function private.unnotify();
create trigger n9 after delete on public.likes for each row execute function private.unnotify();
create trigger n9 after delete on public.reposts for each row execute function private.unnotify();
create trigger n9 after delete on public.follows for each row execute function private.unnotify();
-- Celles qui restaient alors que leur objet n'existe plus.
delete from public.notifications n where (n.kind in ('comment', 'reply') and n.note is not null and not exists (select 1 from public.comments c where c.id = n.note) and not exists (select 1 from public.replies r where r.id = n.note))
  or (n.kind = 'clike' and n.note is not null and not exists (select 1 from public.comment_likes l where l.comment = n.note and l.member = n.actor))
  or (n.kind = 'like' and not exists (select 1 from public.likes l where l.post = n.post and l.member = n.actor))
  or (n.kind = 'repost' and not exists (select 1 from public.reposts l where l.post = n.post and l.member = n.actor))
  or (n.kind = 'follow' and not exists (select 1 from public.follows f where f.target = n.member and f.member = n.actor));
