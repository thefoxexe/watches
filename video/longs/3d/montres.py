"""Les montres, une fonction par référence. Chacune rend ses aiguilles : (heures, minutes, secondes, autres)."""
from base import *
import base
def poser(h, m, s=None, t=(10, 9, 0)):
    H, Mi, S = t; turn(h, (H % 12 + Mi / 60 + S / 3600) * TAU / 12); turn(m, (Mi + S / 60) * TAU / 60)
    if s: turn(s, S * TAU / 60)
def baton(w, L, b=2.2, tip=.35): return [(-w / 2, -b), (w / 2, -b), (w / 2, L - tip), (0, L), (-w / 2, L - tip)]
def dauphine(w, L, b=1.6): return [(0, -b), (w / 2, w * .4), (0, L), (-w / 2, w * .4)]
def feuille(w, L, n=14, b=2.): P = [(w / 2 * math.sin(math.pi * u ** .72), -b + (L + b) * u) for u in (i / n for i in range(n + 1))]; return P + [(-x, y) for x, y in P[-2:0:-1]]
def compteur(x, y, r, n, big, M, nums, ink, dk, z=0):
    lathe('compteur', [(0, z + .012), (r * .97, z + .012), (r, z + .05)], dk, 96).location = (x, y, 0)
    ticks(n, r * .8, r * .94, .1, z + .02, ink, center=(x, y), h=.02); ticks(big, r * .72, r * .94, .2, z + .02, ink, center=(x, y), h=.025)
    for a, s in nums: X, Y = pol(r * .52, a * TAU); text(s, x + X, y + Y, z + .02, r * .34, ink, 'jost')
def speedmaster(m, cols=None):
    c = cols or {}; ac, ab = c.get('case', m['acier']), c.get('caseb', m['acierb']); dk = c.get('dial', m['mat']); ink = c.get('ink', m['blancp']); bi = c.get('bink', ink); bz = c.get('bez', m['noir']); lu = c.get('lume', m['lume'])
    lathe('carrure', [(0, -4.6), (14, -4.6), (17.6, -4.2), (18.6, -3.4), (19.6, -1.6), (19.9, .2), (19.2, 1.5), (18.3, 2.2), (17, 2.3)], ac); lugs(19.9, 20, 47.5, -3.4, 1.9, ac, lug=3.6, drop=4)
    if not c.get('fleche'):
        for sg in (-1, 1): fix(prism('garde', [(18.6, sg * 1.75), (21.3, sg * 1.75), (20.9, sg * 3.6), (18.2, sg * 8.4), (15.5, sg * 9)], -2.6, 1.1, ac, bevel=.3))
    lathe('lunette', [(18.6, 1.9), (20, 2.1), (20.1, 2.5), (19.6, 2.9), (19.45, 2.95)], ac); lathe('insert', [(19.45, 2.95), (15.9, 3.75), (15.9, 2)], bz)
    import mathutils; zi = lambda r: 3.75 + (15.9 - r) * .8 / 3.55 + .04
    for v in (500, 400, 300, 250, 225, 200, 190, 180, 170, 160, 150, 140, 130, 120, 110, 100, 95, 90, 85, 80, 75, 70, 65, 60):
        a = 3600 / v / 60 * TAU
        if v >= 100 or v % 10 == 0 or v in (75, 65, 85, 95): X, Y = pol(17.7, a); text(str(v), X, Y, zi(17.7), 1.45 if v < 200 else 1.3, bi, 'barlow', rot=-a, tilt=-.22)
        X, Y = pol(16.45, a); lathe('p', [(0, .05), (.17, .05), (.17, 0)], bi, 16).location = (X, Y, zi(16.45))
    for i, ch in enumerate('TACHYMETRE'): a = (.95 + i * .62) / 60 * TAU; X, Y = pol(17.7, a); text(ch, X, Y, zi(17.7), 1.25, bi, 'barlow', rot=-a, tilt=-.22)
    lathe('cadran', [(0, 0), (12.3, 0), (12.35, .28), (15.9, .5)], dk); lathe('rehaut', [(15.9, .4), (16, 2.6)], bz)
    ticks(300, 14.55, 15.05 + .35, .07, .5, ink, skip=lambda i: i % 5 == 0, h=.02); ticks(60, 14.2, 15.4, .11, .5, ink, h=.02)
    ticks(12, 9.4, 13.7, .95, .35, lu, skip=lambda i: i in (0, 3, 6, 9), h=.12); [box('i0', sx * .62, 12.4, .8, 2.7, .3, .46, lu) for sx in (-1, 1)]; [box('ix', *pol(13.1, a * TAU), .95, 1.35, .3, .46, lu, rot=-a * TAU) for a in (.25, .5, .75)]
    compteur(-7.1, 0, 3.7, 60, 12, m, [(1 / 3, '20'), (2 / 3, '40'), (0, '60')], ink, dk); compteur(7.1, 0, 3.7, 30, 6, m, [(1 / 3, '10'), (2 / 3, '20'), (0, '30')], ink, dk); compteur(0, -7.1, 3.7, 24, 12, m, [(.25, '3'), (.5, '6'), (.75, '9'), (0, '12')], ink, dk)
    text('Ω', 0, 9.6, .02, 2.3, ink, 'serif'); text(c.get('nom', 'OMEGA'), 0, 7.5, .02, c.get('nt', 1.55), ink, 'jost', sp=1.1); text('Speedmaster', 0, 5.5, .02, 1.75, ink, 'plume'); c.get('fleche') or text(c.get('l2', 'PROFESSIONAL'), 0, 4.0, .02, .82, ink, 'jost', sp=1.15); text('SWISS  MADE', 0, -14.75, .52, .55, ink, 'jost')
    w = c.get('hand', m['blancp']); s1 = hand('petite', baton(.34, 3.1, .8), .12, w, .1, hub=.4, center=(-7.1, 0)); m30 = hand('m30', baton(.34, 3.1, .8), .12, w, .1, hub=.4, center=(7.1, 0)); h12 = hand('h12', baton(.34, 3., .8), .12, w, .1, hub=.4, center=(0, -7.1))
    h = hand('h', [(-.4, -2), (.4, -2), (.4, 4.6), (1.9, 3.9), (0, 9.6), (-1.9, 3.9), (-.4, 4.6)], .75, w, .16, [(1.15, 4.75), (0, 8.4), (-1.15, 4.75), (0, 5.35)], lu, hub=1.1) if c.get('fleche') else hand('h', baton(1.25, 9.2), .75, w, .16, [(-.4, 3.4), (.4, 3.4), (.4, 8.6), (-.4, 8.6)], lu, hub=1.1); mi = hand('m', baton(1.1, 14), 1.1, w, .16, [(-.34, 3.4), (.34, 3.4), (.34, 13.3), (-.34, 13.3)], lu, hub=1.)
    s = hand('s', [(-.13, -3), (-.75, -3.4), (-.75, -4.8), (.75, -4.8), (.75, -3.4), (.13, -3), (.13, 10.2), (.55, 11), (0, 13.2), (-.55, 11), (-.13, 10.2)], 1.45, w, .12, hub=.8)
    dome('verre', 15.95, 3.3, 1.7, m['verre']); crown(19.6, ac, 3, 3, -.6); pusher(19, ac, 2, 3.4, -.6, .47); pusher(19, ac, 2, 3.4, -.6, -.47); turn(s1, 4.2); turn(m30, 0); turn(h12, 0); poser(h, mi, t=(10, 9, 0)); return dict(h=h, m=mi, s=s, petite=s1, m30=m30, h12=h12)

def ck2915(m): return {**speedmaster(m, dict(fleche=1, bez=brushed('bza', srgb('#c4c1bb'), .3, radial=True), bink=m['encre'], hand=m['acier'], lume=m['creme'])), 'ref': 1}
def moonswatch(m):
    g = mat('bio', srgb('#8d8f92'), 0, .5); d = mat('biod', srgb('#6f7174'), 0, .6); return {**speedmaster(m, dict(case=g, caseb=g, dial=d, nom='OMEGA × SWATCH', nt=1.05, l2='MOONSWATCH')), 'strap': 'noir'}
