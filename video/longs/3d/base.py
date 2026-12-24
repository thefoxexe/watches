"""Les montres en 3D : outils Blender (bpy). Tout est modelé ici, à l'échelle du millimètre, d'après les vraies références."""
import bpy, math, os, sys
from mathutils import Vector
TAU = math.tau; HERE = os.path.dirname(os.path.abspath(__file__)); D = bpy.data
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles; c.device = 'CPU'; c.samples = int(os.environ.get('SPP', 16)); c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.max_bounces = 6; c.glossy_bounces = 4; c.transmission_bounces = 4; c.transparent_max_bounces = 6; c.diffuse_bounces = 1; c.caustics_reflective = c.caustics_refractive = False; c.use_adaptive_sampling = True; c.adaptive_threshold = .04; c.sample_clamp_indirect = 4
    s.render.use_persistent_data = True; s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; s.render.image_settings.file_format = 'JPEG'; s.render.image_settings.quality = 95; s.render.fps = 30; return s
def mat(name, col, metal=0., rough=.3, **k):
    m = D.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Metallic'].default_value = metal; b.inputs['Roughness'].default_value = rough
    for a, v in k.items(): b.inputs[a].default_value = v
    return m
def srgb(h): h = h.lstrip('#'); return tuple((lambda c: c / 12.92 if c < .04045 else ((c + .055) / 1.055) ** 2.4)(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4))
def brushed(name, col, rough=.28, scale=(1, 60, 1), radial=False, amt=.12):
    """Métal brossé : le grain fait varier la rugosité et le relief. radial = soleillé."""
    m = mat(name, col, 1, rough); t = m.node_tree; b = t.nodes['Principled BSDF']; tc = t.nodes.new('ShaderNodeTexCoord'); n = t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 6; n.inputs['Detail'].default_value = 3
    if radial:
        s = t.nodes.new('ShaderNodeSeparateXYZ'); a = t.nodes.new('ShaderNodeMath'); a.operation = 'ARCTAN2'; c = t.nodes.new('ShaderNodeCombineXYZ'); mu = t.nodes.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; mu.inputs[1].default_value = 22; t.links.new(tc.outputs['Object'], s.inputs[0]); t.links.new(s.outputs[1], a.inputs[0]); t.links.new(s.outputs[0], a.inputs[1]); t.links.new(a.outputs[0], mu.inputs[0]); t.links.new(mu.outputs[0], c.inputs[0]); t.links.new(c.outputs[0], n.inputs['Vector'])
    else: mp = t.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = scale; t.links.new(tc.outputs['Object'], mp.inputs[0]); t.links.new(mp.outputs[0], n.inputs['Vector'])
    r = t.nodes.new('ShaderNodeMapRange'); r.inputs['To Min'].default_value = rough - amt; r.inputs['To Max'].default_value = rough + amt; t.links.new(n.outputs[0], r.inputs[0]); t.links.new(r.outputs[0], b.inputs['Roughness']); bp = t.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .05; bp.inputs['Distance'].default_value = .02; t.links.new(n.outputs[0], bp.inputs['Height']); t.links.new(bp.outputs[0], b.inputs['Normal'])
    if 'Anisotropic' in b.inputs: b.inputs['Anisotropic'].default_value = .5
    return m
def M():
    """Les matières, une seule fois par scène."""
    g = lambda h: srgb(h); return dict(acier=mat('acier', g('#c9c8c5'), 1, .07), acierb=brushed('acierb', g('#b9b7b3')), or_=mat('or', g('#e2b15c'), 1, .09), orb=brushed('orb', g('#d9a955')), orr=mat('orr', g('#d99a6c'), 1, .1), noir=mat('noir', g('#08080a'), 0, .32, **{'Coat Weight': .3}), mat=mat('mat', g('#0c0c0d'), 0, .7), blanc=mat('blanc', g('#efece4'), 0, .35), creme=mat('creme', g('#e9dcc0'), 0, .4), lume=mat('lume', g('#e8e6d2'), 0, .5, **{'Emission Color': (*g('#dfe8c8'), 1), 'Emission Strength': .12}), encre=mat('encre', g('#121214'), 0, .4), blancp=mat('blancp', g('#f5f3ee'), 0, .4), bleui=mat('bleui', g('#173a9c'), 1, .16), bleu=mat('bleu', g('#0b2a5b'), .2, .25), rouge=mat('rouge', g('#a5211b'), 0, .35), rubis=mat('rubis', g('#d1123f'), 0, .05, **{'Transmission Weight': .5, 'Emission Color': (*g('#d1123f'), 1), 'Emission Strength': .25}), cuir=cuir('cuir', '#171310'), cuirb=cuir('cuirb', '#4b2a17'), verre=verre(), laiton=mat('laiton', g('#c99f57'), 1, .2))
