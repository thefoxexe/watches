# La Cote

Site de suivi de la valeur des montres : page d'accueil publique, catalogue illustré, coffre personnel (montres possédées, favoris, courbe du patrimoine).

```sh
npm install
npm run dev      # développement
npm test         # calculs de valeur et intégrité du catalogue
npm run build    # site statique dans dist/
```

## Données de prix

`src/data/raw.ts` contient le catalogue et, pour chaque référence, jusqu'à huit valeurs entre 2012 et mi-2026.
**Ce sont des ordres de grandeur rédigés à la main, pas des transactions relevées**, et le site l'indique.

`src/data/models.ts` ajoute environ 2 600 modèles **sans prix**, rédigés de mémoire (nom, genre, parfois référence) : à corriger au besoin.

`src/data/prices.json` contient de vrais prix : la médiane mensuelle des prix demandés, par référence Rolex, publiée par [Timepiece Hunter](https://github.com/timepiecehunter/used-rolex-prices) sous licence CC BY 4.0 (attribution obligatoire). Ils complètent les estimations, ou les remplacent si elles s'en écartent trop. Mise à jour mensuelle, gratuite :

```sh
git clone --depth 1 https://github.com/timepiecehunter/used-rolex-prices /tmp/rolex
node scripts/update-prices.mjs /tmp/rolex
```

Les montants sont stockés en CHF. Le taux du jour vient de `@fawazahmed0/currency-api` (CC0, via jsDelivr) ; à défaut, le site utilise les taux embarqués.

Pour brancher d'autres relevés, remplir la table `watch_prices` (`watch_id`, `date`, `value` en CHF, `source`) côté serveur avec la clé secrète. Dès qu'une référence y a des lignes, elles remplacent ses estimations sur le site. `watch_id` est l'identifiant visible dans l'adresse de la fiche : `#montre-rolex-126610ln` donne `rolex-126610ln`.

Sources payantes repérées : [WatchCharts](https://watchcharts.com/api) (API, abonnement Professional) et ALT/FNDATA (ventes aux enchères, AWS Marketplace). Vérifier leurs droits de réaffichage.

## Comptes

Sans configuration, le coffre est enregistré dans le navigateur (`localStorage`), sans compte.

Pour activer les comptes par e-mail et mot de passe :

1. créer un projet Supabase et y exécuter `supabase/migrations/0001_init.sql` ;
2. copier `.env.example` vers `.env.local` et y mettre l'URL et la clé publiable ;
3. dans Authentication > URL Configuration, indiquer l'adresse du site.

La sécurité au niveau des lignes limite chaque compte à ses propres montres et favoris.

## Photos

`src/data/photos.json` associe les montres à des photos sous licence libre de Wikimedia Commons, avec auteur et licence (page Crédits du site). `1` = référence exacte d'après le fichier, `0` = même modèle, signalé sur le site.

Une photo sans champ `f` est chargée directement chez Wikimedia par le navigateur du visiteur. Les associations ont été faites d'après le titre et la description des fichiers : à contrôler à l'œil. Pour héberger les photos avec le site, à lancer depuis un ordinateur personnel :

```sh
npm run photos
```

Sans photo, ou si elle est injoignable, `src/components/WatchArt.tsx` dessine la montre. `VITE_LOCAL_PHOTOS=1` limite la construction aux photos hébergées avec le site.
