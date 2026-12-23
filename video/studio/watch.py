"""Montres paramétriques rendues en studio (Blender Cycles). Unité : 1 = 10 mm."""
import bpy, bmesh, math, sys, json, os
from math import sin, cos, pi, radians
from mathutils import Vector, Matrix, Euler
HERE=os.path.dirname(os.path.abspath(__file__)); FONT=os.environ.get('W_FONT', os.path.join(HERE,'..','jost.ttf'))
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.device='CPU'; s.cycles.use_denoising=True; s.cycles.denoiser='OPENIMAGEDENOISE'
    s.cycles.max_bounces=8; s.cycles.glossy_bounces=5; s.cycles.transparent_max_bounces=8; s.cycles.caustics_reflective=False; s.cycles.caustics_refractive=False; s.cycles.sample_clamp_indirect=6
    s.view_settings.view_transform='AgX'; s.view_settings.look='AgX - Medium High Contrast'
    return s
def mat(name,color=(.8,.8,.8),metal=1.,rough=.15,aniso=0.,rot=0.,bump=None,coat=0.,emit=0.,sheen=0.):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; p=next(x for x in n if x.type=='BSDF_PRINCIPLED'); I=p.inputs
    I['Base Color'].default_value=(*color,1); I['Metallic'].default_value=metal; I['Roughness'].default_value=rough
    if aniso:
        I['Anisotropic'].default_value=aniso; I['Anisotropic Rotation'].default_value=rot
        t=n.new('ShaderNodeTangent'); t.direction_type='RADIAL'; t.axis='Z'; l.new(t.outputs[0],I['Tangent'])
    if coat: I['Coat Weight'].default_value=coat; I['Coat Roughness'].default_value=.04
    if emit: I['Emission Color'].default_value=(*color,1); I['Emission Strength'].default_value=emit
    if bump:
        kind,scale,st=bump; tc=n.new('ShaderNodeTexCoord'); b=n.new('ShaderNodeBump'); b.inputs['Strength'].default_value=st; b.inputs['Distance'].default_value=.02
        if kind=='rings':
            w=n.new('ShaderNodeTexWave'); w.wave_type='RINGS'; w.rings_direction='Z'; w.inputs['Scale'].default_value=scale; l.new(tc.outputs['Object'],w.inputs['Vector']); l.new(w.outputs['Fac'],b.inputs['Height'])
        elif kind=='leather':
            v=n.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value=scale; v.feature='F1'; no=n.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=scale*2.2; no.inputs['Detail'].default_value=6; a=n.new('ShaderNodeMath'); l.new(tc.outputs['Object'],v.inputs['Vector']); l.new(tc.outputs['Object'],no.inputs['Vector']); l.new(v.outputs['Distance'],a.inputs[0]); l.new(no.outputs['Fac'],a.inputs[1]); l.new(a.outputs[0],b.inputs['Height'])
        elif kind=='brush':
            mp=n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=scale; no=n.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=1; no.inputs['Detail'].default_value=3; l.new(tc.outputs['Object'],mp.inputs['Vector']); l.new(mp.outputs[0],no.inputs['Vector']); l.new(no.outputs['Fac'],b.inputs['Height'])
        elif kind=='grain':
            no=n.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=scale; no.inputs['Detail'].default_value=2; l.new(tc.outputs['Object'],no.inputs['Vector']); l.new(no.outputs['Fac'],b.inputs['Height'])
        l.new(b.outputs[0],I['Normal'])
    return m
def obj(name,verts,faces,m,smooth=True,bevel=0,seg=3,parent=None):
    me=bpy.data.meshes.new(name); me.from_pydata(verts,[],faces); me.update(); bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free()
    o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o); me.materials.append(m)
    if smooth:
        me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); me.set_sharp_from_angle(angle=radians(28))
    if bevel:
        b=o.modifiers.new('b','BEVEL'); b.width=bevel; b.segments=seg; b.limit_method='ANGLE'; b.angle_limit=radians(28); b.harden_normals=True
    if parent: o.parent=parent
    return o
def lathe(name,prof,m,n=180,parent=None,knurl=0,depth=0,kr=0,**k):
    v=[];f=[];c=len(prof)
    for i in range(n):
        a=2*pi*i/n
        for r,z in prof:
            rr=r-(depth*(.5+.5*cos(knurl*a))**2 if knurl and r>=kr else 0); v.append((rr*sin(a),rr*cos(a),z))
    for i in range(n):
        for j in range(c-1): f.append((i*c+j,((i+1)%n)*c+j,((i+1)%n)*c+j+1,i*c+j+1))
    return obj(name,v,f,m,parent=parent,**k)
