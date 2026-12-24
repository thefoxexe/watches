"""python essai.py <montre> <sortie> [az el dist]   une image fixe pour juger un modèle."""
import sys, os, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from base import *; import montres, base
N, out = sys.argv[1:3]; az, el, d = map(float, sys.argv[3:6]) if len(sys.argv) > 5 else (-24, 52, 165)
for n in N.split(','):
  s = reset(); base.ROOT = None; base.FONTS.clear(); m = M(); t = time.time(); R = getattr(montres, n)(m); n_ = R.get('strap', 'cuir')
  if n_ in ('cuir', 'noir'): strap(19.4, 16, 19.6, 62, -1.2, m['cuir'] if n_ == 'cuir' else m['mat'], stitch=m['creme'] if n_ == 'cuir' else None)
  studio(s); c, tg = camera(s); orbit(c, tg, [(0, az, el, d, (0, 0, 0))], 2); print('modèle', round(time.time() - t, 1)); t = time.time(); run(s, n, 1, *(int(os.environ.get('RES', 1000)),) * 2, out, [1]); print('rendu', round(time.time() - t, 1))