ROM = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']
def romains(r, size, z, m, f='serif', sx=.8, skip=(), place=None, **k):
    for i, t in enumerate(ROM):
        if i in skip: continue
        a = i * TAU / 12; x, y = place(a) if place else pol(r, a); text(t, x, y, z, size, m, f, rot=-a, sx=sx, **k)
def vagues(m):
    n = mat('vagues', srgb('#0e3f8f'), .35, .22); t = n.node_tree; w = t.nodes.new('ShaderNodeTexWave'); w.bands_direction = 'Y'; w.inputs['Scale'].default_value = .36; w.inputs['Distortion'].default_value = 5.5; w.inputs['Detail'].default_value = 0; w.inputs['Detail Scale'].default_value = .55; tc = t.nodes.new('ShaderNodeTexCoord'); b = t.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value = .8; b.inputs['Distance'].default_value = .16; t.links.new(tc.outputs['Object'], w.inputs[0]); t.links.new(w.outputs[1], b.inputs['Height']); t.links.new(b.outputs[0], t.nodes['Principled BSDF'].inputs['Normal']); return n
def point(x, y, r, z, m, h=.14, ring=None):
    lathe('pt', [(0, h), (r * .85, h), (r, h - .05), (r, 0)], m, 40).location = (x, y, z)
    if ring: lathe('ptr', [(r * 1.0, h + .03), (r * 1.18, h + .03), (r * 1.2, 0)], ring, 40).location = (x, y, z)
def date(x, y, w, h, s, z, m, fond, ink, cadre=None, size=1.7): box('date', x, y, w, h, z, z + .03, fond); text(s, x, y - .02, z + .035, size, ink, 'jost'); cadre and prism('cadre', [(x + a * (w / 2 + .25), y + b * (h / 2 + .25)) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))], z, z + .12, cadre, hole=[(x + a * w / 2, y + b * h / 2) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
def seamaster(m):
    """Omega Seamaster 300M, réf. 2541.80 : 41 mm, cadran à vagues, aiguilles squelette."""
    ac, lu = m['acier'], m['lume']; bl = mat('blz', srgb('#0b2f74'), .3, .2, **{'Coat Weight': .6})
    lathe('carrure', [(0, -4.6), (15, -4.6), (18.6, -3.8), (19.9, -2), (20, .4), (19.4, 1.6), (18, 2)], ac); lugs(20, 20, 47, -3.6, 1.5, m['acierb'], lug=4, drop=4)
    P = [(lambda q: (q * math.cos(t), q * math.sin(t)))(20.2 - .75 * max(0, math.cos(t * 12)) ** 6) for t in (i * TAU / 480 for i in range(480))]; prism('lun', P, 1.7, 3.4, ac, hole=circ(15.6, 480), bevel=.15)
    lathe('insert', [(18.7, 3.45), (15.7, 3.7), (15.7, 3)], bl)
    for i in range(1, 60):
        a = i * TAU / 60
        if i % 10 == 0: text(str(i), *pol(17.2, a), 3.62, 2.3, m['blancp'], 'jostg', rot=-a)
        elif i % 5 == 0: box('b', *pol(17.2, a), .8, 1.9, 3.5, 3.64, m['blancp'], rot=-a)
        elif i < 20: box('b', *pol(17.5, a), .22, 1., 3.5, 3.63, m['blancp'], rot=-a)
    prism('tri', [(-1.2, 18.3), (0, 16), (1.2, 18.3)], 3.4, 3.62, m['blancp'], smooth=0); point(0, 17.6, .55, 3.5, lu)
    lathe('cadran', [(0, 0), (15.6, 0)], vagues(m), smooth=0); lathe('rehaut', [(15, .05), (15.6, 2.9)], bl); ticks(60, 14.2, 14.9, .14, .02, m['blancp'])
    for i in range(12):
        a = i * TAU / 12
        if i in (3,): continue
        if i in (0,): prism('i12', [(-1.1, 13.6), (1.1, 13.6), (.7, 10.4), (-.7, 10.4)], 0, .2, lu)
        elif i in (6, 9): box('i', *pol(12.2, a), 1.2, 2.8, 0, .2, lu, rot=-a)
        else: point(*pol(12.7, a), .98, 0, lu, .2, ac)
    date(12, 0, 2.6, 2.1, '7', .02, m, m['blancp'], m['encre'], ac)
    text('Ω', 0, 8.4, .03, 2.2, m['blancp'], 'serif'); text('OMEGA', 0, 6.5, .03, 1.4, m['blancp'], 'jost', sp=1.1); text('Seamaster', 0, -5.2, .03, 1.9, m['rouge'], 'plume'); text('PROFESSIONAL', 0, -6.8, .03, .8, m['blancp'], 'jost'); text('300m/1000ft', 0, -8, .03, .85, m['blancp'], 'jost')
    def sq(L, w): return hand('hs', [(-.35, -2.4), (.35, -2.4), (.35, 1.6), (w, 3.6), (w, L - 2), (0, L), (-w, L - 2), (-w, 3.6), (-.35, 1.6)], 0, ac, .16, [(-w * .55, L - 4.4), (w * .55, L - 4.4), (w * .55, L - 2.1), (0, L - .8), (-w * .55, L - 2.1)], lu, hub=.9)
    h, mi = sq(9.4, 1.15), sq(13.6, .95); h.location.z = .7; mi.location.z = 1.05
    for o, L, w in ((h, 9.4, 1.15), (mi, 13.6, .95)): prism('vide', [(-w * .5, 3.9), (w * .5, 3.9), (w * .5, L - 5), (-w * .5, L - 5)], .1, .175, vagues(m), parent=o, smooth=0)
    s = hand('s', [(-.1, -4.5), (.1, -4.5), (.1, 14), (-.1, 14)], 1.45, m['rouge'], .1, hub=.7); point(0, 10.2, .7, 1.5, lu, .1, ac); q = [D.objects[o.name] for o in D.objects if o.name.startswith('pt')][-2:]
    for o in q: o.parent = s; o.location = (0, 10.2, 1.5)
    dome('verre', 15.7, 3.3, .5, m['verre']); crown(20, ac, 3.1, 3.6, -.8); crown(20, ac, 2.1, 2.6, -.8, a=math.radians(150)); bracelet(20, 18, 22.6, -1.6, m['acierb'], ac, 9, 4.2, ((-.4, .2), (-.24, .1), (0, .36), (.24, .1), (.4, .2)), 2.6); poser(h, mi, s); return dict(h=h, m=mi, s=s, strap=None)
def calatrava(m):
    """Patek Philippe Calatrava, réf. 96 : 31 mm, 1932."""
    o_ = m['or_']; cad = brushed('argent', srgb('#d9d3c6'), .38, radial=True, amt=.06)
    lathe('carrure', [(0, -3.6), (12, -3.6), (14.4, -2.6), (15.2, -1), (15.3, .4), (15, .9), (14.6, 1)], o_); lathe('lunette', [(14.9, .9), (14.7, 1.7), (14.5, 1.8), (13, 1.9), (12.8, 1.7), (12.8, .3)], m['orb']); lugs(15.3, 18, 38.5, -2.6, .7, o_, lug=2.6, drop=3)
    lathe('cadran', [(0, 0), (12.9, 0)], cad, smooth=0)
    for i in range(12):
        a = i * TAU / 12
        if i != 6: prism('ix', [((x * math.cos(-a) - y * math.sin(-a)), (x * math.sin(-a) + y * math.cos(-a))) for x, y in ((-.42, 11.6), (.42, 11.6), (.3, 7.9 if i % 3 else 7.2), (0, 7.4 if i % 3 else 6.7), (-.3, 7.9 if i % 3 else 7.2))], 0, .3, o_, bevel=.1)
    ticks(60, 12.05, 12.4, .12, .005, m['encre']); lathe('sec', [(0, -.02), (3.7, .015), (3.8, .03)], cad).location = (0, -6.6, .01); ticks(60, 3., 3.5, .06, .03, m['encre'], center=(0, -6.6)); ticks(12, 2.7, 3.5, .1, .03, m['encre'], center=(0, -6.6)); [text(t, x, -6.6 + y, .04, .95, m['encre'], 'jost') for t, x, y in (('60', 0, 2), ('30', 0, -2), ('15', 2, 0), ('45', -2, 0))]
    text('PATEK PHILIPPE', 0, 4.9, .02, .98, m['encre'], 'jost', sp=1.05); text('GENÈVE', 0, 3.7, .02, .72, m['encre'], 'jost', sp=1.1)
    h, mi = hand('h', dauphine(1.9, 7.6), .55, o_, .2, hub=.7), hand('m', dauphine(1.6, 11.4), .9, o_, .2, hub=.65); s = hand('s', [(-.06, -1), (.06, -1), (.06, 3.2), (-.06, 3.2)], .1, o_, .06, center=(0, -6.6), hub=.3)
    dome('verre', 12.9, 1.75, .9, m['verre']); crown(15, o_, 1.9, 2.1, -.9); strap(17.4, 14, 16.6, 62, -1.2, m['cuirb'], stitch=m['creme']); poser(h, mi, s, (10, 9, 25)); return dict(h=h, m=mi, s=s, strap=None)
def octo(r, k, n=160):
    P = []
    for i in range(n): t = i * TAU / n + TAU / 16; u = (t % (TAU / 8)) - TAU / 16; o = 1 / math.cos(u) * math.cos(TAU / 16) * 1.045; q = r * (o * k + (1 - k)); P.append((q * math.cos(t - TAU / 16 * 1), q * math.sin(t - TAU / 16)))
    return P
def loft(name, rings, m, **k):
    """Des contours empilés (même nombre de points) reliés entre eux."""
    n = len(rings[0][0]); V = [(x, y, z) for P, z in rings for x, y in P]; F = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(rings) - 1) for i in range(n)]; o = add(name, V, F, m, **k); return o
