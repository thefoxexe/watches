"""Les animations de l'application : la montre 10-10, modelée pour elle. python appli.py <sortie> <plan,plan…>   (ESSAI=1 : trois images)
Deux aiguilles, pas de trotteuse : les boucles se referment sans saut."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from base import *; import base
from montres import roue, rubis, spirale
Z = (0, 0, 0)
def groupe(n): g = empty(n); g.parent = None; base.ROOT = g; return g
def arete(name, w, L, b, y0, z, h, m):
    """Une aiguille à facettes, comme celles du logo : une arête au milieu, un contrepoids court."""
    p = empty(name); q = w * .34
    V = [(0, L, z), (w / 2, y0, z), (q / 2, 0, z), (q * .8, -b, z), (-q * .8, -b, z), (-q / 2, 0, z), (-w / 2, y0, z), (0, y0, z + h), (0, -b, z + h * .8), (0, L, z + .06)]
    fix(add(name, V, [(9, 7, 1, 0), (9, 0, 6, 7), (7, 2, 1), (7, 6, 5), (7, 8, 3, 2), (7, 5, 4, 8), (8, 4, 3), (0, 1, 2, 3, 4, 5, 6)], m, p, smooth=0, bevel=.03, seg=2)); return p
def aiguilles(m, z=.5):
    h, mi = arete('h', 1.9, 9.4, 2.5, 2.2, z, .42, m['or_']), arete('m', 1.7, 14.6, 3., 2.6, z + .55, .42, m['or_'])
    lathe('canon', [(0, z + 1.5), (.75, z + 1.5), (.95, z + 1.38), (.95, z + 1.1), (1.35, z + 1.1), (1.45, z + .98), (1.45, z)], m['or_'], 64); box('fente', 0, 0, 1.3, .16, z + 1.5, z + 1.505, m['noir'], rot=.5)
    turn(h, 305 * math.pi / 180); turn(mi, 60 * math.pi / 180); return h, mi
def cadran(m):
    c = mat('nuit', srgb('#070708'), 0, .62, **{'Specular IOR Level': .28}); t = c.node_tree; n = t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 9; tc = t.nodes.new('ShaderNodeTexCoord'); b = t.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value = .18; b.inputs['Distance'].default_value = .03
    t.links.new(tc.outputs['Object'], n.inputs['Vector']); t.links.new(n.outputs[0], b.inputs['Height']); t.links.new(b.outputs[0], t.nodes['Principled BSDF'].inputs['Normal'])
    lathe('cadran', [(0, 0), (17.2, 0), (17.2, -.5), (0, -.5)], c, smooth=30); ticks(60, 15.9, 16.6, .1, .004, m['blancp'], h=.012); ticks(12, 15.7, 16.6, .2, .004, m['blancp'], h=.014)
    for i in range(12):
        a = -i * TAU / 12
        for dx in ((-.75, .75) if i == 0 else (0,)):
            w, r0, r1 = .82, 11.6 if i % 3 else 10.9, 15.1; V = [(dx + x, y, zz) for x, y, zz in ((-w / 2, r0, 0), (w / 2, r0, 0), (w / 2, r1, 0), (-w / 2, r1, 0), (-w / 2, r0, .3), (w / 2, r0, .3), (w / 2, r1, .3), (-w / 2, r1, .3), (0, r0 + .3, .6), (0, r1 - .3, .6))]
            V = [(x * math.cos(a) - y * math.sin(a), x * math.sin(a) + y * math.cos(a), zz) for x, y, zz in V]; fix(add('index', V, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 8), (5, 6, 9, 8), (6, 7, 9), (7, 4, 8, 9)], m['or_'], smooth=0, bevel=.03, seg=2))
    text('10-10', 0, -6.6, .006, 2.1, m['blancp'], 'jost', sp=1.08)
def boite(m, fond=True):
    lathe('carrure', [(17.6, -7.2), (18.4, -7.2), (19.1, -6.4), (19.5, -5.2), (19.5, -.9), (19.2, -.5), (17.6, -.5), (17.6, -7.2)], m['acierb']); lugs(19.5, 20, 45, -5.6, -.8, m['acier'], lug=3.5, drop=3.2); crown(19.3, m['acier'], 2.9, 3, -3)
    if fond: lathe('fond', [(17.6, -7.2), (17.4, -7.8), (0, -7.8)], m['acierb'])
def lunette(m):
    m['verre'].node_tree.nodes['Math'].inputs[1].default_value = .13   # verre traité, comme sur une vraie
    lathe('lunette', [(19.3, -.5), (19.4, .3), (19.1, .9), (18.3, 1.6), (17.7, 1.7), (17.3, 1.5), (17.2, 0)], m['acier']); dome('verre', 17.3, 1.5, 1., m['verre'])
def mouvement(m, z=-2.):
    pl = brushed('pl', srgb('#3a3a3d'), .34, scale=(1, 40, 1)); lathe('platine', [(0, z - 2.4), (16.6, z - 2.4), (17, z - 2.1), (17, z - 1.3), (16.7, z - 1.1), (0, z - 1.1)], pl, smooth=30); R = []
    for r, n, x, y, d in ((5.2, 52, -7.5, 6.5, 5), (4.2, 42, 3.2, 9.6, 5), (3.4, 34, 9.8, 4.6, 4), (2.6, 24, 11.2, -2.2, 4), (6.2, 60, -7.2, -5.6, 6)): R.append((roue(r, n, z - 1, m['laiton'] if n % 3 else m['or_'], .45, d, c=(x, y)), r)); rubis(x, y, z - .1, m, .6)
    box('pont', -1.8, 2.4, 5.4, 25, z - .2, z + .3, pl, rot=.95, bevel=.25); rubis(-5.4, 0, z + .32, m, .7); rubis(3, 6, z + .32, m, .7)
    for x, y in ((-12, -3.6), (-11, 11), (9, 11.4), (0, -13.6), (13.4, 7), (13.6, -7)): lathe('vb', [(0, .5), (.9, .5), (1, .36), (1, 0)], m['bleui'], 32).location = (x, y, z - 1.1)
    return R, balancier(m, (3.8, -7.6, z - .6), 5.2)
def balancier(m, c=Z, r=10):
    k = r / 10; b = empty('bal', c); prism('serge', circ(10 * k), 0, .9 * k, m['or_'], hole=circ(8.9 * k), parent=b, bevel=.12 * k); box('bb', 0, 0, 1. * k, 18.2 * k, .15 * k, .65 * k, m['or_'], parent=b, bevel=.1 * k)
    for i in range(12): a = (i + .5) * TAU / 12; o = lathe('vis', [(0, 1.3 * k), (.5 * k, 1.3 * k), (.6 * k, 1.1 * k), (.6 * k, 0)], m['or_'], 24, parent=b); o.location = (*pol(9.9 * k, a), .45 * k); o.rotation_euler = (-math.pi / 2, 0, -a)
    spirale(6, 1.3 * k, 6.4 * k, 1.5 * k, .15 * k, .6 * k, m['bleui'], b); rubis(0, 0, 2.3 * k, m, 1. * k, b); return b
def doux(o, chemin, keys):
    for f, v in keys: setattr(o, 'location', v) if chemin == 'location' else setattr(o, 'rotation_euler', v); o.keyframe_insert(chemin, frame=f)
def boucle(cam, tgt, n, f):
    """La caméra suit f(u), u de 0 à 1, et revient d'où elle part."""
    for i in range(1, n + 2):
        az, el, d, t = f((i - 1) / n); a, e = math.radians(az), math.radians(el); cam.location = (t[0] + d * math.cos(e) * math.sin(a), t[1] - d * math.cos(e) * math.cos(a), t[2] + d * math.sin(e)); cam.keyframe_insert('location', frame=i); tgt.location = t; tgt.keyframe_insert('location', frame=i)
