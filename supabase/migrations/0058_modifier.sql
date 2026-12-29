-- Modifier une publication : la sienne, ou celle d'un compte animé par 10-10 pour l'équipe. Et modifier ce qui attend de paraître.
create function private.edit_post(id uuid, brand text, model text, caption text) returns void language plpgsql security definer set search_path = '' as $$
declare p public.posts;
begin
  select * into p from public.posts x where x.id = edit_post.id for update;
  if p.id is null or (select auth.uid()) is null or not (p.author = (select auth.uid()) or (private.is_team() and private.ours(p.author))) then raise exception 'interdit' using errcode = '42501'; end if;
  update public.posts x set brand = edit_post.brand, model = btrim(edit_post.model), caption = btrim(edit_post.caption),
    watch = case when x.brand = edit_post.brand and x.model = btrim(edit_post.model) then x.watch end where x.id = p.id;
  if p.brand <> edit_post.brand then
    update public.brands b set posts = b.posts + case when b.slug = p.brand then -1 else 1 end where b.slug in (p.brand, edit_post.brand);
  end if;
end $$;
revoke execute on function private.edit_post(uuid, text, text, text) from public; grant execute on function private.edit_post(uuid, text, text, text) to authenticated;
create function public.edit_post(id uuid, brand text, model text, caption text) returns void language sql security invoker set search_path = '' as $$ select private.edit_post(id, brand, model, caption) $$;
revoke execute on function public.edit_post(uuid, text, text, text) from public, anon; grant execute on function public.edit_post(uuid, text, text, text) to authenticated;

-- Rend faux si la publication vient de paraître.
create function private.edit_planned(id uuid, brand text, model text, caption text, at timestamptz) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_team() then raise exception 'interdit' using errcode = '42501'; end if;
  if at is null or at <= now() then raise exception 'date passée'; end if;
  update public.planned x set brand = edit_planned.brand, model = btrim(edit_planned.model), caption = btrim(edit_planned.caption), at = edit_planned.at where x.id = edit_planned.id;
  return found;
end $$;
revoke execute on function private.edit_planned(uuid, text, text, text, timestamptz) from public; grant execute on function private.edit_planned(uuid, text, text, text, timestamptz) to authenticated;
create function public.edit_planned(id uuid, brand text, model text, caption text, at timestamptz) returns boolean language sql security invoker set search_path = '' as $$ select private.edit_planned(id, brand, model, caption, at) $$;
revoke execute on function public.edit_planned(uuid, text, text, text, timestamptz) from public, anon; grant execute on function public.edit_planned(uuid, text, text, text, timestamptz) to authenticated;