def rainures(r, pas, m, z=0):
    V, F = [], []; n = int(r / pas) + 1
    for j in range(-n, n + 1):
        y = j * pas
        for y0, y1, z0, z1 in ((y - pas * .42, y + pas * .42, z, z), (y + pas * .42, y + pas * .47, z, z - .13), (y + pas * .47, y + pas * .53, z - .13, z - .13), (y + pas * .53, y + pas * .58, z - .13, z)):
            q = [math.sqrt(max(0, r * r - w * w)) for w in (y0, y1)]
            if min(q) <= 0: continue
            b = len(V); V += [(-q[0], y0, z0), (q[0], y0, z0), (q[1], y1, z1), (-q[1], y1, z1)]; F.append((b, b + 1, b + 2, b + 3))
    return add('rainures', V, F, m, smooth=0)
def nautilus(m, fond=None, tiffany=False):
    """Patek Philippe Nautilus, réf. 3700/1A : 42 mm, dessinée par Gerald Genta, 1976."""
    ac, ab, lu = m['acier'], m['acierb'], m['lume']; r = 13.9
    loft('carrure', [(octo(17.5, .4), -3.4), (octo(18.7, .45), -2.6), (octo(18.8, .45), -.4), (octo(18.5, .45), .1)], ab)
    for sx in (-1, 1): fix(prism('oreille', [(sx * a, b) for a, b in ((16.5, -6.6), (19.4, -6), (20.6, -4.4), (20.9, 0), (20.6, 4.4), (19.4, 6), (16.5, 6.6))], -2.6, .3, ab, bevel=.4))
    loft('lunette', [(octo(18.4, .5), .05), (octo(18.45, .5), .9), (octo(17.7, .5), 1.7)], ac); loft('lunette2', [(octo(17.7, .5), 1.7), (octo(14.6, .3), 1.75)], ab); loft('lunette3', [(octo(14.6, .3), 1.75), (circ(14.05), 1.2), (circ(13.9), 0)], ac)
    c = mat('nuit', srgb('#152238'), .55, .27) if not fond else mat('ciel', srgb('#7fd6d3'), .0, .3); rainures(r, 1.52, c)
    for i in range(12):
        a = i * TAU / 12
        if i == 3: continue
        for dx in ((-.85, .85) if i == 0 else (0,)): x, y = pol(11.1, a); g = 3.4 if i else 3.2; box('ix', x + dx, y, .95, g, .02, .3, ac, rot=-a, bevel=.1); box('ixl', x + dx, y, .55, g - .5, .28, .33, lu, rot=-a)
    ticks(60, 13.15, 13.6, .1, .01, m['blancp']); date(11.2, 0, 2.7, 2.2, '11' if tiffany else '19', .02, m, m['blancp'] if tiffany else m['noir'], m['encre'] if tiffany else m['blancp'], ac, 1.6)
    text('PATEK PHILIPPE', 0, 6.4, .02, 1.12, m['encre'] if tiffany else m['blancp'], 'jost', sp=1.05); text('GENEVE', 0, 5.1, .02, .75, m['encre'] if tiffany else m['blancp'], 'jost', sp=1.1)
    if tiffany: text('TIFFANY & CO.', 0, -6.3, .02, 1.05, m['encre'], 'serif', sp=1.05)
    f = lambda L, w: [(-w, -2), (w, -2), (w, L - w)] + [(w * math.cos(t), L - w + w * math.sin(t)) for t in (math.pi * j / 10 for j in range(1, 10))] + [(-w, L - w)]
    g = lambda L, w: [(-w * .5, 2.6), (w * .5, 2.6), (w * .5, L - w * 1.1), (0, L - w * .7), (-w * .5, L - w * 1.1)]
    h, mi = hand('h', f(8.6, .75), .6, ac, .18, g(8.6, .75), lu, hub=1), hand('m', f(12.6, .65), .95, ac, .18, g(12.6, .65), lu, hub=.9); s = hand('s', [(-.1, -4), (.1, -4), (.07, 13), (-.07, 13)], 1.3, ac, .08, hub=.6) if tiffany else None
    prism('verre', circ(14.05), 1.2, 1.45, m['verre'], bevel=.1); crown(20.4, ac, 2.6, 2.2, -1.2, teeth=30)
    bracelet(25, 18, 17.4, -1.3, ab, ac, 12, 3.6, ((-.35, .3), (0, .36), (.35, .3)), 2.4); box('at', 0, 18.4, 25, 4, -2.6, -.2, ab, bevel=.4); box('at', 0, -18.4, 25, 4, -2.6, -.2, ab, bevel=.4); poser(h, mi, s, (10, 9, 34)); return dict(h=h, m=mi, s=s, strap=None)
def tiffany(m): return nautilus(m, 1, True)
def rrect(w, h, r, n=40): P = [(sx * (w / 2 - r) + r * math.cos(t0 + j * math.pi / 2 / (n - 1)), sy * (h / 2 - r) + r * math.sin(t0 + j * math.pi / 2 / (n - 1))) for sx, sy, t0 in ((1, 1, 0), (-1, 1, math.pi / 2), (-1, -1, math.pi), (1, -1, 1.5 * math.pi)) for j in range(n)]; return P
def carre(w, h, skip=1.):
    """Où poser un chiffre sur un cadran rectangulaire."""
    def f(a): s, c = math.sin(a), math.cos(a); k = min(w / max(1e-6, abs(s)), h / max(1e-6, abs(c))); return s * k, c * k
    return f
def romcarre(w, h, size, z, m, sx=.62, skip=()):
    f = carre(w, h)
    for i, t in enumerate(ROM):
        if i in skip: continue
        a = i * TAU / 12; x, y = f(a); text(t, x, y, z, size, m, 'serif', rot=-a, sx=sx)
def chemin(w, h, z, m, n=60, d=.55):
    V, F = [], []; f = carre(w, h); g = carre(w - d, h - d); q = .1
    for i in range(n):
        a = i * TAU / n; x0, y0 = f(a); x1, y1 = g(a); dx, dy = x1 - x0, y1 - y0; l = math.hypot(dx, dy); nx, ny = -dy / l * q / 2 * (2.2 if i % 5 == 0 else 1), dx / l * q / 2 * (2.2 if i % 5 == 0 else 1); b = len(V); V += [(x0 + nx, y0 + ny, z), (x0 - nx, y0 - ny, z), (x1 - nx, y1 - ny, z), (x1 + nx, y1 + ny, z)]; F.append((b, b + 1, b + 2, b + 3))
    add('chemin', V, F, m, smooth=0)
    for e in (0, d): prism('filet', rrect(2 * w - 2 * e + .1, 2 * h - 2 * e + .1, .05, 4), z - .01, z + .01, m, hole=rrect(2 * w - 2 * e - .06, 2 * h - 2 * e - .06, .05, 4), smooth=0)