def verre():
    """Un verre qui ne dédouble pas le cadran : transparent, avec les reflets par-dessus."""
    m = D.materials.new('verre'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); o = t.nodes.new('ShaderNodeOutputMaterial'); x = t.nodes.new('ShaderNodeMixShader'); a = t.nodes.new('ShaderNodeBsdfTransparent'); b = t.nodes.new('ShaderNodeBsdfGlossy'); b.inputs['Roughness'].default_value = .01; f = t.nodes.new('ShaderNodeFresnel'); f.inputs[0].default_value = 1.28; k = t.nodes.new('ShaderNodeMath'); k.operation = 'MULTIPLY'; k.inputs[1].default_value = .3; t.links.new(f.outputs[0], k.inputs[0]); t.links.new(k.outputs[0], x.inputs[0]); t.links.new(a.outputs[0], x.inputs[1]); t.links.new(b.outputs[0], x.inputs[2]); t.links.new(x.outputs[0], o.inputs[0]); return m
def cuir(n, h):
    m = mat(n, srgb(h), 0, .55); t = m.node_tree; v = t.nodes.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value = 1.1; tc = t.nodes.new('ShaderNodeTexCoord'); t.links.new(tc.outputs['Object'], v.inputs['Vector']); b = t.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value = .35; b.inputs['Distance'].default_value = .15; t.links.new(v.outputs[0], b.inputs['Height']); t.links.new(b.outputs[0], t.nodes['Principled BSDF'].inputs['Normal']); return m
ROOT = None
def add(name, verts, faces, m=None, parent=None, smooth=35, bevel=0, seg=3):
    me = D.meshes.new(name); me.from_pydata(verts, [], faces); me.validate(); me.update(); o = D.objects.new(name, me); bpy.context.collection.objects.link(o); o.parent = parent or ROOT
    if m: me.materials.append(m)
    if smooth:
        for p in me.polygons: p.use_smooth = True
        e = o.modifiers.new('e', 'EDGE_SPLIT'); e.split_angle = math.radians(smooth)
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(30); b.harden_normals = False; o.modifiers.move(len(o.modifiers) - 1, 0)
    return o
def lathe(name, prof, m, n=160, parent=None, **k):
    """Un profil (r, z) tourné autour de l'axe."""
    V, F = [], []
    for r, z in prof: V += [(r * math.cos(i * TAU / n), r * math.sin(i * TAU / n), z) for i in range(n)]
    for j in range(len(prof) - 1): F += [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for i in range(n)]
    if prof[0][0] < 1e-6: pass
    return add(name, V, F, m, parent, **k)
