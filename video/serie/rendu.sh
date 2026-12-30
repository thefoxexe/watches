# un quart du travail : sh rendu.sh <k> ; lancer k = 0 1 2 3
P="$PY $(dirname $0)/serie3d.py"; export TH=1
$P f/ouvre 648 8 ouvre all $1/4; $P f/grave 648 8 grave all $1/4
for m in m1 m2 m3 m4; do $P f/$m 648 8 $m 0-41 $1/4; done
for m in m1 m2 m3 m4; do $P f/$m 432 7 $m 41-110 $1/4; done
echo FINI