def cabochon(x, m, z=0, r=1.5):
    s = mat('saphir', srgb('#0d2fa8'), 0, .04, **{'Coat Weight': 1, 'Emission Color': (*srgb('#0d2fa8'), 1), 'Emission Strength': .25}); crown(x, m, r, 1.6, z, teeth=20); o = lathe('cab', [(r * .8 * math.cos(t), 1.6 + 1.5 * math.sin(t)) for t in (math.pi / 2 * j / 10 for j in range(11))], s, 32); o.rotation_euler = (0, math.pi / 2, 0); o.location = (x, 0, z)
def tank(m, rouge=False):
    """Cartier Tank : deux brancards parallèles, dessinée en 1917."""
    o_ = m['or_']; W, H = 23.5, 30.5; b = 3.5; cr = mat('burg', srgb('#5b0a16'), .0, .12, **{'Coat Weight': 1}) if rouge else mat('argente', srgb('#ece7da'), 0, .42)
    for sx in (-1, 1): fix(prism('brancard', rrect(b, H, 1.2, 12), -3.2, 1.2, o_, bevel=.55, seg=4)); D.objects[-1] if False else None; [setattr(o, 'location', (sx * (W / 2 - b / 2), 0, 0)) for o in D.objects if o.name.startswith('brancard') and o.location.x == 0]
    box('fond', 0, 0, W - 2 * b + .4, 24.4, -2.8, -.2, m['orb']); 
    for sy in (-1, 1): box('trav', 0, sy * 12.2, W - 2 * b + .2, 1.5, -2.6, .7, m['orb'], bevel=.25)
    box('cadran', 0, 0, 16.6, 23, -.2, 0, cr); w, h = 8.0, 11.2
    if not rouge: romcarre(w - 1.75, h - 1.9, 3., .012, m['encre'], .6); chemin(5.1, 7.7, .015, m['encre'])
    text('Cartier', 0, 4.6 if not rouge else 6.4, .015, 1.75 if not rouge else 2.1, m['encre'] if not rouge else o_, 'garamond', sp=1.02)
    gl = m['bleui'] if not rouge else o_; h_ = hand('h', feuille(1.15, 5.2, b=1.2), .4, gl, .14, hub=.55); mi = hand('m', feuille(.95, 8.4, b=1.2), .65, gl, .14, hub=.5)
    prism('verre', rrect(16.7, 23.2, .4, 8), .8, 1.1, m['verre'], bevel=.12); cabochon(W / 2 - .1, o_, -.9); strap(15.8, 14, 13.2, 62, -1.3, cuir('cb', '#1b1210') if not rouge else cuir('cr', '#3c0a10'), th=2.3, stitch=None); poser(h_, mi, None, (10, 9, 0)); return dict(h=h_, m=mi, strap=None)
def must(m): return tank(m, True)
def santos(m):
    """Cartier Santos : lunette carrée à vis apparentes, 1904."""
    o_ = m['or_']; W = 25; cr = mat('argente', srgb('#ebe5d6'), 0, .42); loft('carrure', [(rrect(W - 2, W - 2, 3), -3), (rrect(W, W, 3.6), -1.8), (rrect(W, W, 3.6), .3), (rrect(W - 1, W - 1, 3.4), .8)], o_); lugs(12.5, 17, 35, -2.4, .6, o_, lug=2.6, drop=2.6)
    loft('lunette', [(rrect(23, 23, 3.2), .8), (rrect(23, 23, 3.2), 1.3), (rrect(22.4, 22.4, 3.), 1.5), (rrect(17.6, 17.6, 1.2), 1.6), (rrect(17.3, 17.3, 1.1), 1.4), (rrect(17.3, 17.3, 1.1), 0)], m['orb'])
    for x in (-1, 1):
        for a, b in ((x * 10.05, 6.1), (x * 10.05, -6.1), (6.1, x * 10.05), (-6.1, x * 10.05)): lathe('vis', [(0, .28), (.75, .28), (.85, .2), (.85, 0)], o_, 32).location = (a, b, 1.5); box('fente', a, b, 1.5, .2, 1.76, 1.8, m['noir'], rot=.7 + a)
    box('cadran', 0, 0, 17.4, 17.4, -.2, 0, cr); romcarre(6.7, 6.7, 2.7, .012, m['encre'], .62); chemin(4.9, 4.9, .015, m['encre'], d=.5); text('Cartier', 0, 3.1, .015, 1.35, m['encre'], 'garamond')
    h, mi = hand('h', feuille(1., 4.6, b=1.1), .4, m['bleui'], .14, hub=.5), hand('m', feuille(.85, 6.9, b=1.1), .65, m['bleui'], .14, hub=.45); prism('verre', rrect(17.4, 17.4, 1.1), 1.25, 1.5, m['verre']); cabochon(12.4, o_, -.6); strap(16.4, 14, 13.6, 60, -1.1, m['cuirb'], stitch=m['creme']); poser(h, mi, None); return dict(h=h, m=mi, strap=None)
def tordu(P):
    """La déformation de la Crash : le contour ovale est cassé à droite."""
    Q = []
    for x, y in P: v = y / 19; Q.append((x * (1 - .16 * v) + 1.9 * math.sin(v * 2.9 + .5) + 2.4 * math.exp(-((v - .12) / .16) ** 2) * (-1 if x > 0 else 0) * min(1, abs(x) / 9) + 1.3 * math.exp(-((v + .2) / .16) ** 2) * (1 if x > 0 else .0) * min(1, abs(x) / 9), y + .9 * math.sin(x * .28)))
    return Q
def crash(m):
    """Cartier Crash, Londres, 1967."""
    o_ = m['or_']; n = 200; E = lambda a, b: [((lambda t: (a * math.cos(t) * (1 - .25 * abs(math.sin(t)) ** 3), b * math.sin(t)))(i * TAU / n)) for i in range(n)]; T = lambda a, b: tordu(E(a, b)); cr = mat('argente', srgb('#ece6d8'), 0, .42)
    loft('carrure', [(T(9.8, 18.4), -2.6), (T(11.3, 20.4), -1.6), (T(11.6, 20.8), -.2), (T(11.2, 20.3), .9), (T(10.2, 19.), 1.3), (T(9.5, 17.6), 1.0), (T(9.4, 17.4), 0)], o_); prism('cadran', T(9.6, 17.6), -.2, 0, cr, smooth=0)
    for i, t in enumerate(ROM):
        a = i * TAU / 12; x, y = 6.6 * math.sin(a), 13.1 * math.cos(a); x, y = tordu([(x, y)])[0]; tx, ty = tordu([(x * 1.02 + .3, y)])[0]; text(t, x, y, .012, 3.5 if i in (0, 5, 6, 7, 11, 1) else 2.7, m['encre'], 'serif', rot=-math.atan2(6.6 * math.sin(a), 11 * math.cos(a)) + .1 * math.sin(3 * a), sx=.6)
    text('Cartier', .9, 5.6, .015, 1.6, m['encre'], 'garamond', rot=.05); text('London', .3, -5.4, .015, 1.0, m['encre'], 'garamond', rot=.04)
    c = tordu([(0, 0)])[0]; h, mi = hand('h', feuille(1.05, 5.2, b=1.1), .4, m['bleui'], .14, center=c, hub=.5), hand('m', feuille(.85, 8.6, b=1.1), .65, m['bleui'], .14, center=c, hub=.45); prism('verre', T(9.7, 17.8), .9, 1.1, m['verre']); cabochon(11.1, o_, -.4); strap(12, 12, 18.6, 62, -1.1, cuir('cb', '#1b1210'), th=2.2); poser(h, mi, None); return dict(h=h, m=mi, strap=None)
