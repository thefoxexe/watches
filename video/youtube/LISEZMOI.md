# Vidéo YouTube : 10-10 et sa marketplace (2 min 11, 1920 × 1080, 24 images par seconde)

## Publication

**Titre** : J’ai créé le réseau social des passionnés de montres | 10-10

**Miniature** : au choix parmi `miniature-1.jpg` à `miniature-4.jpg` (faites avec `mini.html` et `mini.cjs`)

**Description** :

    Gagne une Casio à cadran vert : https://www.10-10.watch/concours?pub=youtube
    Rejoins 10-10, c’est gratuit : https://www.10-10.watch/?pub=youtube

    10-10 est un réseau social fait uniquement pour les passionnés de montres. Tu montres ta montre du jour, tu ranges ta collection, tu poses tes questions, et tu suis tes marques parmi plus de 500.

    Dès le 1er janvier, chaque jour à 10 h 10, tout le monde reçoit la même question : What are you wearing? Tu as 5 minutes.

    Le 11 janvier à 10 h 10, la marketplace ouvre : l'argent reste bloqué jusqu'à ce que l'acheteur ait reçu la montre.

    0:00 Ta montre, personne ne la remarque
    0:13 10-10, c'est quoi
    0:23 Ta collection et les discussions
    0:34 Plus de 500 marques
    0:45 Le rendez-vous de 10 h 10
    1:09 La marketplace
    1:31 Tu cherches une montre précise
    1:41 Côté vendeur
    1:57 Les 100 premiers membres

    #montre #horlogerie #watches

## Texte de la voix, dans l'ordre

1. Regarde ton poignet. Cette montre, tu l'as choisie, tu l'as attendue, peut-être qu'on te l'a offerte. Et autour de toi, personne ne la remarque. Il manquait un endroit pour ceux qui remarquent. Ça s'appelle dix-dix, un réseau social fait uniquement pour les passionnés de montres. (suite : photo, marque, modèle)
2. Sur ton profil, tu construis ta collection, pour tout le monde ou pour toi. Tu poses tes questions à des gens qui s'y connaissent.
3. Plus de cinq cents marques t'attendent. Les plus connues, et celles que presque personne ne connaît. Chacune a son espace, ses modèles, et ses passionnés. Tu suis les tiennes, et tu ne rates plus rien.
4. Chaque matin, à dix heures dix : What are you wearing? Cinq minutes pour montrer ta montre.
5. Tant que tu n'as rien posté, les photos des autres restent floues. Tu montres la tienne, et tout se dévoile. Et chaque jour où tu reviens, ta flamme grandit. Et le lendemain, on recommence.
6. À partir du onze janvier, tu peux aussi acheter et vendre (annonce, offre, argent bloqué, envoi, confirmation, problème, recherche).
7. Et quand c'est toi qui vends, tu suis tout au même endroit. Ce qui est en attente, et ce que tu peux retirer. Aucune commission sur ta vente. Seuls les frais de paiement sont déduits. Et tu achètes à de vrais passionnés.
8. Les cent premiers membres gardent leur numéro à vie. Crée ton compte, montre ta montre. Le lien est en description.

## Fabrication

- `../serie/serie3d.py` et `../serie/dix.py` avec `WIDE=1` : les plans 3D, dans `r/ouvre`, `r/dep`, `r/fin`, `r/grave`.
- `ui.cjs`, `ui2.cjs` : les vrais écrans de l'application, sur la base de test locale.
- `film.html` : le montage ; `node cap.cjs all 0/2` et `node cap.cjs all 1/2` : les images (un plan 3D pas encore rendu est sauté, relancer ensuite).
- `son.py` : musique, bruitages et voix.