S, C = lambda u: math.sin(u * TAU), lambda u: math.cos(u * TAU); ease = lambda u: u * u * (3 - 2 * u)
def viseur(s, m, n):   # publier : la montre se présente, la lumière passe
    boite(m); cadran(m); aiguilles(m); lunette(m); strap(19.4, 16, 19.8, 62, -3.4, m['cuir'], stitch=m['or_']); studio(s); c, t = camera(s); boucle(c, t, n, lambda u: (-4 + 24 * S(u), 58 + 9 * C(u), 150, (0, 0, -1)))
def jour(s, m, n):   # What are you wearing? : 24 heures de lumière sur le cadran
    boite(m); cadran(m); aiguilles(m); lunette(m); strap(19.4, 16, 19.8, 62, -3.4, m['cuir'], stitch=m['or_']); studio(s, key=.3); c, t = camera(s); boucle(c, t, n, lambda u: (-30, 47, 78, (-1, 1.5, 0)))
    l = D.lights.new('soleil', 'SPOT'); l.shadow_soft_size = 1.6; l.spot_size = .5; o = D.objects.new('soleil', l); bpy.context.collection.objects.link(o); k = o.constraints.new('TRACK_TO'); k.target = t; k.track_axis = 'TRACK_NEGATIVE_Z'; k.up_axis = 'UP_Y'
    for i in range(1, n + 2):
        a = (i - 1) / n * math.pi; e = max(.06, math.sin(a) * .62); o.location = (150 * math.cos(a) * math.cos(e), 90 * math.cos(e), 150 * math.sin(e)); l.energy = 1.0e6 * math.sin(a) ** .8 if 0 < a < math.pi else 0; w = math.sin(a) ** .7; l.color = (1, .55 + .4 * w, .25 + .62 * w); o.keyframe_insert('location', frame=i); l.keyframe_insert('energy', frame=i); l.keyframe_insert('color', frame=i)
