-- Répondre plus tard : une réponse à un sujet ou un commentaire sous une photo, au nom d'un de mes comptes, à la minute choisie.
create table public.planned_words (
  id uuid primary key default gen_random_uuid(),
  author uuid not null references public.profiles on delete cascade check (private.ours(author)),
  thread uuid references public.threads on delete cascade, post uuid references public.posts on delete cascade, check (num_nonnulls(thread, post) = 1),
  parent uuid, -- la réponse ou le commentaire auquel on répond ; disparu entre-temps, la ligne s'efface sans rien publier
  body text not null check (char_length(btrim(body)) between 1 and case when thread is null then 1000 else 5000 end),
  at timestamptz not null, created_at timestamptz not null default now()
);
create index on public.planned_words (at); create index on public.planned_words (author); create index on public.planned_words (thread); create index on public.planned_words (post);
alter table public.planned_words enable row level security;
revoke all on public.planned_words from public, anon, authenticated; grant select, delete on public.planned_words to authenticated;
create policy lire on public.planned_words for select to authenticated using ((select private.is_team()));
create policy effacer on public.planned_words for delete to authenticated using ((select private.is_team()));

create function private.say_later(who uuid, thread uuid, post uuid, parent uuid, say text, at timestamptz) returns uuid language plpgsql security definer set search_path = '' as $$
declare n uuid;
begin
  perform private.only_ours(who); if post is not null then perform private.may_as(who, post); end if;
  if at is null or at <= now() then raise exception 'date passée'; end if;
  if parent is not null and not exists (select 1 from public.replies r where r.id = say_later.parent and r.thread = say_later.thread union all select 1 from public.comments c where c.id = say_later.parent and c.post = say_later.post) then raise exception 'message introuvable'; end if;
  insert into public.planned_words (author, thread, post, parent, body, at) values (who, say_later.thread, say_later.post, say_later.parent, btrim(say), say_later.at) returning id into n; return n;
end $$;
create function public.say_later(who uuid, thread uuid, post uuid, parent uuid, say text, at timestamptz) returns uuid language sql security invoker set search_path = '' as $$ select private.say_later(who, thread, post, parent, say, at) $$;
create function private.edit_words(id uuid, say text, at timestamptz) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_team() then raise exception 'interdit' using errcode = '42501'; end if;
  if at is null or at <= now() then raise exception 'date passée'; end if;
  update public.planned_words x set body = btrim(say), at = edit_words.at where x.id = edit_words.id; return found;
end $$;
create function public.edit_words(id uuid, say text, at timestamptz) returns boolean language sql security invoker set search_path = '' as $$ select private.edit_words(id, say, at) $$;
revoke execute on function private.say_later(uuid, uuid, uuid, uuid, text, timestamptz), public.say_later(uuid, uuid, uuid, uuid, text, timestamptz), private.edit_words(uuid, text, timestamptz), public.edit_words(uuid, text, timestamptz) from public;
revoke execute on function public.say_later(uuid, uuid, uuid, uuid, text, timestamptz), public.edit_words(uuid, text, timestamptz) from anon;
grant execute on function private.say_later(uuid, uuid, uuid, uuid, text, timestamptz), public.say_later(uuid, uuid, uuid, uuid, text, timestamptz), private.edit_words(uuid, text, timestamptz), public.edit_words(uuid, text, timestamptz) to authenticated;

create function private.speak_due() returns void language plpgsql security definer set search_path = '' as $$
declare r public.planned_words;
begin
  for r in select * from public.planned_words where at <= now() order by at for update skip locked loop
    begin
      if r.parent is null or exists (select 1 from public.replies x where x.id = r.parent and x.thread = r.thread) or exists (select 1 from public.comments x where x.id = r.parent and x.post = r.post) then
        if r.thread is not null then insert into public.replies (author, thread, body, parent) values (r.author, r.thread, r.body, r.parent);
        else insert into public.comments (author, post, body, parent) values (r.author, r.post, r.body, r.parent); end if;
      end if;
      delete from public.planned_words where id = r.id;
    exception when others then raise warning 'réponse prévue % : %', r.id, sqlerrm; -- les autres partent quand même
    end;
  end loop;
end $$;
revoke execute on function private.speak_due() from public;
do $$ begin if exists (select 1 from pg_extension where extname = 'pg_cron') then perform cron.schedule('reponses', '* * * * *', 'select private.speak_due()'); end if; end $$;

-- « Mes comptes » : un message à qui l'on a déjà prévu de répondre n'attend plus.
do $$ declare d text := pg_get_functiondef('private.inbox_as()'::regprocedure); e text; begin
  e := replace(d, 'exists (select 1 from public.comment_likes l', 'exists (select 1 from public.planned_words w where w.parent = c.id and w.author = h.id) or exists (select 1 from public.comment_likes l'); if e = d then raise exception 'inbox_as : commentaires introuvables'; end if; d := e;
  e := replace(d, 'exists (select 1 from public.reply_votes l', 'exists (select 1 from public.planned_words w where w.parent = r.id and w.author = h.id) or exists (select 1 from public.reply_votes l'); if e = d then raise exception 'inbox_as : réponses introuvables'; end if;
  execute e; end $$;
notify pgrst, 'reload schema';
