-- Arriver par Google : le compte naît avec un pseudo provisoire tiré du prénom, jamais de l'e-mail ni du nom de famille. L'écran suivant demande le vrai.
create or replace function private.new_member() returns trigger language plpgsql security definer set search_path = '' as $$
declare h text := new.raw_user_meta_data ->> 'handle'; base text;
begin
  if h is null then
    base := lower(translate(split_part(btrim(coalesce(new.raw_user_meta_data ->> 'given_name', new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', '')), ' ', 1), 'ÀÂÄÁÃÇÉÈÊËÎÏÍÔÖÓÕÙÛÜÚÑàâäáãçéèêëîïíôöóõùûüúñ', 'AAAAACEEEEIIIOOOOUUUUNaaaaaceeeeiiioooouuuun'));
    base := left(regexp_replace(base, '[^a-z0-9]', '', 'g'), 14); if char_length(base) < 2 then base := 'membre'; end if;
    loop h := base || '-' || (1000 + floor(random() * 9000))::int; exit when public.handle_free(h) and not exists (select 1 from public.profiles where handle = h); end loop;
  end if;
  insert into public.profiles (id, handle, name) values (new.id, h, btrim(case when new.raw_user_meta_data ? 'handle' then new.raw_user_meta_data ->> 'name' else h end));
  return new;
end $$;
-- La bienvenue cite le pseudo : elle laisse une heure à qui ne l'a pas encore choisi.
do $$ declare d text := pg_get_functiondef('public.mail_due(text)'::regprocedure); e text; begin
  e := replace(d, 'and now() - interval ''2 minutes''', 'and now() - (case when u.raw_user_meta_data ? ''handle'' then interval ''2 minutes'' else interval ''1 hour'' end)'); if e = d then raise exception 'mail_due introuvable'; end if; execute e; end $$;