def prism(name, pts, z0, z1, m, hole=None, **k):
    """Un contour extrudé, avec un trou qui a le même nombre de points."""
    n = len(pts); V = [(x, y, z) for z in (z0, z1) for x, y in pts]
    if hole: V += [(x, y, z) for z in (z0, z1) for x, y in hole]; F = [f for i in range(n) for j in [(i + 1) % n] for f in [(i, j, n + j, n + i), (2 * n + j, 2 * n + i, 3 * n + i, 3 * n + j), (n + i, n + j, 3 * n + j, 3 * n + i), (j, i, 2 * n + i, 2 * n + j)]]
    else: F = [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    return add(name, V, F, m, **k)
def box(name, x, y, w, h, z0, z1, m, rot=0, **k): c, s = math.cos(rot), math.sin(rot); return prism(name, [(x + a * c - b * s, y + a * s + b * c) for a, b in ((-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2))], z0, z1, m, **k)
def circ(r, n=160, x=0, y=0): return [(x + r * math.cos(i * TAU / n), y + r * math.sin(i * TAU / n)) for i in range(n)]
def superell(a, b, p, n=160): return [(a * math.copysign(abs(math.cos(t)) ** (2 / p), math.cos(t)), b * math.copysign(abs(math.sin(t)) ** (2 / p), math.sin(t))) for t in (i * TAU / n for i in range(n))]
FONTS = {}
def font(f):
    if f not in FONTS: FONTS[f] = D.fonts.load(f'{HERE}/polices/{f}.ttf')
    return FONTS[f]
def text(s, x, y, z, size, m, f='sans', rot=0, tilt=0, al='CENTER', ext=.012, parent=None, sp=1, sx=1):
    c = D.curves.new('t', 'FONT'); c.body = s; c.font = font(f); c.size = size; c.align_x = al; c.align_y = 'CENTER'; c.extrude = ext; c.space_character = sp; c.materials.append(m); c.resolution_u = 4; o = D.objects.new('t', c); bpy.context.collection.objects.link(o); o.location = (x, y, z); o.rotation_euler = (tilt, 0, rot); o.scale = (sx, 1, 1); o.parent = parent or ROOT; return o
pol = lambda r, a: (r * math.sin(a), r * math.cos(a))   # angle depuis midi, sens horaire
def ticks(n, r0, r1, w, z, m, skip=lambda i: False, h=.03, center=(0, 0), **k):
    V, F = [], []
    for i in range(n):
        if skip(i): continue
        a = i * TAU / n; c, s = math.cos(-a), math.sin(-a); b = len(V)
        for zz in (z, z + h): V += [(center[0] + px * c - py * s, center[1] + px * s + py * c, zz) for px, py in ((-w / 2, r0), (w / 2, r0), (w / 2, r1), (-w / 2, r1))]
        F += [(b + 4, b + 5, b + 6, b + 7)] + [(b + q, b + (q + 1) % 4, b + 4 + (q + 1) % 4, b + 4 + q) for q in range(4)]
    return add('ticks', V, F, m, smooth=0, **k)
def empty(name, loc=(0, 0, 0), parent=None): o = D.objects.new(name, None); bpy.context.collection.objects.link(o); o.location = loc; o.parent = parent or ROOT; return o
def hand(name, pts, z, m, h=.18, lume=None, lm=None, center=(0, 0), hub=.7, hm=None):
    """Une aiguille : contour (x, y) pointant vers midi, sur un pivot qui tourne."""
    p = empty(name, (*center, 0)); prism(name + '_a', pts, z, z + h, m, parent=p, bevel=.05, seg=2, smooth=30)
    if lume: prism(name + '_l', lume, z + h - .05, z + h + .03, lm, parent=p, smooth=0)
    if hub: lathe(name + '_h', [(0, z + h + .22), (hub * .8, z + h + .22), (hub, z + h + .1), (hub, z - .1)], hm or m, 48, parent=p)
    return p
def turn(o, a, f=None): o.rotation_euler = (0, 0, -a); f is not None and o.keyframe_insert('rotation_euler', frame=f)
def dome(name, r, z, h, m, n=128):
    """Un verre bombé."""
    P = [(r * math.sin(a), z + h * (math.cos(a) - math.cos(1.2)) / (1 - math.cos(1.2))) for a in (1.2 * j / 14 for j in range(15))]; k = r / P[-1][0]; return lathe(name, [(x * k, y) for x, y in P], m, n)
def lugs(R, w, L, z0, z1, m, lug=3.2, drop=2.6, **k):
    """Quatre cornes galbées, larges à la carrure. w = entre-cornes, L = longueur corne à corne."""
    for sx in (-1, 1):
        for sy in (-1, 1):
            x0 = sx * w / 2; y0 = math.sqrt(max(1, (R * .97) ** 2 - (w / 2 + lug) ** 2)) - 3.5; N = 16; V, F = [], []
            for i in range(N + 1):
                u = i / N; y = y0 + (L / 2 - y0) * u; dz = -drop * u ** 2.2; t = 1 - .42 * u ** 1.6; b = lug * (1.25 - .5 * u ** .8); xi, xo = x0, x0 + sx * b; h = z1 - z0; top = z1 + dz; bot = top - h * t
                V += [(xi, sy * y, bot), (xo, sy * y, bot), (xo + sx * -.1, sy * y, top - .55), (xi + sx * b * .55, sy * y, top), (xi, sy * y, top - .1)]
            K = 5
            for i in range(N): F += [(K * i + a, K * i + (a + 1) % K, K * i + K + (a + 1) % K, K * i + K + a) for a in range(K)]
            F += [tuple(range(K)), tuple(K * N + a for a in range(K))]; o = add('corne', V, F, m, bevel=.18, smooth=28, **k); fix(o)
def fix(o):
    import bmesh; b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(o.data); b.free()
def strap(w0, w1, y0, L, z, m, th=2.6, curl=1., stitch=None):
    """Un bracelet cuir qui plonge derrière le poignet."""
    for s in (-1, 1):
        N = 40; V, F = [], []; R = 26 / curl
        for i in range(N + 1):
            u = i / N; a = u * L / R; y = y0 + R * math.sin(a); zz = z - R * (1 - math.cos(a)); w = (w0 + (w1 - w0) * u) / 2; ny, nz = math.sin(a), math.cos(a); t = th * (1 - .3 * u)
            for x, q in ((-w, 0), (-w * .93, .78), (-w * .6, 1), (0, 1.06), (w * .6, 1), (w * .93, .78), (w, 0), (0, -.3)): V.append((x, s * (y + ny * t * q * .5), zz + nz * t * q * .5))
        K = 8
        for i in range(N): F += [(K * i + a, K * i + (a + 1) % K, K * i + K + (a + 1) % K, K * i + K + a) for a in range(K)]
        F.append(tuple(range(K))); F.append(tuple(K * N + a for a in range(K))); fix(add('cuir', V, F, m, smooth=50))
        if stitch:
            V, F = [], []
            for i in range(2, 2 * N, 1):
                u = i / (2 * N); a = u * L / R; y = y0 + R * math.sin(a); zz = z - R * (1 - math.cos(a)); w = (w0 + (w1 - w0) * u) / 2 * .84; t = th * (1 - .3 * u) * .47; ny, nz = math.sin(a), math.cos(a)
                for sx in (-1, 1):
                    b = len(V); V += [(sx * w + dx, s * (y + ny * t + dy * nz), zz + nz * t - dy * ny + .06) for dx, dy in ((-.13, -.22), (.13, -.22), (.13, .22), (-.13, .22))]; F.append((b, b + 1, b + 2, b + 3))
            add('piqure', V, F, stitch, smooth=0)
def bracelet(w0, w1, y0, z, mb, mp, n=9, pitch=3.4, cols=((-.36, .28), (0, .4), (.36, .28)), th=2.4, curl=1.):
    """Un bracelet métal à maillons : cols = (centre, largeur) en fraction, matière polie pour les maillons impairs."""
    R = 26 / curl
    for s in (-1, 1):
        V, F = [], []
        for i in range(31):   # une âme sombre sous les maillons
            a = i / 30 * n * pitch / R; w = (w0 + (w1 - w0) * i / 30) * .47; V += [(-w, s * (y0 + R * .985 * math.sin(a)), z - R * (1 - .97 * math.cos(a))), (w, s * (y0 + R * .985 * math.sin(a)), z - R * (1 - .97 * math.cos(a)))]
        F = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(30)]; add('ame', V, F, mb)
        for i in range(n):
            a = (i + .5) * pitch / R; y = y0 + R * math.sin(a); zz = z - R * (1 - math.cos(a)); w = w0 + (w1 - w0) * i / n
            for j, (cx, cw) in enumerate(cols):
                o = box('maillon', 0, 0, w * cw * .97, pitch * .93, -th / 2, th / 2, mp if j % 2 else mb, bevel=.38, smooth=40); o.location = (cx * w, s * (y + (.5 * pitch * nzs(a) if j % 2 else 0)), zz); o.rotation_euler = (-s * a, 0, 0)
