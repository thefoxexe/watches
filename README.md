# 10-10

Le réseau social des passionnés d’horlogerie : fil de photos, j’aime, commentaires, reposts, abonnements, des discussions avec votes, rangées par marque, et une collection par membre, publique ou privée. Une page par référence recense les membres qui possèdent la même montre. La marketplace est annoncée, pas encore ouverte.

React, Vite, Supabase (base de données, comptes, stockage des photos). Aucun autre service.

## Mettre en ligne

1. **Base de données.** Créer un projet sur supabase.com, puis exécuter dans l’éditeur SQL, dans l’ordre, `supabase/migrations/0001_schema.sql`, `0002_depart.sql`, `0003_salons_proposes.sql`, `0004_sujets.sql`, `0005_collection.sql`, `0006_collection_privee.sql` et `0007_marques.sql`. Le premier crée les tables, les droits et le stockage ; le second ajoute les 96 marques et des comptes de démonstration, que le quatrième supprime. Les tables des concours existent toujours, mais plus rien ne les affiche.
2. **Adresse du site.** Dans Supabase, Authentication › URL Configuration : `https://10-10.watch` en Site URL, et `https://10-10.watch/**` dans les adresses de redirection.
3. **E-mails.** L’envoi intégré de Supabase est limité à quelques messages par heure : brancher un service SMTP avant d’ouvrir les inscriptions (Authentication › Emails).
4. **Hébergement.** Relier ce dépôt à Vercel, sans rien à remplir : l’adresse et la clé publiable de la base sont dans `.env.production` (jamais la clé secrète), et `vercel.json` fait le reste. Chaque envoi sur la branche principale met le site à jour.
5. **Compte d’administration.** S’inscrire sur le site, puis exécuter : `insert into private.team select id from public.profiles where handle = 'votre-pseudo';` Rien ne le montre aux autres membres. Ce rôle permet d’accepter les salons proposés et de supprimer un contenu signalé (page `/moderation`).

## Développer

```
npm install
cp .env.example .env.local   # adresse et clé du projet Supabase
npm run dev
npm test                     # calculs du site
npm run test:sql             # droits d’accès, sur un PostgreSQL local
```

## Catalogue de montres

`src/data/montres.txt` (une référence par ligne : modèle, diamètre, calibre, production, surnoms) et `src/data/lignes.txt` (les lignes de plus de 350 marques) alimentent le champ qui propose les montres. Une montre absente se saisit à la main, puis elle est proposée aux autres membres. Une nouvelle marque s’ajoute dans `lignes.txt` et dans la table `brands`, avec `salon` à faux si elle n’a pas de discussion.

## « What are you wearing? »

Sur téléphone, le bouton ouvre le vrai appareil photo (mise au point, pleine résolution) ; une photo de plus de dix minutes est refusée. Sur ordinateur, c’est la caméra dans la page. Les photos au poignet de la publicité (`video/ecrans/w-*.jpg`) sont générées par IA.

Une photo prise sur le moment (`src/camera.tsx`, page `/now`), jamais importée, visible 24 heures. Les fichiers sont dans l’espace privé `moments` : la base ne délivre de lien que pendant ces 24 heures (`0008_direct.sql`), puis le site efface ceux du membre à sa visite suivante. L’interface ne propose aucun import, mais aucun site ne peut prouver qu’une photo sort bien de l’appareil : la règle reste contournable par quelqu’un de très outillé.

## Journal et référencement

- `src/journal/*.md` : un fichier par article (titre, résumé, nom d’une photo de `src/data/photos.txt`, date, puis le texte). L’ajouter suffit : la page, la liste et le plan du site suivent. Un test refuse les liens morts. Avec la ligne `cache: oui` dans l’en-tête, l’article garde sa page et sa place dans le plan du site, mais n’apparaît ni dans le Journal ni ailleurs dans l’application ; retirez la ligne pour le montrer.
- `seo.ts` : à la construction, une page HTML complète par article, par marque et par référence connue, avec `sitemap.xml` et `robots.txt`.
- `api/page.js` : titre, texte et photo des publications, sujets et membres, pour Google et les aperçus de partage. `api/membres.js` les liste dans le plan du site.
- L’adresse officielle vient de Vercel (`VERCEL_PROJECT_PRODUCTION_URL`) : elle change toute seule quand le domaine est relié, à la mise en ligne suivante.

## Images

- `src/data/photos.txt` et `public/photos/montres/` : les vraies photos du site, avec légende, photographe, source et licence. Une ligne et deux fichiers (`nom.jpg` en 3:2, `nom-v.jpg` en 4:5) suffisent ; la page `/credits` suit. `public/photos/site/` : accueil, connexion et image de partage.
- `video/studio/` : la montre 10-10 en 3D (Blender, module Python `bpy`). `set.py` rend les images fixes, `shot.py` les plans animés.
- `video/pubs.html`, `pubs.mjs`, `son.py` : la publicité verticale, image et son. Les vidéos finies sont dans `video/pubs/`.

Les noms de marques appartiennent à leurs propriétaires. 10-10 n’est affilié à aucune d’elles.
