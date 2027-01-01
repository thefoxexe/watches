# sh rupture.sh <k> (k = 0 1 2 3), depuis le dossier de travail ; les images déjà faites sont gardées
for p in valise hein trois bar1 bar2 attends souris ding passion meme dix cher moi fin; do TH=1 ${PY:-../b3/bin/python} /home/user/watches/video/bonhomme/rupture.py r ${L:-720} 8 $p all $1/4; done