def nzs(a): return 0
def crown(x, m, r=3, l=3, z=0, a=0, teeth=36, parent=None):
    """Une couronne cannelée sur le flanc (a = angle depuis 3 h)."""
    P = []; n = teeth * 4
    for k, (rr, xx) in enumerate(((0, l), (r * .8, l), (r * .97, l - .25), (r * .97, .3), (r * .8, 0), (0, 0))): P.append((rr, xx))
    V, F = [], []
    for k, (rr, xx) in enumerate(P):
        for i in range(n): t = i * TAU / n; q = rr * (1 - (.055 if i % 4 < 2 and k in (2, 3) else 0)); V.append((x + xx, q * math.cos(t), z + q * math.sin(t)))
    for k in range(len(P) - 1): F += [(k * n + i, k * n + (i + 1) % n, k * n + n + (i + 1) % n, k * n + n + i) for i in range(n)]
    o = add('couronne', V, F, m, parent, smooth=25); fix(o); e = empty('axe', parent=parent); o.parent = e; e.rotation_euler = (0, 0, a); return o
def pusher(x, m, r=1.6, l=2.6, z=0, a=0): o = lathe('poussoir', [(0, l), (r * .85, l), (r, l - .2), (r, l - 1), (r * .55, l - 1), (r * .55, -.5)], m, 48); o.rotation_euler = (0, math.pi / 2, 0); o.location = (x, 0, z); e = empty('axe'); o.parent = e; e.rotation_euler = (0, 0, a); return o
def studio(s, fond=(0, 0, 0), key=1., warm=True):
    """Fond noir, grands panneaux de lumière : ce sont leurs reflets qui dessinent le métal."""
    w = D.worlds.new('w'); s.world = w; w.use_nodes = True; t = w.node_tree; bk = t.nodes['Background']; N = t.nodes.new; lp = N('ShaderNodeLightPath'); mx = N('ShaderNodeMix'); mx.data_type = 'RGBA'; tc = N('ShaderNodeTexCoord'); sx = N('ShaderNodeSeparateXYZ'); wv = N('ShaderNodeTexNoise'); wv.inputs['Scale'].default_value = 1.6; wv.inputs['Detail'].default_value = 0; r = N('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position, e[0].color = .36, (.004, .004, .005, 1); e[1].position, e[1].color = .68, (1.1, .98, .84, 1); q = e.new(.52); q.color = (.12, .105, .09, 1)
    t.links.new(tc.outputs['Generated'], wv.inputs['Vector']); t.links.new(wv.outputs[0], r.inputs[0]); t.links.new(lp.outputs['Is Camera Ray'], mx.inputs[0]); t.links.new(r.outputs[0], mx.inputs[6]); mx.inputs[7].default_value = (*fond, 1); t.links.new(mx.outputs[2], bk.inputs[0]); bk.inputs[1].default_value = .9 * key
    def soft(loc, size, power, col=(1, 1, 1), tgt=(0, 0, 0)):
        l = D.lights.new('l', 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y = size; l.energy = power * key; l.color = col; o = D.objects.new('l', l); bpy.context.collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = False; return o
    W, C = ((1, .86, .66), (.8, .9, 1)) if warm else ((1, 1, 1), (1, 1, 1))
    return [soft((-70, 60, 95), (70, 26), 110000, W), soft((95, 10, 55), (14, 110), 62000, C), soft((-20, -105, 45), (120, 12), 42000, W), soft((0, 10, 130), (34, 34), 26000), soft((-110, -20, 12), (8, 90), 30000, W)]
def camera(s, lens=85):
    c = D.cameras.new('c'); c.lens = lens; o = D.objects.new('c', c); bpy.context.collection.objects.link(o); s.camera = o; c.clip_end = 2000; c.dof.use_dof = True; c.dof.aperture_fstop = 5.6; t = empty('cible'); t.parent = None; k = o.constraints.new('TRACK_TO'); k.target = t; k.track_axis = 'TRACK_NEGATIVE_Z'; k.up_axis = 'UP_Y'; c.dof.focus_object = t; return o, t
def orbit(cam, tgt, keys, n):
    """keys = [(part du plan, azimut°, élévation°, distance, cible)], interpolées en douceur."""
    for u, az, el, d, t in keys:
        f = 1 + u * (n - 1); a, e = math.radians(az), math.radians(el); cam.location = (t[0] + d * math.cos(e) * math.sin(a), t[1] - d * math.cos(e) * math.cos(a), t[2] + d * math.sin(e)); cam.keyframe_insert('location', frame=f); tgt.location = t; tgt.keyframe_insert('location', frame=f)
def curves(o):
    ad = o.animation_data; a = ad and ad.action
    if not a: return []
    return [f for l in a.layers for st in l.strips for b in st.channelbags for f in b.fcurves] if hasattr(a, 'layers') else a.fcurves
def linear(o):
    for f in curves(o):
        for k in f.keyframe_points: k.interpolation = 'LINEAR'
def run(s, name, n, w, h, out, frames=None):
    s.render.resolution_x, s.render.resolution_y = w, h; s.frame_start, s.frame_end = 1, n; os.makedirs(f'{out}/{name}', exist_ok=True); i, k = map(int, os.environ.get('PART', '0/1').split('/'))
    for f in frames or range(1 + i, n + 1, k):
        p = f'{out}/{name}/{f:04d}.jpg'
        if os.path.exists(p): continue
        s.frame_set(f); s.render.filepath = p; bpy.ops.render.render(write_still=True)
