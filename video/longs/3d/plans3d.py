"""Les plans 3D : python plans3d.py <sortie> <plan,plan…>   (ESSAI=1 : trois petites images par plan ; PART=i/n)
15 images par seconde, carré : la vidéo les recadre pour le 16/9 comme pour le 9/16."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from base import *; import montres, base
N = 75; Z = (0, 0, 0)
# plan : modèle, [(moment, azimut, hauteur, distance, point visé)], genre d'aiguille des secondes
P = {
 'fleche': ('ck2915', [(0, -48, 24, 62, (-5, 3, 1)), (.45, -26, 40, 100, (-2, 1, 0)), (1, 8, 58, 142, Z)], 'balaie'),
 'lune': ('speedmaster', [(0, -38, 20, 58, (-6, 5, 1)), (.4, -22, 34, 96, (-2, 2, 0)), (1, 16, 56, 140, Z)], 'balaie'),
 'chrono': ('speedmaster', [(0, -10, 64, 60, (0, 2, 0)), (1, 14, 52, 74, (0, 0, 0))], 'chrono'),
 'bond': ('seamaster', [(0, -44, 22, 66, (-4, 6, 1)), (.45, -20, 40, 104, (0, 1, 0)), (1, 14, 58, 150, Z)], 'quartz'),
 'swatch': ('moonswatch', [(0, -34, 26, 74, (-3, 4, 1)), (1, 16, 60, 142, Z)], 'quartz'),
 'calatrava': ('calatrava', [(0, -40, 24, 46, (-3, 4, 1)), (.45, -20, 42, 80, (-1, 1, 0)), (1, 12, 60, 112, Z)], 'balaie'),
 'nautilus': ('nautilus', [(0, 42, 20, 60, (6, 4, 1)), (.45, 20, 40, 96, (2, 1, 0)), (1, -16, 58, 138, Z)], ''),
 'tiffany': ('tiffany', [(0, -36, 26, 62, (0, -4, 0)), (.45, -20, 44, 96, (0, 0, 0)), (1, 14, 60, 138, Z)], 'balaie'),
 'couronne': ('pocheb', [(0, -30, 24, 62, (0, 28, -1)), (.5, -12, 36, 92, (0, 20, 0)), (1, 10, 58, 168, (0, 5, 0))], 'remonte'),
 'santos': ('santos', [(0, -46, 22, 44, (-6, 6, 1)), (.45, -24, 40, 80, (-1, 1, 0)), (1, 12, 58, 112, Z)], ''),
 'tank': ('tank', [(0, 44, 18, 48, (8, 5, 0)), (.45, 24, 38, 86, (2, 2, 0)), (1, -14, 60, 118, Z)], ''),
 'must': ('must', [(0, -40, 20, 56, (-4, 6, 1)), (1, 14, 58, 118, Z)], ''),
 'crash': ('crash', [(0, 34, 26, 48, (6, 3, 0)), (.45, 18, 44, 84, (2, 0, 0)), (1, -14, 62, 124, Z)], ''),
 'astron': ('astron', [(0, -44, 22, 54, (-6, 6, 1)), (.45, -22, 40, 90, (-1, 1, 0)), (1, 14, 58, 126, Z)], 'quartz'),
 'pogue': ('pogue', [(0, -38, 24, 62, (-4, 4, 2)), (.45, -18, 42, 100, (-1, 1, 0)), (1, 16, 58, 152, Z)], 'chrono'),
 'tuna': ('tuna', [(0, -48, 18, 80, (-8, 4, 2)), (.45, -24, 38, 122, (-2, 1, 0)), (1, 12, 56, 168, Z)], 'balaie'),
 'neige': ('snowflake', [(0, -32, 28, 58, (-3, 2, 1)), (.45, -18, 44, 98, (0, 1, 0)), (1, 14, 60, 146, Z)], 'glisse'),
 'souscription': ('souscription', [(0, -40, 22, 72, (-8, 4, 0)), (.45, -20, 42, 124, (-2, 2, 0)), (1, 10, 64, 186, (0, 5, 0))], 'heure'),
 'tourbillon': ('tourbillon', [(0, -40, 26, 62, (0, 0, 1)), (1, 30, 46, 92, (0, 0, 0))], 'tourbillon'),
 'antoinette': ('marie', [(0, -44, 26, 78, (-6, 2, -2)), (.45, -20, 44, 130, (0, 0, 0)), (1, 14, 64, 200, (0, 6, 0))], 'marie'),
 'rouages': ('marie', [(0, -30, 32, 58, (-6, 8, -2)), (1, 12, 46, 72, (6, -4, -2))], 'marie'),
 'naples': ('naples', [(0, 36, 22, 46, (4, 4, 1)), (.45, 18, 40, 78, (1, 1, 0)), (1, -12, 60, 108, (0, -1, 0))], '')}
def anime(R, k, n):
    s = R.get('s')
    if k in ('balaie', 'glisse', 'chrono') and s:
        a0 = -s.rotation_euler.z; turn(s, a0, 1); turn(s, a0 + n / 15 * TAU / 60, n); linear(s)
    if k == 'chrono' and R.get('petite'): q = R['petite']; turn(q, 4.2, 1); turn(q, 4.2 + n / 15 * TAU / 60, n); linear(q)
    if k == 'quartz' and s:
        for i in range(n // 15 + 1): turn(s, i * TAU / 60, max(1, i * 15 + 1)); turn(s, i * TAU / 60, min(n, i * 15 + 14))
        linear(s)
    if k == 'heure': turn(R['h'], 9.9 * TAU / 12, 1); turn(R['h'], 10.35 * TAU / 12, n)
    if k == 'remonte':
        c = R['cour']
        for f, a in ((1, 0), (18, 1.5), (26, 1.5), (44, 3.), (52, 3.), (n, 4.4)): c.rotation_euler.x = a; c.keyframe_insert('rotation_euler', frame=f)
    if k in ('tourbillon', 'marie'):
        b = R['bal']; W = 7.5
        for f in range(1, n + 1): b.rotation_euler.z = 1.5 * math.sin(f / W * math.pi); b.keyframe_insert('rotation_euler', frame=f)
    if k == 'tourbillon':
        for f in range(1, n + 1): R['cage'].rotation_euler.z = -int(f / W * 2) * .035 - .2; R['cage'].keyframe_insert('rotation_euler', frame=f); R['ech'].rotation_euler.z = -int(f / W * 2) * TAU / 30; R['ech'].keyframe_insert('rotation_euler', frame=f)
    if k == 'marie':
        for i, (o, r) in enumerate(R['roues']): v = (1 if i % 2 else -1) * 3.2 / r; o.rotation_euler.z = 0; o.keyframe_insert('rotation_euler', frame=1); o.rotation_euler.z = v; o.keyframe_insert('rotation_euler', frame=n); linear(o)
if __name__ == '__main__':
    out, L = sys.argv[1], sys.argv[2].split(','); E = os.environ.get('ESSAI'); q = 340 if E else int(os.environ.get('RES', 960))
    for name in L:
        mod, keys, k = P[name]; keys = [(u, a, e + (7 if u == 0 else 0), d * (.88 if u == 1 else 1), t) for u, a, e, d, t in keys]; s = reset(); s.cycles.samples = 5 if E else int(os.environ.get('SPP', 8)); base.ROOT = None; base.FONTS.clear(); m = M(); R = getattr(montres, mod)(m); st = R.get('strap', 'cuir')
        if st: strap(19.4, 16, 19.6, 62, -1.2, m['cuir'] if st == 'cuir' else m['mat'], stitch=m['creme'] if st == 'cuir' else None)
        studio(s); c, tg = camera(s); c.data.dof.aperture_fstop = .035; orbit(c, tg, keys, N); anime(R, k, N); run(s, name, N, q, q, out, (1, 34, 75) if E else None if name in ('tourbillon', 'antoinette', 'rouages') else range(1, N + 1, 2))
