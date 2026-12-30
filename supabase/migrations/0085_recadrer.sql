-- Modifier les photos d'une publication : recadrer, ajouter, retirer, changer l'ordre. Rend les anciens fichiers qui ne servent plus nulle part, pour les effacer.
create function private.unused(files text[]) returns text[] language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(f), '{}') from unnest(files) f
  where (f like (select auth.uid())::text || '/%' or (private.is_team() and private.ours((case when f ~ '^[0-9a-f-]{36}/' then left(f, 36) end)::uuid)))
    and not exists (select 1 from public.posts x where x.photo = f or x.more @> jsonb_build_array(jsonb_build_object('p', f)))
    and not exists (select 1 from public.watches x where x.photos @> jsonb_build_array(jsonb_build_object('p', f)))
    and not exists (select 1 from public.listings x where x.photos @> jsonb_build_array(jsonb_build_object('p', f)))
    and not exists (select 1 from public.planned x where x.photo = f) and not exists (select 1 from public.threads x where x.photo = f) and not exists (select 1 from public.profiles x where x.avatar = f)
$$;
revoke execute on function private.unused(text[]) from public; grant execute on function private.unused(text[]) to authenticated;
create function public.unused(files text[]) returns text[] language sql stable security invoker set search_path = '' as $$ select private.unused(files) $$;
revoke execute on function public.unused(text[]) from public, anon; grant execute on function public.unused(text[]) to authenticated;

drop function public.edit_post(uuid, text, text, text); drop function private.edit_post(uuid, text, text, text);
create function private.edit_post(id uuid, brand text, model text, caption text, photos jsonb) returns text[] language plpgsql security definer set search_path = '' as $$
declare p public.posts; old jsonb; was jsonb; new jsonb; list jsonb := '[]'; gone text[] := '{}';
begin
  select * into p from public.posts x where x.id = edit_post.id for update;
  if p.id is null or (select auth.uid()) is null or not (p.author = (select auth.uid()) or (private.is_team() and private.ours(p.author))) then raise exception 'interdit' using errcode = '42501'; end if;
  old := jsonb_build_array(jsonb_build_object('p', p.photo, 'w', p.w, 'h', p.h)) || p.more;
  if photos is null then list := old;
  else -- de une à dix photos : chacune est déjà là, ou vient d'être envoyée dans le dossier de l'auteur
    if jsonb_typeof(photos) <> 'array' or jsonb_array_length(photos) not between 1 and 10 then raise exception 'photos' using errcode = '22023'; end if;
    for new in select e from jsonb_array_elements(photos) with ordinality x (e, n) order by n loop
      select e into was from jsonb_array_elements(old) e where e ->> 'p' = new ->> 'p';
      if was is null and not private.slides_ok(jsonb_build_array(new), p.author, 1) then raise exception 'photos' using errcode = '22023'; end if;
      list := list || jsonb_build_array(coalesce(was, new));
    end loop;
    if (select count(distinct e ->> 'p') from jsonb_array_elements(list) e) <> jsonb_array_length(list) then raise exception 'photos' using errcode = '22023'; end if;
    select coalesce(array_agg(e ->> 'p'), '{}') into gone from jsonb_array_elements(old) e where not list @> jsonb_build_array(jsonb_build_object('p', e ->> 'p'));
  end if;
  update public.posts x set brand = edit_post.brand, model = btrim(edit_post.model), caption = btrim(edit_post.caption), photo = list -> 0 ->> 'p', w = (list -> 0 ->> 'w')::int, h = (list -> 0 ->> 'h')::int, more = list - 0,
    watch = case when x.brand = edit_post.brand and x.model = btrim(edit_post.model) then x.watch end where x.id = p.id;
  if p.brand <> edit_post.brand then
    update public.brands b set posts = b.posts + case when b.slug = p.brand then -1 else 1 end where b.slug in (p.brand, edit_post.brand);
  end if;
  return private.unused(gone);
end $$;
revoke execute on function private.edit_post(uuid, text, text, text, jsonb) from public; grant execute on function private.edit_post(uuid, text, text, text, jsonb) to authenticated;
create function public.edit_post(id uuid, brand text, model text, caption text, photos jsonb default null) returns text[] language sql security invoker set search_path = '' as $$ select private.edit_post(id, brand, model, caption, photos) $$;
revoke execute on function public.edit_post(uuid, text, text, text, jsonb) from public, anon; grant execute on function public.edit_post(uuid, text, text, text, jsonb) to authenticated;
