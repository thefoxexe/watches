-- Les comptes animés par 10-10 (annoncés dans la charte) portent des prénoms et noms inventés, plus des noms de montres.
update public.profiles p set handle = v.h, name = v.n, bio = v.b from (values
  (1, 'lucas-mottier', 'Lucas Mottier', 'les plongeuses, et un peu trop de forums le soir'),
  (2, 'marcobernasca', 'Marco Bernasca', 'tout ce qui vient du Japon 🇯🇵'),
  (3, 'ninakellner', 'Nina Kellner', ''),
  (4, 'samrochaz', 'Samuel Rochaz', 'chronos surtout'),
  (5, 'elodie-girardet', 'Élodie Girardet', 'je regarde toujours le dos en premier'),
  (6, 'theo-marchand', 'Théo Marchand', 'une montre, ça doit pouvoir tomber'),
  (7, 'yannlegall', 'Yann Le Gall', 'plus c’est vieux, mieux c’est')
) v(i, h, n, b) where p.id = ('00000000-0000-4000-8000-1' || lpad(v.i::text, 11, '0'))::uuid;
