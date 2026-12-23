-- Discussions : votes pour et contre, réponses à une réponse, photo facultative. Et fin des comptes de démonstration.
alter table public.threads add column votes int not null default 0,
  add column photo text check (char_length(photo) <= 200), add column w int check (w between 100 and 6000), add column h int check (h between 100 and 6000),
  add constraint photo_entiere check ((photo is null) = (w is null) and (photo is null) = (h is null));
create index on public.threads (votes desc, created_at desc);
alter table public.threads drop constraint threads_body_check, add constraint threads_body_check check (char_length(body) <= 5000);
drop table public.useful;
alter table public.replies drop column useful, add column votes int not null default 0, add column parent uuid;
alter table public.replies add unique (thread, id), add foreign key (thread, parent) references public.replies (thread, id) on delete set null (parent); -- même sujet que la réponse parente ; si elle disparaît, les suivantes restent
create index on public.replies (thread, parent);

create table public.thread_votes (
  target uuid not null references public.threads on delete cascade,
  member uuid not null default auth.uid() references public.profiles on delete cascade,
  value smallint not null check (value in (-1, 1)), primary key (member, target)
);
create index on public.thread_votes (target);
create table public.reply_votes (
  target uuid not null references public.replies on delete cascade,
  member uuid not null default auth.uid() references public.profiles on delete cascade,
  value smallint not null check (value in (-1, 1)), primary key (member, target)
);
create index on public.reply_votes (target);
create function private.tally() returns trigger language plpgsql security definer set search_path = '' as $$
declare d int := coalesce((to_jsonb(new) ->> 'value')::int, 0) - coalesce((to_jsonb(old) ->> 'value')::int, 0);
begin
  execute format('update public.%I set votes = votes + $1 where id = $2', tg_argv[0]) using d, case when tg_op = 'DELETE' then old.target else new.target end;
  return null;
end $$;
revoke execute on function private.tally() from public;
create trigger c1 after insert or update or delete on public.thread_votes for each row execute function private.tally('threads');
create trigger c1 after insert or update or delete on public.reply_votes for each row execute function private.tally('replies');

do $$ declare t text; begin
  foreach t in array array['thread_votes', 'reply_votes'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, delete, insert (target, value), update (value) on public.%I to authenticated', t);
    execute format('create policy lire on public.%I for select to authenticated using (member = (select auth.uid()))', t);
    execute format('create policy ecrire on public.%I for insert to authenticated with check (member = (select auth.uid()))', t);
    execute format('create policy modifier on public.%I for update to authenticated using (member = (select auth.uid())) with check (member = (select auth.uid()))', t);
    execute format('create policy effacer on public.%I for delete to authenticated using (member = (select auth.uid()))', t);
  end loop;
end $$;
grant insert (photo, w, h) on public.threads to authenticated;
grant insert (parent) on public.replies to authenticated;
drop policy ecrire on public.threads;
create policy ecrire on public.threads for insert to authenticated with check (author = (select auth.uid()) and (photo is null or photo like (select auth.uid())::text || '/%'));

-- Répondre à quelqu'un prévient cette personne ; répondre au sujet prévient son auteur.
create or replace function private.notify() returns trigger language plpgsql security definer set search_path = '' as $$
declare who uuid; act uuid; p uuid; t uuid;
begin
  case tg_table_name
    when 'likes' then p := new.post; act := new.member; select author into who from public.posts where id = p;
    when 'reposts' then p := new.post; act := new.member; select author into who from public.posts where id = p;
    when 'comments' then p := new.post; act := new.author; select author into who from public.posts where id = p;
    when 'follows' then act := new.member; who := new.target;
    when 'replies' then t := new.thread; act := new.author;
      if new.parent is null then select author into who from public.threads where id = t; else select author into who from public.replies where id = new.parent; end if;
      update public.threads set last_at = now() where id = t;
    when 'votes' then act := new.member; select author, post into who, p from public.entries where id = new.entry;
  end case;
  if who is distinct from act and not exists (select 1 from public.blocks where member = who and target = act) then
    insert into public.notifications (member, actor, kind, post, thread)
    values (who, act, case tg_table_name when 'likes' then 'like' when 'reposts' then 'repost' when 'comments' then 'comment' when 'follows' then 'follow' when 'replies' then 'reply' else 'vote' end, p, t)
    on conflict do nothing;
  end if;
  return null;
end $$;

-- Les cinq comptes de démonstration s'en vont, avec leurs photos et leurs sujets. Aucun n'a de connexion.
delete from public.profiles p where p.id in ('00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000005')
  and not exists (select 1 from auth.users u where u.id = p.id);
