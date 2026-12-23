# 10-10

Le réseau social des passionnés d’horlogerie : fil de photos, j’aime, commentaires, reposts, abonnements, concours avec vote, un salon de discussion par marque. La marketplace est annoncée, pas encore ouverte.

React, Vite, Supabase (base de données, comptes, stockage des photos). Aucun autre service.

## Mettre en ligne

1. **Base de données.** Créer un projet sur supabase.com, puis exécuter dans l’éditeur SQL, dans l’ordre, `supabase/migrations/0001_schema.sql`, `0002_depart.sql` et `0003_salons_proposes.sql`. Le premier crée les tables, les droits et le stockage ; le second ajoute les marques, les comptes officiels, leurs photos, les premiers sujets et deux concours. **Vérifier les dates des concours** à la fin de `0002_depart.sql` avant de lancer.
2. **Adresse du site.** Dans Supabase, Authentication › URL Configuration : `https://10-10.watch` en Site URL, et `https://10-10.watch/**` dans les adresses de redirection.
3. **E-mails.** L’envoi intégré de Supabase est limité à quelques messages par heure : brancher un service SMTP avant d’ouvrir les inscriptions (Authentication › Emails).
4. **Hébergement.** Relier ce dépôt à Vercel, sans rien à remplir : l’adresse et la clé publiable de la base sont dans `.env.production` (jamais la clé secrète), et `vercel.json` fait le reste. Chaque envoi sur la branche principale met le site à jour.
5. **Compte d’administration.** S’inscrire sur le site, puis exécuter : `update public.profiles set role = 'equipe' where handle = 'votre-pseudo';` Ce rôle permet de créer des concours et d’accepter les salons proposés et de supprimer un contenu signalé (page `/moderation`).

## Développer

```
npm install
cp .env.example .env.local   # adresse et clé du projet Supabase
npm run dev
npm test                     # calculs du site
npm run test:sql             # droits d’accès, sur un PostgreSQL local
```

## Images

- `public/photos/site/` : photos libres d’Unsplash pour les comptes officiels ; les fichiers `studio-*` et `concours-*` sont nos images de synthèse.
- `video/studio/` : la montre 10-10 en 3D (Blender, module Python `bpy`). `set.py` rend les images fixes, `shot.py` les plans animés.
- `video/pubs.html`, `pubs.mjs`, `son.py` : les trois publicités verticales, image et son. Les vidéos finies sont dans `video/pubs/`.

Les noms de marques appartiennent à leurs propriétaires. 10-10 n’est affilié à aucune d’elles.