def astron(m):
    """Seiko Quartz Astron, réf. 35SQ, 25 décembre 1969 : or 18 carats, boîtier coussin."""
    o_ = m['or_']; C = lambda r, p=3.: superell(r, r, p, 200); tx = mat('martele', srgb('#d6a552'), 1, .24); t = tx.node_tree; v = t.nodes.new('ShaderNodeTexNoise'); v.inputs['Scale'].default_value = 2.6; tc = t.nodes.new('ShaderNodeTexCoord'); mp = t.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1.6, .22, .22); b = t.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value = .7; b.inputs['Distance'].default_value = .3; t.links.new(tc.outputs['Object'], mp.inputs[0]); t.links.new(mp.outputs[0], v.inputs[0]); t.links.new(v.outputs[0], b.inputs['Height']); t.links.new(b.outputs[0], t.nodes['Principled BSDF'].inputs['Normal'])
    loft('carrure', [(C(15.5), -3.6), (C(17.6), -2.6), (C(18), -.6), (C(17.4), 1.1)], tx); loft('dessus', [(C(17.4), 1.1), (circ(14.9, 200), 1.9)], tx); lathe('lunette', [(14.9, 1.85), (14.7, 2.35), (14.2, 2.4), (13.9, 2.), (13.8, 0)], o_)
    cad = brushed('champ', srgb('#dcc79a'), .33, scale=(40, .5, 1), amt=.08); lathe('cadran', [(0, 0), (13.9, 0)], cad, smooth=0)
    for i in range(12):
        a = i * TAU / 12
        for dx in ((-.6, .6) if i == 0 else (0,)): x, y = pol(11.4, a); (box('ix', x + dx * math.cos(a), y, .85, 3.2, 0, .32, o_, rot=-a, bevel=.1), box('ixn', x + dx * math.cos(a), y, .22, 2.8, .3, .335, m['noir'], rot=-a))
    ticks(60, 13.1, 13.5, .09, .005, m['encre']); text('SEIKO', 0, 6.6, .01, 1.7, m['encre'], 'playfair', ext=.03); text('QUARTZ', 0, -6.6, .01, 1.05, m['encre'], 'jost')
    h, mi, s = hand('h', baton(1., 8.4, 2), .55, o_, .18, [(-.12, .9), (.12, .9), (.12, 7.8), (-.12, 7.8)], m['noir'], hub=.85), hand('m', baton(.85, 12.2, 2), .9, o_, .18, [(-.1, .9), (.1, .9), (.1, 11.6), (-.1, 11.6)], m['noir'], hub=.8), hand('s', [(-.1, -4), (.1, -4), (.06, 12.9), (-.06, 12.9)], 1.25, o_, .08, hub=.6)
    dome('verre', 14.1, 2.2, .5, m['verre']); crown(17.8, o_, 1.8, 1.6, -1.2); strap(19, 16, 16.4, 62, -1.3, m['cuirb'], stitch=None); poser(h, mi, s); return dict(h=h, m=mi, s=s, strap=None)
def pogue(m):
    """Seiko calibre 6139, la « Pogue » : cadran doré, lunette rouge et bleue."""
    ac, lu = m['acier'], m['lume']; d = brushed('soleil', srgb('#d99a1a'), .3, radial=True, amt=.06); C = lambda a, b: superell(a, b, 2.6, 200)
    loft('carrure', [(C(17.5, 19), -5), (C(20, 21.5), -3.6), (C(20.4, 22), -1), (C(19.6, 21.2), 1), (circ(18.6, 200), 1.9)], m['acierb']); lathe('lunette', [(18.6, 1.8), (18.9, 2.1), (18.7, 2.6), (18.3, 2.8)], ac); ro, bl = mat('ro', srgb('#7e1518'), .5, .3), mat('bl', srgb('#12265a'), .5, .3)
    for k, mm, a0, a1 in ((0, bl, 0, .5), (1, ro, .5, 1)):
        n = 90; V, F = [], []
        for i in range(n + 1): a = (a0 + (a1 - a0) * i / n) * TAU + .02; V += [(*pol(18.35, a), 2.8), (*pol(15.3, a), 3.5)]
        for i in range(n): F.append((2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2))
        add('ins', V, F, mm, smooth=0)
    for v in (500, 300, 200, 150, 120, 100, 90, 80, 70, 60): a = 3600 / v / 60 * TAU; text(str(v), *pol(16.8, a), 3.2, 1.7, m['blancp'], 'barlow', rot=-a, tilt=-.2)
    lathe('verrebord', [(15.3, 3.5), (15.2, 2.4), (15, 1)], ac); lathe('rehaut', [(15.1, 1.6), (13.4, .3)], mat('rj', srgb('#d8a332'), .3, .35)); [box('rt', *pol(14.3, i * TAU / 60), .16 if i % 5 else .36, 1.2, .95, 1.03, m['encre'], rot=-i * TAU / 60) for i in range(60)]
    lathe('cadran', [(0, 0), (13.5, 0)], d, smooth=0); ticks(12, 9.6, 12.6, 1.05, 0, ac, skip=lambda i: i in (3, 6), h=.25); ticks(12, 9.9, 12.3, .55, .22, lu, skip=lambda i: i in (3, 6), h=.05); ticks(60, 12.75, 13.2, .1, .005, m['encre'])
    lathe('cpt', [(0, .02), (4.1, .02), (4.4, .16)], mat('cd', srgb('#c98a14'), .6, .4)).location = (0, -6.2, 0); ticks(30, 3.2, 3.9, .09, .03, m['encre'], center=(0, -6.2)); [text(t, *(lambda q: (q[0], q[1] - 6.2))(pol(2.3, a * TAU)), .03, 1.3, m['encre'], 'jost') for a, t in ((1 / 3, '10'), (2 / 3, '20'), (0, '30'))]
    box('j', 9.2, 0, 3.4, 2.2, .0, .03, m['blancp']); text('FRI', 9.2, 0, .035, 1.3, m['encre'], 'jost'); date(11.9, 0, 1.8, 2.2, '16', .0, m, m['blancp'], m['encre'], None, 1.3)
    text('SEIKO', 0, 6.4, .01, 1.8, m['encre'], 'playfair', ext=.03); text('CHRONOGRAPH', 0, 4.5, .01, .75, m['encre'], 'jost'); text('AUTOMATIC', 0, 3.4, .01, .75, m['encre'], 'jost')
    h, mi, s = hand('h', baton(1.3, 8.2, 2), .6, ac, .18, [(-.45, 2.8), (.45, 2.8), (.45, 7.6), (-.45, 7.6)], lu, hub=1), hand('m', baton(1.15, 12, 2), .95, ac, .18, [(-.4, 2.8), (.4, 2.8), (.4, 11.3), (-.4, 11.3)], lu, hub=.9), hand('s', [(-.13, -4), (.13, -4), (.08, 13.4), (-.08, 13.4)], 1.3, m['rouge'], .1, hub=.7); k = hand('k', baton(.35, 3.4, .8), .16, m['rouge'], .1, center=(0, -6.2), hub=.4)
    dome('verre', 15.2, 3.2, .8, m['verre']); crown(19.9, ac, 1.9, 1.2, -1.4); pusher(18.6, ac, 1.9, 3.8, -1, .45); pusher(18.6, ac, 1.9, 3.8, -1, -.45); bracelet(19, 17, 20.6, -1.8, m['acierb'], ac, 9, 5.2, ((-.4, .19), (-.2, .19), (0, .19), (.2, .19), (.4, .19)), 2.6); poser(h, mi, s); turn(k, 1.6); return dict(h=h, m=mi, s=s, k=k, strap=None)