def disc(name,r,z,m,n=180,parent=None,loc=(0,0),r0=0):
    if r0: o=lathe(name,[(r0,0),(r,0)],m,n,parent)
    else: o=obj(name,[(r*sin(2*pi*i/n),r*cos(2*pi*i/n),0) for i in range(n)],[tuple(range(n))],m,smooth=False,parent=parent)
    o.location=(loc[0],loc[1],z); return o
def prism(name,poly,z0,z1,m,bevel=.01,parent=None,rot=0,loc=(0,0),ridge=0,seg=2):
    """Contour (x,y) extrudé ; ridge>0 : arête centrale (aiguilles et index facettés)."""
    n=len(poly);v=[(x,y,z0) for x,y in poly]+[(x,y,z1) for x,y in poly]; f=[tuple(range(n))[::-1]]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]
    if ridge:
        ys=[p[1] for p in poly]; a,b=min(ys),max(ys); d=min(.06,(b-a)*.12); v+=[(0,a+d,z1+ridge),(0,b-d,z1+ridge)]; A,B=2*n,2*n+1
        bm=bmesh.new(); vs=[bm.verts.new(p) for p in v]
        for q in f: bm.faces.new([vs[i] for i in q])
        top=vs[n:2*n]; cen=(a+b)/2
        near=[B if p[1]>cen else A for p in poly]
        for i in range(n):
            j=(i+1)%n; q=[top[i],top[j],vs[near[j]]]+([vs[near[i]]] if near[i]!=near[j] else []); bm.faces.new(q)
        me=bpy.data.meshes.new(name); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free(); o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o); me.materials.append(m)
        if parent: o.parent=parent
    else: o=obj(name,v,f+[tuple(range(n,2*n))],m,bevel=bevel,seg=seg,parent=parent)
    o.location=(loc[0],loc[1],0); o.rotation_euler=(0,0,-radians(rot)); return o
def text(s,size,x,y,z,m,parent,rot=0,ext=.004,sp=1.):
    c=bpy.data.curves.new('t','FONT'); c.body=s; c.size=size; c.align_x='CENTER'; c.align_y='CENTER'; c.extrude=ext; c.space_character=sp; c.font=bpy.data.fonts.load(FONT,check_existing=True); c.materials.append(m)
    o=bpy.data.objects.new('t',c); bpy.context.collection.objects.link(o); o.location=(x,y,z); o.rotation_euler=(0,0,-radians(rot)); o.parent=parent; return o
METAL=dict(acier=(.72,.73,.75),or_=(.95,.66,.30),rose=(.90,.55,.40),noir=(.025,.025,.028),titane=(.42,.41,.40))
def path(t,start=2.05,drop=1.):
    """Courbe du bracelet : t = longueur depuis la corne ; rend (y, z, angle)."""
    y,z,a=start,-.10,radians(8); st=.05; s=0
    while s<t:
        d=min(st,t-s); a=min(radians(8)+s*radians(30)*drop,radians(96)); y+=cos(a)*d; z-=sin(a)*d; s+=d
    return y,z,a
def strap(root,m,sign,w0=1.0,w1=.86,L=5.2,th=.16,stitch=None,drop=1.):
    v=[];f=[];N=70;prof=[(-1,-.5),(-1,.12),(-.93,.42),(-.80,.62),(-.5,.80),(0,.86),(.5,.80),(.80,.62),(.93,.42),(1,.12),(1,-.5)];c=len(prof)
    for i in range(N+1):
        t=L*i/N; y,z,a=path(t,drop=drop); w=w0+(w1-w0)*min(1,t/3.2); h=th*(1.35 if t<.9 else 1.35-.35*min(1,(t-.9)/.8))
        for px,pz in prof: v.append((px*w,sign*(y+sin(a)*pz*h),z+cos(a)*pz*h))
    for i in range(N):
        for j in range(c): f.append((i*c+j,(i+1)*c+j,(i+1)*c+(j+1)%c,i*c+(j+1)%c))
    f+=[tuple(range(c)),tuple(range(N*c,N*c+c))]
    o=obj('strap',v,f,m,parent=root); o.data.set_sharp_from_angle(angle=radians(60))
    if stitch:
        for i in range(44):
            t=.25+i*.112
            if t>L-.2: break
            y,z,a=path(t,drop=drop); w=w0+(w1-w0)*min(1,t/3.2); h=th*(1.35 if t<.9 else 1.35-.35*min(1,(t-.9)/.8))
            for sx in (-1,1):
                bpy.ops.mesh.primitive_uv_sphere_add(segments=10,ring_count=6,radius=1); s=bpy.context.object; s.scale=(.013,.038,.012); s.location=(sx*w*.84,sign*(y+sin(a)*.62*h),z+cos(a)*.62*h); s.rotation_euler=(-sign*a,0,0); s.data.materials.append(stitch); s.parent=root
