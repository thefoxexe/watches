-- Un compte de plus à gérer depuis /comptes. Pas de numéro : ils restent pour les vrais inscrits.
insert into public.profiles (id, handle, name, lang) values ('00000000-0000-4000-8000-100000000008', 'mathis-chevalley', 'Mathis Chevalley', 'fr') on conflict do nothing;
