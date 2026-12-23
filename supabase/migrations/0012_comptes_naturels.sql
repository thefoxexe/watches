-- Les comptes de lancement parlent comme tout le monde : prénoms, bios courtes, messages simples. Toujours aucune montre, aucun achat, aucun visage inventés.
create temp table t12 (k int, i int, a text, b text, c text);
insert into t12 values
(1,1,'lucas-mtr','Lucas','surtout des plongeuses'),
(1,2,'marco-seiko','Marco','Seiko, Grand Seiko et le reste du Japon 🇯🇵'),
(1,3,'nina-watches','Nina',''),
(1,4,'sam-chrono','Sam','team chrono'),
(1,5,'elodie-g','Élodie','je regarde toujours le dos en premier'),
(1,6,'theo-gshock','Théo','G-Shock > tout'),
(1,7,'yann-vintage','Yann','les vieilles, c’est mieux'),
(2,1,'la base',null,null),
(2,2,'sur cuir marron 🔥',null,null),
(2,3,'ce cadran…',null,null),
(2,4,'j’aime trop la petite touche orange',null,null),
(2,5,'full black',null,null),
(2,6,'150 ans et toujours plus belle que tout le reste',null,null),
(2,7,'côté pile',null,null),
(2,8,'ce bleu 💙',null,null),
(2,9,'team Cartier ou pas du tout ?',null,null),
(2,10,'la SARB033, pourquoi ils ont arrêté ça…',null,null),
(2,11,'36 000 alternances, ça file',null,null),
(2,12,'le rêve',null,null),
(2,13,'bon ben voilà. rien à ajouter',null,null),
(3,1,'Combien de temps pour avoir une Rolex en boutique ?','J’entends de tout, 3 mois, 3 ans, jamais… Quelqu’un sait comment ça marche en vrai ?',null),
(3,2,'Speedmaster, vous faites la révision tous les combien ?','Si elle tourne nickel, on attend ou il faut la faire quand même ?',null),
(3,3,'SKX007 ou Seiko 5 Sports ?','Elles se ressemblent beaucoup, du coup je me demande ce qui change vraiment',null),
(3,4,'Eco-Drive, y a une pile à changer un jour ou pas ?','Tout est dans le titre 😅',null),
(3,5,'Pourquoi il faut pas changer la date le soir ?','On me l’a dit plusieurs fois mais jamais expliqué',null),
(3,6,'Black Bay 54, 58 ou 41 pour un petit poignet ?','Sur les photos je vois pas trop la différence',null),
(3,7,'Buying pre-owned, what do you check first?','Photos look good, price looks fair. Then what?',null),
(3,8,'Spring Drive, c’est du quartz ou pas ?','J’ai jamais compris',null),
(4,1,'Y a pas de délai officiel. Le vendeur note ta demande et il attribue quand il reçoit. Daytona, GMT et Submariner en acier c’est les plus durs à avoir. Une Datejust ou une Oyster Perpetual ça peut aller plus vite, mais rien de garanti.',null,null),
(4,2,'Demande une référence précise et dis quel autre cadran t’irait aussi. Et pose la question du délai direct, y a que lui qui sait ce qu’il reçoit.',null,null),
(4,3,'Sinon t’as les Rolex d’occasion certifiées chez certains revendeurs officiels, garanties 2 ans.',null,null),
(4,4,'Omega dit tous les 5 à 8 ans. Même si elle est à l’heure, les huiles vieillissent et ça tu le vois pas.',null,null),
(4,5,'Si la réserve de marche baisse ou que le chrono revient plus pile à zéro, faut pas attendre.',null,null),
(4,6,'La SKX c’est une vraie plongeuse, 200 m et couronne vissée. La 5 Sports (SRPD) c’est 100 m, pas vissée.',null,null),
(4,7,'Par contre le mouvement est mieux sur la 5 Sports : tu peux la remonter à la main et l’aiguille des secondes s’arrête quand tu règles l’heure. Pas sur la SKX.',null,null),
(4,8,'Et la SKX se fait plus, donc c’est occasion obligé. Fais gaffe aux pièces changées.',null,null),
(4,9,'Non, y a un petit accu qui se recharge avec la lumière. Citizen dit qu’il se change pas régulièrement comme une pile.',null,null),
(4,10,'Et si l’aiguille des secondes saute de 2 en 2, elle est pas morte, elle a juste plus de charge. Laisse-la près d’une fenêtre 👍',null,null),
(4,11,'Parce que le mécanisme de la date commence déjà à bouger le soir. Si tu forces à ce moment-là tu peux casser une dent. Évite entre 21 h et 3 h à peu près.',null,null),
(4,12,'Mets les aiguilles sur 6 h, règle la date de la veille, puis avance jusqu’à ce que ça saute. Comme ça pas de risque.',null,null),
(4,13,'Y a des mouvements récents où c’est plus un problème, faut regarder le manuel',null,null),
(4,14,'37 mm la 54, 39 la 58 et 41 la classique. Regarde surtout la longueur entre les cornes, si ça dépasse du poignet c’est mort.',null,null),
(4,15,'Faut les essayer le même jour si tu peux. Et l’épaisseur compte autant que la taille.',null,null),
(4,16,'Check that the reference on the papers matches the watch, and ask for a photo of the movement. If the seller says no, walk away.',null,null),
(4,17,'Get a watchmaker to open it before you pay. And ask when it was last serviced, a chrono service isn’t cheap.',null,null),
(4,18,'^ this. And don’t trust the water resistance on an old one, get it tested first',null,null),
(4,19,'Un peu des deux 😄 C’est un ressort qui fait tourner, comme une automatique, mais c’est un quartz qui règle la vitesse. Et y a pas de pile.',null,null),
(4,20,'Du coup elle est super précise, genre 1 seconde par jour. Et l’aiguille glisse, c’est ça qui est beau.',null,null);
update public.profiles p set handle = t.a, name = t.b, bio = t.c, avatar = 'montres/' || (array['couchant','presage-style60s','bracelet-cuir','militaire','hamilton','g-shock-claire','gousset'])[t.i] || '-v.jpg' from t12 t where t.k = 1 and p.id = ('00000000-0000-4000-8000-1' || lpad(t.i::text, 11, '0'))::uuid;
-- Des heures moins régulières, aussi.
update public.posts p set caption = t.a, created_at = p.created_at - make_interval(mins => (t.i * 37) % 170) from t12 t where t.k = 2 and p.id = ('00000000-0000-4000-8000-2' || lpad(t.i::text, 11, '0'))::uuid;
update public.threads x set title = t.a, body = t.b from t12 t where t.k = 3 and x.id = ('00000000-0000-4000-8000-3' || lpad(t.i::text, 11, '0'))::uuid;
update public.replies r set body = t.a from t12 t where t.k = 4 and r.id = ('00000000-0000-4000-8000-4' || lpad(t.i::text, 11, '0'))::uuid;
update public.comments c set body = v.b from (values (1,'indémodable'),(2,'le cuir lui va trop bien'),(3,'magnifique 😍'),(5,'elle passe avec tout'),(6,'waouh'),(9,'team Cartier'),(11,'El Primero 👌'),(12,'on en est tous là')) v(i, b) where c.post = ('00000000-0000-4000-8000-2' || lpad(v.i::text, 11, '0'))::uuid and c.author::text like '00000000-0000-4000-8000-1%';
drop table t12;