def bracelet(root,pol,bru,style,sign,w0=.98,w1=.80,L=5.2,drop=1.):
    step=.40 if style=='oyster' else .27; cols={'oyster':[(-.74,.25,0,bru),(0,.47,0,pol),(.74,.25,0,bru)],'jubile':[(-.80,.19,0,bru),(-.42,.17,.5,pol),(0,.20,0,pol),(.42,.17,.5,pol),(.80,.19,0,bru)]}[style]
    k=0
    while k*step<L:
        for cx,cw,off,m in cols:
            t=(k+.5+off)*step-.12; y,z,a=path(max(0,t),drop=drop); w=w0+(w1-w0)*min(1,max(0,t)/3.2); hw,hl,hh=cw*w,step*.485,.105
            pr=[]; 
            for i in range(9): q=-1+i/4; pr.append((q*hl,hh*(1-.35*q*q*q*q)))
            pr+=[(hl,-hh),(-hl,-hh)]; n=len(pr); v=[(x,yy,zz) for x in(-hw,hw) for yy,zz in pr]; f=[tuple(range(n)),tuple(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]
            o=obj('link',v,f,m,bevel=.018,seg=2,parent=root); o.location=(cx*w,sign*y,z); o.rotation_euler=(-sign*a,0,0)
        k+=1
def hand(kind,L,w,z,m,root,rot,lume=None,tail=.28):
    if kind=='dauphine': o=prism('h',[(-w*.35,-tail),(w*.35,-tail),(w,.0),(0,L),(-w,0)],z,z+.012,m,parent=root,rot=rot,ridge=.030)
    elif kind=='baton': o=prism('h',[(-w,-tail),(w,-tail),(w*.86,L),(-w*.86,L)],z,z+.014,m,parent=root,rot=rot,ridge=.018)
    else: # plongeuse
        o=prism('h',[(-w*.5,-tail),(w*.5,-tail),(w*.5,.18),(w*1.25,.30),(w*1.05,L-.14),(0,L),(-w*1.05,L-.14),(-w*1.25,.30),(-w*.5,.18)],z,z+.02,m,parent=root,rot=rot,bevel=.007)
    if lume:
        a=.38 if kind=='plonge' else L*.30; k=.72 if kind=='plonge' else .42
        prism('hl',[(-w*k,a),(w*k,a),(w*k*.85,L-.17),(-w*k*.85,L-.17)],z+.02,z+.034,lume,parent=root,rot=rot,bevel=.004)
    return o
def build(c):
    """Construit une montre et rend son objet racine."""
    g=lambda k,d=None:c.get(k,d)
    root=bpy.data.objects.new('watch',None); bpy.context.collection.objects.link(root)
    M=METAL[g('metal','acier')]; M2=METAL[g('metal2',g('metal','acier'))]; dark=g('metal')=='noir'
    pol=mat('poli',M,rough=.24 if dark else .07); pol2=mat('poli2',M2,rough=.24 if M2==METAL['noir'] else .07); bru=mat('brosse',M,rough=.30,aniso=.75,rot=0); bl=mat('satine',M,rough=.27,bump=('brush',(6,260,260),.12))
    ind=mat('index',METAL[g('index','acier')],rough=.06); lum=mat('lume',(.82,.90,.80),0,.5,emit=.10); ink=mat('encre',g('ink',(.9,.9,.88)),0,.4)
    dc=g('dial',(.02,.05,.16)); tex=g('texture','soleil')
    dm=mat('cadran',dc,*{'soleil':(.92,.30,.86,.25),'mat':(0,.55),'laque':(0,.18),'grain':(.7,.42)}[tex],bump=('grain',90,.25) if tex=='grain' else None,coat={'laque':.5,'soleil':.12}.get(tex,0))
    # boîtier
    lathe('carrure',[(1.60,-.42),(1.84,-.40),(1.95,-.30),(1.99,-.16),(1.99,.12),(1.95,.20),(1.86,.22)],bru,parent=root,n=256)
    diver=g('bezel')=='plonge'; tach=g('bezel')=='tachy'
    if diver:
        lathe('lunette',[(1.90,.20),(2.03,.22),(2.05,.27),(2.05,.38),(1.99,.45),(1.93,.462)],pol2,n=960,knurl=80,depth=.045,kr=2.0,parent=root)
        cer=mat('ceramique',g('insert',(.008,.008,.01)),0,.10,coat=1); lathe('insert',[(1.935,.462),(1.90,.474),(1.60,.52),(1.575,.505),(1.56,.44)],cer,parent=root,n=256)
        wm=mat('grave',METAL[g('metal2')] if g('metal2') else (.85,.86,.86),1 if g('metal2') else .2,.3)
        sl=math.atan2(.046,.30)
        def put(o,a,r): o.rotation_mode='XYZ'; e=Matrix.Rotation(-radians(a),4,'Z')@Matrix.Translation((0,r,.4995-(r-1.75)*.155))@Matrix.Rotation(-sl,4,'X'); o.matrix_local=e
        for i in range(60):
            if i%5==0 and i%10==0: continue
            if i<15 or i%5==0:
                L=.085 if i%5==0 else .045; W=.018 if i%5==0 else .008; put(prism('m',[(-W,-L),(W,-L),(W,L),(-W,L)],0,.004,wm,0,root),i*6,1.75)
        for i in range(10,60,10): put(text(str(i),.235,0,0,0,wm,root,ext=.003),i*6,1.745)
        put(prism('tri',[(-.10,.09),(.10,.09),(0,-.10)],0,.004,wm,0,root),0,1.75); put(disc('perle',.036,0,lum,40,root),0,1.77); bpy.data.objects['perle'].matrix_local=Matrix.Translation((0,1.772,.503))@Matrix.Rotation(-sl,4,'X')
        ri=1.56
    elif tach:
        lathe('lunette',[(1.88,.20),(1.985,.22),(1.99,.30),(1.95,.36),(1.93,.372)],pol2,parent=root,n=256); cer=mat('ceramique',g('insert',(.01,.01,.012)),0,.12,coat=1)
        lathe('insert',[(1.93,.372),(1.66,.455),(1.63,.45),(1.62,.40)],cer,parent=root,n=256); wm=mat('grave',(.85,.86,.86),.2,.35); sl=math.atan2(.083,.27)
        def put(o,a,r): o.matrix_local=Matrix.Rotation(-radians(a),4,'Z')@Matrix.Translation((0,r,.372+(1.93-r)*.307+.002))@Matrix.Rotation(-sl,4,'X')
        for v in (400,300,240,200,180,160,140,130,120,110,100,90,80,75,70,65,60): put(text(str(v),.115,0,0,0,wm,root,ext=.002),3600/v*6 if v!=60 else 0,1.775)
        ri=1.62
    else:
        fl=g('bezel')=='cannelee'
        if fl: lathe('lunette',[(1.88,.20),(1.96,.22),(1.965,.27),(1.70,.46),(1.665,.45),(1.65,.38)],pol2,n=1200,knurl=60,depth=.05,kr=1.80,parent=root)
        else: lathe('lunette',[(1.86,.20),(1.955,.215),(1.965,.27),(1.93,.34),(1.86,.40),(1.77,.43),(1.72,.425),(1.70,.36)],pol2,parent=root,n=256)
        ri=1.66 if fl else 1.70
    lathe('rehaut',[(ri,.44 if diver else .38),(ri-.02,.30),(ri-.09,.16)],mat('rehaut',g('flange',dc if tex!='soleil' else tuple(x*.5 for x in dc)),.2,.35),parent=root,n=256)
    R=ri-.08; D=.16; disc('cadran',R,D,dm,parent=root)
    # cornes
    lw,lt=1.02,.36
    for sx in(-1,1):
        for sy in(-1,1):
            pr=[(1.40,.15),(1.62,.17),(2.0,.09),(2.32,-.10),(2.47,-.30),(2.49,-.42),(2.40,-.45),(2.15,-.36),(1.7,-.34),(1.40,-.36)]; n=len(pr); x0,x1=sx*lw,sx*(lw+lt); v=[(x0,sy*y,z) for y,z in pr]+[(x1-sx*.10*max(0,(y-1.5)),sy*y,z) for y,z in pr]
            obj('corne',v,[tuple(range(n)),tuple(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)],bl if g('lugs','brosse')=='brosse' else pol,bevel=.028,seg=3,parent=root)
    # couronne et poussoirs
    def side(prof,m,ang,kn=0,z=-.08):
        o=lathe('cour',prof,m,n=480 if kn else 96,knurl=kn,depth=.03,kr=.2,parent=root); o.matrix_local=Matrix.Rotation(-radians(ang),4,'Z')@Matrix.Translation((0,1.96,z))@Matrix.Rotation(-pi/2,4,'X')
    side([(.13,0),(.13,.08),(.23,.09),(.27,.12),(.27,.34),(.24,.39),(.0001,.41)],pol2,90,28)
    if g('chrono'):
        for a in(62,118): side([(.075,-.05),(.075,.17),(.13,.18),(.14,.20),(.14,.29),(.12,.32),(.0001,.325)],pol2,a)
    # cadran
    st=g('style','baton'); subs=g('subs',[]); 
    def free(x,y,r): return all((x-sx)**2+(y-sy)**2>(sr+r)**2 for sx,sy,sr,*_ in subs)
    for i in range(60):
        a=radians(i*6); big=i%5==0; L=.05 if big else .032; W=.009 if big else .0045; rr=R-.05-L; prism('t',[(-W,-L),(W,-L),(W,L),(-W,L)],D,D+.003,ink,0,root,rot=i*6,loc=(rr*sin(a),rr*cos(a)))
    ro=R-.20
    for h in range(12):
        a=radians(h*30); L=(.20 if h%3 else .23)
        if st=='plonge':
            r=ro-.12; x,y=r*sin(a),r*cos(a)
            if h==3 and g('date'): continue
            if not free(x,y,.02): continue
            if h==0: P=[(-.17,.14),(.17,.14),(0,-.18)]
            elif h%3==0: P=[(-.065,-.19),(.065,-.19),(.065,.14),(-.065,.14)]
            else: P=[(.115*sin(2*pi*k/40),.115*cos(2*pi*k/40)) for k in range(40)]
            prism('i',P,D,D+.035,ind,.006,root,rot=h*30,loc=(x,y)); prism('il',[(p*.80,q*.80) for p,q in P],D+.035,D+.043,lum,.004,root,rot=h*30,loc=(x,y)); continue
        if st=='romain' and not subs:
            r=ro-.13; text(['XII','I','II','III','IIII','V','VI','VII','VIII','IX','X','XI'][h],.33,r*sin(a),r*cos(a),D+.004,ind if g('index') else ink,root,rot=h*30,ext=.010); continue
        if st=='arabe':
            if h==3 and g('date'): continue
            r=ro-.14; x,y=r*sin(a),r*cos(a)
            if free(x,y,.10): text(str(h or 12),.36,x,y,D+.01,ind,root,ext=.016)
            continue
        W=.030 if st=='baton' else .045
        for dx in((-.055,.055) if h==0 else (0,)):
            r=ro-L; x,y=r*sin(a)+dx*cos(a),r*cos(a)-dx*sin(a)
            if h==3 and g('date'): r=ro-.05; continue
            LL=L
            if not free(x,y,.12): LL=.07; r=ro-LL+.03; x,y=r*sin(a)+dx*cos(a),r*cos(a)-dx*sin(a)
            if not free(x,y,.0): continue
            P=[(-W,-LL),(W,-LL),(W,LL),(-W,LL)] if st=='baton' else [(-W*.35,-LL),(W*.35,-LL),(W,LL),(-W,LL)]
            prism('i',P,D+.002,D+.035,ind,parent=root,rot=h*30,loc=(x,y),ridge=.022)
    ty=.74 if not any(s[1]>.4 for s in subs) else .98
    if not any(s[1]>.4 for s in subs):
        if os.environ.get('W_NOM','10-10'): text('10-10',.20,0,ty,D+.002,ink,root,ext=.004,sp=1.05)
    if g('sub1'): text(g('sub1'),.085,0,-.62,D+.002,ink,root,ext=.002,sp=1.25)
    if g('date'):
        x=ro-.16; prism('df',[(-.20,-.145),(.20,-.145),(.20,.145),(-.20,.145)],D,D+.022,ind,.008,root,loc=(x,0)); prism('dw',[(-.165,-.11),(.165,-.11),(.165,.11),(-.165,.11)],D+.022,D+.0225,mat('disque',(.86,.86,.84),0,.5),0,root,loc=(x,0)); text(str(g('date')),.20,x,0,D+.0235,mat('noirci',(.01,.01,.01),0,.5),root,ext=.001)
    for sx,sy,sr,*o in subs:
        sm=mat('sous',o[0] if o and o[0] else dc,.6 if tex!='mat' else 0,.32,bump=('rings',26,.35)); lathe('sc',[(sr,D+.001),(sr-.015,D+.012),(sr-.03,D+.001)],ind,parent=root,n=96).location=(sx,sy,0); disc('sd',sr-.03,D+.002,sm,96,root,(sx,sy)); pen=o[2] if len(o)>2 else ink
        pm=mat('p',pen,0,.4) if isinstance(pen,tuple) else pen
        for i in range(24 if sr<.5 else 60):
            n=24 if sr<.5 else 60; a=2*pi*i/n; L=.028 if i%(n//12)==0 else .016; r=sr-.05-L; prism('st',[(-.004,-L),(.004,-L),(.004,L),(-.004,L)],D+.004,D+.007,pm,0,root,rot=360*i/n,loc=(sx+r*sin(a),sy+r*cos(a)))
        an=o[1] if len(o)>1 else 0; q=prism('sh',[(-.018,-.10),(.018,-.10),(.006,sr-.08),(-.006,sr-.08)],D+.02,D+.03,mat('sa',g('seconde'),0,.3) if g('seconde') and g('subcolor') else ind,.003,root,rot=an,loc=(sx,sy)); lathe('sp',[(.045,D+.02),(.045,D+.036),(.0001,D+.04)],ind,48,root).location=(sx,sy,0)
    if g('lune'):
        sx,sy=0,-.72; nb=mat('ciel',(.008,.02,.12),.5,.25,coat=1); disc('ciel',.36,D+.003,nb,96,root,(sx,sy)); disc('lune',.15,D+.005,mat('lune',METAL['or_'],1,.22,bump=('grain',30,.5)),64,root,(sx+.06,sy+.08))
        import random; random.seed(4)
        for _ in range(26):
            a,r=random.random()*6.28,.33*math.sqrt(random.random()); 
            if (r*cos(a)-.06)**2+(r*sin(a)-.08)**2>.03: disc('et',.008,D+.0055,mat('or',METAL['or_'],1,.2),8,root,(sx+r*cos(a),sy+r*sin(a)))
        lathe('cl',[(.39,D),(.385,D+.02),(.355,D+.02),(.35,D)],ind,96,root).location=(sx,sy,0)
    # aiguilles
    hk=g('hands','dauphine'); hm=mat('aig',g('handcolor'),1,.08) if g('handcolor') else ind; H,Mi,S=g('time',(10,9.4,34)); ha=(H%12+Mi/60)*30
    lm=lum if st=='plonge' or g('lume') else None
    c['_h']=hand(hk,.86,.075 if hk!='baton' else .050,.215,hm,root,ha,lm); c['_m']=hand(hk,1.30,.060 if hk!='baton' else .036,.262,hm,root,Mi*6,lm)
    sm=mat('trot',g('seconde'),0,.25,coat=1) if g('seconde') else hm; sec=prism('s',[(-.013,-.42),(.013,-.42),(.005,1.42),(-.005,1.42)],.318,.326,sm,.002,root,rot=S*6); c['_s']=sec; lathe('contre',[(.055,.316),(.055,.33),(.0001,.332)],sm,48,sec).location=(0,-.36,0)
    if lm: lathe('sl',[(.055,.326),(.055,.334),(.0001,.336)],lum,48,sec).location=(0,1.02,0)
    lathe('canon',[(.085,.20),(.085,.335),(.07,.35),(.0001,.352)],hm,64,root)
    # verre : reflets seuls, sans réfraction
    gm=bpy.data.materials.new('verre'); gm.use_nodes=True; n=gm.node_tree.nodes; l=gm.node_tree.links; n.clear(); out=n.new('ShaderNodeOutputMaterial'); mx=n.new('ShaderNodeMixShader'); tr=n.new('ShaderNodeBsdfTransparent'); gl=n.new('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value=.02; fr=n.new('ShaderNodeFresnel'); fr.inputs['IOR'].default_value=float(os.environ.get('W_IOR','1.07')); l.new(fr.outputs[0],mx.inputs[0]); l.new(tr.outputs[0],mx.inputs[1]); l.new(gl.outputs[0],mx.inputs[2]); l.new(mx.outputs[0],out.inputs[0])
    z=.50 if diver else .43; lathe('verre',[(ri-.004,z-.04),(ri-.03,z)]+[(ri*(1-k/10)*.98,z+.045*(1-(1-k/10)**2)) for k in range(1,10)]+[(.0001,z+.045)],gm,parent=root,n=128)
    lathe('fond',[(1.7,-.42),(1.5,-.50),(.0001,-.50)],pol,parent=root)
    # bracelet
    b=g('band','cuir'); dr=g('drop',1.)
    if b in('oyster','jubile'):
        sat=mat('maillon',M,rough=.26,bump=('brush',(240,5,240),.10)); 
        for s in(1,-1):
            bracelet(root,pol2,sat,b,s,drop=dr); prism('bout',[(-1.0,1.70),(1.0,1.70),(1.0,2.02),(-1.0,2.02)] if s>0 else [(-1.0,-2.02),(1.0,-2.02),(1.0,-1.70),(-1.0,-1.70)],-.22,.03,sat,.03,root)
    else:
        lm=mat('cuir',g('bandcolor',(.03,.012,.006)),0,.42 if b=='cuir' else .55,bump=('leather',9 if b=='cuir' else 40,.55 if b=='cuir' else .10))
        for s in(1,-1): strap(root,lm,s,stitch=mat('fil',g('stitch'),0,.7) if g('stitch') else None,drop=dr)
    return root
def area(loc,to,sx,sy,power,color=(1,1,1),cam=False):
    L=bpy.data.lights.new('a','AREA'); L.shape='RECTANGLE'; L.size=sx; L.size_y=sy; L.energy=power; L.color=color; o=bpy.data.objects.new('a',L); bpy.context.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); o.visible_camera=cam; return o
def studio(bg,floor=None,rough=.6,key=1.,rim=(1,1,1),world=.02):
    w=bpy.data.worlds.new('w'); bpy.context.scene.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.16,.165,.175,1); w.node_tree.nodes['Background'].inputs[1].default_value=world*50
    area((-7,4,9),(0,0,0),5,7,900*key); area((6.5,-1,5),(0,0,0),1.2,8,420*key,rim); area((0,9,3.5),(0,0,0),9,1.4,380*key); area((1.5,11,18),(0,0,0),9,5,520*key); area((-1.5,-13,9),(0,0,0),7,2.4,260*key); area((-6,-6,3),(0,0,0),1.,6,150*key,rim)
    if floor is not None:
        m=mat('sol',bg,0,rough); bpy.ops.mesh.primitive_plane_add(size=4000,location=(0,0,floor)); bpy.context.object.data.materials.append(m)
def camera(loc,to,lens=90,f=None,focus=None,roll=0):
    c=bpy.data.cameras.new('c'); c.lens=lens; o=bpy.data.objects.new('c',c); bpy.context.collection.objects.link(o); o.location=loc; q=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y'); o.rotation_euler=(q@Euler((0,0,radians(roll))).to_quaternion()).to_euler(); bpy.context.scene.camera=o
    if f: c.dof.use_dof=True; c.dof.aperture_fstop=f; c.dof.focus_distance=(Vector(focus or to)-Vector(loc)).length
    return o
def render(path,w,h,spp,scale=100):
    s=bpy.context.scene; s.render.resolution_x=w; s.render.resolution_y=h; s.render.resolution_percentage=scale; s.cycles.samples=spp; s.cycles.use_adaptive_sampling=True; s.cycles.adaptive_threshold=.03; s.render.image_settings.file_format='JPEG' if path.endswith('jpg') else 'PNG'; s.render.image_settings.quality=92; s.render.filepath=path; bpy.ops.render.render(write_still=True)
