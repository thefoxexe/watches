-- Comptes animés par 10-10 : pas de biographie.
update public.profiles set bio = '' where id::text like '00000000-0000-4000-8000-1%';