def tuna(m):
    """Seiko Professional Diver 600 m, réf. 6159-7010, 1975 : titane et bouclier, 51 mm."""
    ti = mat('titane', srgb('#8f8d88'), 1, .33); no = mat('bouclier', srgb('#17171a'), .2, .5); lu = m['lume']; lathe('fut', [(0, -8), (19, -8), (22, -7), (22, 3), (21.4, 3.6)], ti)
    P = lambda r: [(lambda t: ((r * (1 - .035 * max(0, math.cos(4 * t + math.pi)) ** 3)) * math.cos(t), (r * (1 - .035 * max(0, math.cos(4 * t + math.pi)) ** 3)) * math.sin(t)))(i * TAU / 240) for i in range(240)]
    loft('bouclier', [(P(24.6), -6), (P(25.4), -5), (P(25.4), 2.4), (P(24.8), 3), (P(23), 3), (P(22.8), -5)], no)
    for i in range(4): a = i * TAU / 4 + TAU / 8; o = lathe('vis', [(0, .6), (1.2, .6), (1.4, .4), (1.4, 0)], ti, 40); o.rotation_euler = (math.pi / 2, 0, -a + math.pi); x, y = pol(25.1, a); o.location = (x, y, -1.4)
    G = [(lambda t: ((21.6 - (.35 if (i // 2) % 2 else 0)) * math.cos(t), (21.6 - (.35 if (i // 2) % 2 else 0)) * math.sin(t)))(i * TAU / 480) for i in range(480)]; prism('lun', G, 3, 5.4, ti, hole=circ(17.2, 480), bevel=.12); lathe('insert', [(20.6, 5.45), (17.4, 5.6), (17.3, 4)], m['noir'])
    for i in range(1, 60):
        a = i * TAU / 60
        if i % 10 == 0: text(str(i), *pol(19, a), 5.56, 2.7, m['blancp'], 'jostg', rot=-a)
        elif i % 5 == 0: box('b', *pol(19, a), .7, 1.9, 5.45, 5.58, m['blancp'], rot=-a)
        elif i < 20: box('b', *pol(19.6, a), .22, .9, 5.45, 5.55, m['blancp'], rot=-a)
    point(0, 19.1, 1., 5.45, lu, .2, ti); lathe('cadran', [(0, 0), (17.3, 0)], m['mat'], smooth=0); lathe('reh', [(17.3, 4.6), (15.7, .3), (15.5, 0)], m['noir'])
    for i in range(12):
        a = i * TAU / 12
        if i == 3: continue
        if i == 0: prism('t', [(-1.7, 13.9), (1.7, 13.9), (0, 10)], 0, .3, lu)
        elif i in (6, 9): box('i', *pol(12.3, a), 1.9, 3.6, 0, .3, lu, rot=-a, bevel=.2)
        else: point(*pol(12.7, a), 1.4, 0, lu, .3, ti)
    ticks(60, 14.5, 15.1, .16, .01, m['blancp']); date(12.4, 0, 2.7, 2.3, '7', .01, m, m['blancp'], m['encre'], ti, 1.8); text('SEIKO', 0, 6.4, .02, 2., m['blancp'], 'playfair', ext=.03); text('AUTOMATIC', 0, 4.4, .02, .85, m['blancp'], 'jost'); text('PROFESSIONAL', 0, -4.6, .02, 1., m['blancp'], 'jost'); text('600m', 0, -6.2, .02, 1.4, m['rouge'], 'jostg')
    h, mi, s = hand('h', [(-1.3, -2), (1.3, -2), (1.3, 6.2), (2.2, 6.2), (0, 9.8), (-2.2, 6.2), (-1.3, 6.2)], .8, ti, .2, [(-.85, 1.6), (.85, 1.6), (.85, 6.6), (1.2, 6.8), (0, 8.9), (-1.2, 6.8), (-.85, 6.6)], lu, hub=1.3), hand('m', baton(2.4, 14, 2), 1.25, ti, .2, [(-.8, 1.8), (.8, 1.8), (.8, 13.1), (-.8, 13.1)], lu, hub=1.2), hand('s', [(-.12, -5), (.12, -5), (.12, 14.6), (-.12, 14.6)], 1.7, ti, .1, hub=.8)
    prism('verre', circ(17.3), 4.7, 5.2, m['verre'], bevel=.15); c = crown(19, ti, 3.2, 8, -2, a=-math.radians(30)); g = m['noir']; strap(23, 20, 20, 66, -4.6, mat('caou', srgb('#101012'), 0, .55), th=4.2)
    for sy in (-1, 1): [box('nerv', 0, sy * (27 + j * 2.1), 21, 1.1, -4.6 - (j * 2.1 + 6) ** 2 / 60 + 1.2, -4.6 - (j * 2.1 + 6) ** 2 / 60 + 2.4, mat('cn', srgb('#101012'), 0, .5), bevel=.3) for j in range(4)]
    poser(h, mi, s); return dict(h=h, m=mi, s=s, strap=None)
def snowflake(m):
    """Grand Seiko Spring Drive, réf. SBGA211 : cadran neige, trotteuse bleue qui glisse."""
    ac = m['acier']; ne = mat('neige', srgb('#eef0f0'), 0, .45); t = ne.node_tree; v = t.nodes.new('ShaderNodeTexNoise'); v.inputs['Scale'].default_value = 1.5; v.inputs['Detail'].default_value = 5; mp = t.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1.4, .55, 1); tc = t.nodes.new('ShaderNodeTexCoord'); b = t.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value = .55; b.inputs['Distance'].default_value = .16; t.links.new(tc.outputs['Object'], mp.inputs[0]); t.links.new(mp.outputs[0], v.inputs[0]); t.links.new(v.outputs[0], b.inputs['Height']); t.links.new(b.outputs[0], t.nodes['Principled BSDF'].inputs['Normal'])
    lathe('carrure', [(0, -4.6), (16, -4.6), (19.4, -3.4), (20.4, -1), (20.4, .4), (19.4, 1.3), (18.6, 1.5)], m['acierb']); lugs(20.4, 20, 49, -3.4, 1.2, ac, lug=4.4, drop=4.2); lathe('lunette', [(19, 1.3), (18.8, 2.1), (18.3, 2.4), (16.8, 3.2), (16.2, 3.2), (16, 2.8), (15.7, 0)], ac); lathe('cadran', [(0, 0), (15.8, 0)], ne, smooth=0); lathe('reh', [(15.9, 1.4), (15.1, .1)], m['blancp']); ticks(60, 14.5, 15., .13, .01, m['encre'])
    for i in range(12):
        a = i * TAU / 12
        if i == 3: continue
        for dx in ((-.85, .85) if i == 0 else (0,)): x, y = pol(12.6, a); box('ix', x + dx, y, 1.3, 3.2, 0, .55, ac, rot=-a, bevel=.3, seg=1)
    date(12.4, 0, 2.7, 2.2, '20', .01, m, m['blancp'], m['encre'], ac, 1.8); text('GS', 0, 8.4, .02, 2.4, m['encre'], 'playfair', ext=.05); text('Grand Seiko', 0, 6.2, .02, 1.5, m['encre'], 'playfair', ext=.03); text('SPRING DRIVE', 0, -8, .02, .8, m['encre'], 'jost')
    c = (-6.2, -3.6); n = 40; A = lambda r, u: (c[0] + r * math.sin(-2.2 + u * 2.4), c[1] + r * math.cos(-2.2 + u * 2.4)); prism('rm', [A(4, i / n) for i in range(n + 1)] + [A(3.7, 1 - i / n) for i in range(n + 1)], .01, .05, m['encre'], smooth=0); hand('rmh', [(-.12, -.8), (.12, -.8), (0, 3.6)], .15, m['bleui'], .08, center=c, hub=.35).rotation_euler = (0, 0, 1.2)
    f = lambda L, w: [(-w * .7, -2.4), (w * .7, -2.4), (w, L * .2), (w * .72, L - 1.1), (0, L), (-w * .72, L - 1.1), (-w, L * .2)]; h, mi, s = hand('h', f(9., .95), .6, ac, .32, hub=1.05), hand('m', f(13.6, .8), 1.1, ac, .3, hub=1), hand('s', [(-.4, -4.6), (.4, -4.6), (.1, -1), (.07, 14.4), (-.07, 14.4), (-.1, -1)], 1.6, m['bleui'], .12, hub=.75)
    dome('verre', 16.1, 3.1, .5, m['verre']); crown(20.3, ac, 3.2, 3.2, -1); bracelet(20, 18, 23, -1.7, m['acierb'], ac, 9, 4.4, ((-.36, .27), (-.17, .07), (0, .24), (.17, .07), (.36, .27)), 2.8); poser(h, mi, s); return dict(h=h, m=mi, s=s, strap=None)
def gousset(m, R=28, cad=None, boite=None):
    o_ = boite or m['or_']; lathe('boite', [(0, -5.5), (R * .8, -5.4), (R * .97, -4), (R + 1.2, -1.6), (R + 1.4, 0), (R + 1, 1.6), (R + .2, 2.6), (R - 1.2, 3), (R - 1.6, 2.6), (R - 1.7, 0)], o_); lathe('cadran', [(0, .35), (R * .5, .3), (R - 1.6, 0)], cad or mat('email', srgb('#f4f1e8'), 0, .12, **{'Coat Weight': 1})); dome('verre', R - 1.4, 2.5, 2.4, m['verre'])
    lathe('col', [(2.2, 0), (2., 1.5), (1.6, 2.4), (1.7, 3.6)], o_, 48).rotation_euler = (-math.pi / 2, 0, 0); D.objects['col'].location = (0, R + .8, -.8)
    import bmesh; bpy.ops.mesh.primitive_torus_add(major_radius=5, minor_radius=.62, major_segments=80, minor_segments=20, location=(0, R + 8.4, -.8), rotation=(.35, 0, 0)); t = bpy.context.object; t.data.materials.append(o_); [setattr(p, 'use_smooth', True) for p in t.data.polygons]; t.parent = base.ROOT
def pomme(L, w, d, r): P = [(-w, -5), (w, -5), (w * .8, L - d - r)]; P2 = [(-w * .8, L - d - r)]; return P, P2
def breguet_aig(name, L, w, z, m, c=(0, 0)):
    """L'aiguille à pomme évidée, dessinée par Breguet vers 1783."""
    p = hand(name, [(-w * 1.2, -L * .22), (w * 1.2, -L * .22), (w * .75, L * .72), (-w * .75, L * .72)], z, m, .14, hub=w * 3, center=c); r = L * .062; o = lathe(name + 'p', [(r, .0), (r, .14), (r * .62, .14), (r * .62, 0)], m, 40, parent=p, smooth=30); o.location = (r * .18, L * .72 + r * .85, z); prism(name + 'b', [(-w * .8, L * .72 + r * 1.75), (w * .8, L * .72 + r * 1.75), (0, L)], z, z + .14, m, parent=p); return p
def souscription(m):
    """Breguet, montre de souscription : 61 mm, une seule aiguille, cadran émail."""
    gousset(m, 30, boite=m['or_']); [text(t, *pol(22, i * TAU / 12), .22, 4.6, m['encre'], 'serif', rot=-i * TAU / 12, sx=.72) for i, t in enumerate(ROM)]; ticks(144, 25.8, 27.2, .1, .12, m['encre']); ticks(48, 25.8, 27.6, .16, .12, m['encre']); ticks(12, 25.4, 27.9, .3, .12, m['encre']); text('Breguet', 0, 9.5, .36, 2.6, m['encre'], 'plume')
    h = breguet_aig('h', 25.4, .42, .8, m['bleui']); turn(h, (10 + 9 / 60) * TAU / 12); return dict(h=h, strap=None)
def pocheb(m):
    """Montre de poche à remontoir : or et émail, chiffres romains, petite seconde."""
    gousset(m, 23); [i != 6 and text(t, *pol(17.4, i * TAU / 12), .2, 4., m['encre'], 'serif', rot=-i * TAU / 12, sx=.72) for i, t in enumerate(ROM)]; ticks(60, 20, 20.9, .12, .1, m['encre']); ticks(12, 19.9, 21, .3, .1, m['encre']); lathe('s', [(0, .36), (5, .38), (5.1, .3)], mat('em', srgb('#f1ede3'), 0, .15)).location = (0, -11.4, 0); ticks(60, 4, 4.7, .07, .37, m['encre'], center=(0, -11.4)); ticks(12, 3.7, 4.7, .13, .37, m['encre'], center=(0, -11.4)); text('Patek, Philippe & Cie', 0, 8, .36, 1.7, m['encre'], 'plume'); text('à Genève', 0, 5.8, .37, 1.3, m['encre'], 'plume')
    h, mi = breguet_aig('h', 12.6, .34, .7, m['bleui']), breguet_aig('m', 19.6, .26, 1., m['bleui']); s = hand('s', [(-.07, -1), (.07, -1), (.04, 4.4), (-.04, 4.4)], .45, m['bleui'], .06, center=(0, -11.4), hub=.3)
    c = crown(0, m['or_'], 3, 4, 0, teeth=30); e = c.parent; e.location = (0, 26.6, -.8); e.rotation_euler = (0, 0, math.pi / 2); poser(h, mi, s); return dict(h=h, m=mi, s=s, cour=c, strap=None)
def roue(r, n, z, m, h=.5, bras=5, trou=.7, c=(0, 0), parent=None, dent=.55, pignon=None):
    """Une roue dentée à rayons, avec son pivot."""
    p = empty('roue', (*c, z), parent); N = n * 4; f = lambda i: r + (dent if i % 4 in (1, 2) else 0); prism('jante', [(f(i) * math.cos(i * TAU / N), f(i) * math.sin(i * TAU / N)) for i in range(N)], 0, h, m, hole=[(r * .82 * math.cos(i * TAU / N), r * .82 * math.sin(i * TAU / N)) for i in range(N)], parent=p, smooth=25)
    for b in range(bras): a = b * TAU / bras; box('bras', *pol(r * .46, a), r * .12, r * .8, .04, h - .04, m, rot=-a, parent=p, bevel=.05)
    lathe('moyeu', [(0, h + .5), (r * .1, h + .5), (r * .17, h + .1), (r * .2, 0)], m, 48, parent=p); return p
def rubis(x, y, z, M_, r=.8, parent=None):
    a = lathe('chaton', [(r, .02), (r * 1.55, .02), (r * 1.6, 0), (r * 1.6, -.3)], M_['or_'], 48, parent=parent); b = lathe('rubis', [(r * .25, -.1), (r * .8, .12), (r, 0)], M_['rubis'], 48, parent=parent); a.location = b.location = (x, y, z)
def spirale(tours, r0, r1, z, w, h, m, parent=None):
    N = int(tours * 60); V, F = [], []
    for i in range(N + 1):
        a = i / N * tours * TAU; r = r0 + (r1 - r0) * i / N; V += [((r + d) * math.cos(a), (r + d) * math.sin(a), z + e) for d, e in ((0, 0), (w, 0), (w, h), (0, h))]
    for i in range(N): F += [(4 * i + a, 4 * i + (a + 1) % 4, 4 * i + 4 + (a + 1) % 4, 4 * i + 4 + a) for a in range(4)]
    return add('spiral', V, F, m, parent, smooth=40)
def tourbillon(m):
    """Le tourbillon, breveté le 26 juin 1801 : l'échappement entier tourne sur lui-même."""
    la, ac, bl = m['laiton'], m['acier'], m['bleui']; pl = brushed('platine', srgb('#c9b083'), .34, radial=True, amt=.08); prism('platine', circ(40), -4, -3, pl, hole=circ(15.5), bevel=.3); lathe('puits', [(15.5, -3), (15.2, -8), (0, -8)], brushed('fd', srgb('#5c5346'), .4, radial=True))
    for i in range(7): a = i * TAU / 7 + .2; rubis(*pol(29, a), -2.95, m, 1.3)
    for i in range(6): a = i * TAU / 6 + .55; lathe('vb', [(0, .7), (1.5, .7), (1.7, .5), (1.7, 0)], bl, 40).location = (*pol(20.5, a), -3); box('f', *pol(20.5, a), 3., .4, -2.32, -2.26, m['noir'], rot=a * 3)
    fixe = roue(12.6, 90, -6, la, .7, 4); cage = empty('cage', (0, 0, 0))
    for z in (-3.4, 4.6):
        for b in range(3): a = b * TAU / 3; prism('brasc', [(x * math.cos(-a) - y * math.sin(-a), x * math.sin(-a) + y * math.cos(-a)) for x, y in ((-.9, 0), (.9, 0), (.55, 6), (.9, 12.6), (-.9, 12.6), (-.55, 6))], z, z + .55, ac, parent=cage, bevel=.12)
        prism('anneau', circ(13.6), z, z + .5, ac, hole=circ(12.5), parent=cage, bevel=.1)
    for b in range(3): a = b * TAU / 3; lathe('pilier', [(0, 5.8), (.6, 5.8), (.8, 5.4), (.55, 5), (.55, -3.4)], ac, 32, parent=cage).location = (*pol(13, a), 0); lathe('tete', [(0, .5), (1.05, .5), (1.15, .35), (1.15, 0)], bl, 32, parent=cage).location = (*pol(13, a), 5.1)
    rubis(0, 0, 5.2, m, 1., cage); bal = empty('balancier', (0, 0, 1.6), cage); prism('serge', circ(10.6), 0, .9, m['or_'], hole=circ(9.5), parent=bal, bevel=.12)
    for b in range(2): box('bb', 0, 0, 1.1, 19.4, .15, .65, m['or_'], rot=b * math.pi / 2, parent=bal, bevel=.1)
    for i in range(12): a = (i + .5) * TAU / 12; o = lathe('vis', [(0, 1.3), (.5, 1.3), (.6, 1.1), (.6, 0)], m['or_'], 24, parent=bal); x, y = pol(10.5, a); o.location = (x, y, .45); o.rotation_euler = (-math.pi / 2, 0, -a)
    sp = spirale(6.5, 1.4, 6.6, 2.9, .13, .75, bl, bal); ech = roue(4.6, 15, -2.2, ac, .35, 4, c=(5.6, -2.6), parent=cage, dent=1.0); rubis(5.6, -2.6, -1.1, m, .55, cage); return dict(cage=cage, bal=bal, ech=ech, spiral=sp, strap=None)
def marie(m):
    """Breguet n° 160, « Marie-Antoinette » : cadran de cristal, tout le mécanisme visible. 63 mm."""
    la, ac, bl, o_ = m['laiton'], m['acier'], m['bleui'], m['or_']; lathe('boite', [(0, -8), (27, -8), (30.6, -6), (31.6, -2), (31.6, 1), (30.6, 3), (29.2, 3.6), (28.6, 3)], o_); lathe('int', [(28.6, 3), (28.4, -5), (0, -5)], brushed('fdm', srgb('#8f7440'), .42, radial=True)); R = []
    for r, n, x, y, z, b in ((8, 64, -9, 9, -4.2, 5), (6.2, 50, 6.5, 13, -3.6, 5), (9.4, 72, 10, -4, -4.4, 6), (5, 40, -4, -4, -3, 4), (6.6, 54, -14, -7, -3.8, 5), (4.2, 34, 1.5, -15.5, -3.2, 4), (3.4, 28, 15.6, 9.6, -3, 4), (5.2, 42, -4.5, 20, -4.4, 5)): R.append((roue(r, n, z, la if n % 4 else o_, .6, b, c=(x, y)), r)); rubis(x, y, z + 1.4, m, .8)
    for a, x, y, L, w in ((.6, -17, 2, 17, 2.2), (-.7, 14, -14, 18, 2.4), (1.5, 0, 6, 22, 2.), (.2, 18, 2, 14, 1.8)): box('pont', x, y, w, L, -2.4, -1.7, ac, rot=a, bevel=.3)
    for i in range(9): a = i * TAU / 9 + .3; lathe('vb', [(0, .5), (1, .5), (1.1, .35), (1.1, 0)], bl, 32).location = (*pol(24.8, a), -4.8)
    bal = empty('bal', (0, -10, -1.6)); prism('serge', circ(6.4), 0, .7, o_, hole=circ(5.6), parent=bal, bevel=.1); box('bb', 0, 0, .8, 11.4, .1, .5, o_, parent=bal); spirale(6, .9, 4.4, .9, .1, .5, bl, bal); prism('cristal', circ(28.6), .2, .5, m['verre'])
    prism('tour', circ(28.5), .4, .75, mat('emt', srgb('#f3efe5'), 0, .15, **{'Coat Weight': 1}), hole=circ(22.6)); [text(t, *pol(25.2, i * TAU / 12), .78, 3.4, m['encre'], 'serif', rot=-i * TAU / 12, sx=.74) for i, t in enumerate(ROM)]; ticks(60, 27.3, 28.1, .13, .76, m['encre']); ticks(12, 27.2, 28.2, .32, .76, m['encre'])
    h, mi, s = breguet_aig('h', 16.5, .36, 1.3, bl), breguet_aig('m', 24, .3, 1.7, bl), hand('s', [(-.12, -6), (.12, -6), (.05, 26), (-.05, 26)], 2.1, ac, .1, hub=.7); dome('verre', 28.8, 3, 1.6, m['verre']); lathe('col', [(2.6, 0), (2.4, 2), (1.9, 3), (2, 4.6)], o_, 48).rotation_euler = (-math.pi / 2, 0, 0); D.objects['col'].location = (0, 31, -2); bpy.ops.mesh.primitive_torus_add(major_radius=6, minor_radius=.75, major_segments=80, minor_segments=20, location=(0, 40.5, -2), rotation=(.3, 0, 0)); t = bpy.context.object; t.data.materials.append(o_); [setattr(p, 'use_smooth', True) for p in t.data.polygons]; poser(h, mi, s); return dict(h=h, m=mi, s=s, bal=bal, roues=R, strap=None)
def naples(m):
    """Breguet Reine de Naples : boîtier en œuf, héritière de la montre livrée à Caroline Murat en 1812."""
    o_ = m['or_']; n = 200; E = lambda a, b: [(a * math.cos(t) * (1 - .1 * math.sin(t)), b * math.sin(t)) for t in (i * TAU / n for i in range(n))]; loft('boite', [(E(12, 16), -3.4), (E(14, 18), -2.4), (E(14.6, 18.6), -.4), (E(14.2, 18.2), .9)], o_); di = mat('diam', (.95, .97, 1), 0, .02, **{'Coat Weight': 1, 'Emission Color': (.9, .95, 1, 1), 'Emission Strength': .08, 'Transmission Weight': .4, 'IOR': 2.2}); loft('lun', [(E(14.2, 18.2), .9), (E(13.6, 17.6), 1.4), (E(11.8, 15.8), 1.4), (E(11.5, 15.5), 0)], o_)
    for x, y in [E(12.7, 16.7)[int(i * n / 80)] for i in range(80)]: lathe('dia', [(0, .5), (.34, .5), (.56, .22), (.35, -.1)], di, 8, smooth=0).location = (x, y, 1.35)
    gu = brushed('guill', srgb('#dcd7cc'), .35, radial=True, amt=.1); prism('cadran', E(11.6, 15.6), -.2, 0, gu, smooth=0); na = mat('nacre', srgb('#efe6e2'), .1, .2, **{'Coat Weight': 1}); lathe('chap', [(8., .06), (8., .1), (0, .1)], gu).location = (0, -4, 0); prism('heures', [(x, y - 4) for x, y in circ(9.2)], .02, .14, na, hole=[(x, y - 4) for x, y in circ(6.2)])
    for i in range(12): a = i * TAU / 12; x, y = pol(7.7, a); text(str(i or 12), x, y - 4, .15, 2.1, m['encre'], 'garamond', rot=0)
    ticks(60, 8.9, 9.15, .08, .15, m['encre'], center=(0, -4)); lathe('lune', [(0, .05), (4.2, .05), (4.4, .15)], mat('nuitl', srgb('#13235c'), .4, .25)).location = (0, 9.2, 0); lathe('lu', [(0, .5), (1.5, .3), (1.9, 0)], mat('lun_', srgb('#f1e3bb'), .3, .35)).location = (-.6, 9.9, .06); [lathe('et', [(0, .06), (.16, .06), (.16, 0)], o_, 8).location for _ in ()]; text('BREGUET', 0, 4.4, .02, 1., m['encre'], 'jost', sp=1.1)
    h, mi = breguet_aig('h', 5.4, .2, .5, m['bleui'], (0, -4)), breguet_aig('m', 8.8, .16, .75, m['bleui'], (0, -4)); prism('verre', E(11.7, 15.7), 1.1, 1.3, m['verre']); lathe('bas', [(0, 2.4), (1.6, 2), (2.1, 1), (1.6, 0), (0, -.2)], o_, 40).location = (0, -19.6, -1.2); c = crown(0, o_, 1.8, 2, 0, teeth=24); c.parent.location = (14, -4, -.8); strap(9, 9, 18.6, 60, -1.4, cuir('sat', '#120f14'), th=2); poser(h, mi, None); return dict(h=h, m=mi, strap=None)
