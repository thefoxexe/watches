-- L'équipe publie aussi des stories (24 heures) au nom des comptes animés par 10-10, tout de suite ou à une date choisie. Jamais au nom d'un membre.
alter table public.planned add column story boolean not null default false, alter column brand drop not null;
alter table public.planned add constraint planned_sorte check (case when story then char_length(caption) <= 120 and more = '[]' else brand is not null end);

create or replace function private.publish_due() returns void language plpgsql security definer set search_path = '' as $$
declare r public.planned;
begin
  for r in select * from public.planned where at <= now() order by at for update skip locked loop
    begin
      if r.story then
        insert into public.moments (author, photo, w, h, brand, model, line, created_at) values (r.author, r.photo, r.w, r.h, r.brand, r.model, r.caption, r.at);
      else
        insert into public.posts (author, photo, w, h, more, brand, model, caption, created_at) values (r.author, r.photo, r.w, r.h, r.more, r.brand, r.model, r.caption, r.at);
      end if;
      delete from public.planned where id = r.id;
    exception when others then raise warning 'publication prévue % : %', r.id, sqlerrm; -- les autres partent quand même
    end;
  end loop;
end $$;

create function private.story_as(who uuid, photo text, w int, h int, brand text, model text, line text, at timestamptz) returns uuid language plpgsql security definer set search_path = '' as $$
declare n uuid;
begin
  if not private.is_team() or not private.ours(who) then raise exception 'interdit' using errcode = '42501'; end if;
  if photo is null or photo not like who::text || '/%' then raise exception 'photo invalide'; end if;
  if at > now() then
    insert into public.planned (author, photo, w, h, brand, model, caption, at, story) values (who, story_as.photo, story_as.w, story_as.h, story_as.brand, story_as.model, btrim(line), story_as.at, true);
    return null;
  end if;
  insert into public.moments (author, photo, w, h, brand, model, line) values (who, story_as.photo, story_as.w, story_as.h, story_as.brand, story_as.model, btrim(story_as.line)) returning id into n;
  return n;
end $$;
revoke execute on function private.story_as(uuid, text, int, int, text, text, text, timestamptz) from public; grant execute on function private.story_as(uuid, text, int, int, text, text, text, timestamptz) to authenticated;
create function public.story_as(who uuid, photo text, w int, h int, brand text default null, model text default '', line text default '', at timestamptz default null) returns uuid language sql security invoker set search_path = '' as $$ select private.story_as(who, photo, w, h, brand, model, line, at) $$;
revoke execute on function public.story_as(uuid, text, int, int, text, text, text, timestamptz) from public, anon; grant execute on function public.story_as(uuid, text, int, int, text, text, text, timestamptz) to authenticated;

-- L'équipe relit celles de ces comptes une fois passées, pour les effacer, et voit les photos prévues. Rien de plus sur les membres.
alter policy lire on public.moments using (author = (select auth.uid()) or private.flagged(id) or (created_at > now() - interval '24 hours' and private.sees(author)) or ((select private.is_team()) and author::text like '00000000-0000-4000-8000-10000000%'));
alter policy "direct: voir" on storage.objects using (bucket_id = 'moments' and ((storage.foldername(name))[1] = (select auth.uid())::text or exists (select 1 from public.moments m where m.photo = objects.name) or ((select private.is_team()) and (storage.foldername(name))[1] like '00000000-0000-4000-8000-10000000%')));
create policy "direct: deposer pour les comptes animes" on storage.objects for insert to authenticated with check (bucket_id = 'moments' and (select private.is_team()) and (storage.foldername(name))[1] like '00000000-0000-4000-8000-10000000%');