def eclate(s, m, n):   # la collection : la montre s'ouvre, pièce par pièce, et se referme
    G = []
    for h, f in ((-15, lambda: boite(m)), (-5, lambda: mouvement(m)), (6, lambda: cadran(m)), (13, lambda: aiguilles(m)), (22, lambda: lunette(m))): g = groupe('g'); r = f(); G.append((g, h, r))
    base.ROOT = None; studio(s); c, t = camera(s); R, b = G[1][2]
    for i in range(1, n + 2):
        u = (i - 1) / n; q = 0 if u < .06 else ease((u - .06) / .36) if u < .42 else 1 if u < .62 else ease((.98 - u) / .36) if u < .98 else 0
        for g, h, _ in G: g.location = (0, 0, h * q); g.keyframe_insert('location', frame=i)
        b.rotation_euler.z = 1.6 * math.sin(u * n / 12 * TAU); b.keyframe_insert('rotation_euler', frame=i)
        for j, (o, r) in enumerate(R): o.rotation_euler.z = (1 if j % 2 else -1) * u * 4.2 / r; o.keyframe_insert('rotation_euler', frame=i)
    boucle(c, t, n, lambda u: (-32 + 14 * S(u), 26 + 8 * C(u), 172, (0, 0, 0)))
def fond(s, m, n):   # fondateur : le dos de la montre, gravé à son numéro
    boite(m, False); a = brushed('dos', srgb('#a9a8a6'), .3, radial=True, amt=.1); o = lathe('dos', [(17.6, -7.2), (17.2, -7.9), (14.6, -8.1), (14.4, -7.9), (0, -7.9)], a, smooth=25); gr = mat('grave', srgb('#080808'), 0, .6); base.ROOT = p = empty('dessous', (0, 0, -7.9)); p.rotation_euler = (math.pi, 0, 0)
    text('N° 010', 0, -.2, .004, 5.6, m['or_'], 'jost', ext=.03, sp=1.02)
    for s_, a0 in (('10-10.WATCH', 0), ('10-10.WATCH', math.pi)):
        for i, ch in enumerate(s_): t_ = a0 + (i - (len(s_) - 1) / 2) * .142; text(ch, *pol(12.2, t_), .004, 1.75, gr, 'jost', rot=-t_)
    ticks(60, 15.4, 16.3, .16, .06, gr, h=.01); base.ROOT = None
    for i in range(6): t_ = (i + .5) * TAU / 6; box('encoche', *pol(16.6, t_), 1.6, 1.3, -8.0, -7.6, gr, rot=-t_)
    strap(19.4, 16, 19.8, 62, -3.4, m['cuir'], curl=.7); tout = empty('tout')
    for q in list(D.objects):
        if q.parent is None and q is not tout: q.parent = tout
    tout.rotation_euler = (math.pi, 0, 0); studio(s); c, t = camera(s); boucle(c, t, n, lambda u: (-6 + 26 * S(u), 60 + 9 * C(u), 142, (0, 0, 7)))
def bal(s, m, n):   # l'attente : un vrai balancier et son spiral
    b = balancier(m); studio(s); c, t = camera(s)
    for i in range(1, n + 2): b.rotation_euler.z = 2.2 * S((i - 1) / n); b.keyframe_insert('rotation_euler', frame=i)
    boucle(c, t, n, lambda u: (0, 74, 66, (0, 0, 0)))
def ouverture(s, m, n):   # l'ouverture : les aiguilles à midi s'écartent et forment le logo
    h, mi = aiguilles(m); studio(s); c, t = camera(s); c.data.dof.use_dof = False; boucle(c, t, n, lambda u: (0, 80, 84, (0, 4.6, 0)))
    for i in range(1, n + 1):
        u = min(1, (i - 1) / (n - 6)); q = 1 - (1 - u) ** 3; q += .035 * math.sin(u * math.pi * 3) * (1 - u); turn(h, -q * 55 * math.pi / 180, i); turn(mi, q * 60 * math.pi / 180, i)
P = dict(viseur=(viseur, 96, 640), jour=(jour, 96, 640), eclate=(eclate, 120, 640), fond=(fond, 96, 640), bal=(bal, 24, 240), ouverture=(ouverture, 24, 480))
if __name__ == '__main__':
    out, L = sys.argv[1], sys.argv[2].split(','); E = os.environ.get('ESSAI')
    for k in L:
        f, n, q = P[k]; s = reset(); base.ROOT = None; base.FONTS.clear(); s.cycles.samples = int(os.environ.get('SPP', 12)); f(s, M(), n); s.camera.data.dof.aperture_fstop = .09
        if k in ('bal', 'ouverture'): s.render.film_transparent = True; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'
        run(s, k, n, q, q, out, (1, n // 3, n // 2 + 4) if E else range(1, n + 1, 2) if k in ('viseur', 'jour', 'fond') else None)
