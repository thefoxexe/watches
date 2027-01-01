"""Style « à facettes, la nuit » : python facettes.py <sortie.jpg> <largeur> <spp> <plan> — un homme et sa montre qui parle."""
import bpy,sys,os,bmesh,random
from math import sin,cos,pi,radians as rd
from mathutils import Vector,Matrix
out,W,spp,plan=sys.argv[1:5]; W,spp=int(W),int(spp)
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; C=bpy.context.collection; M={}; rnd=random.Random(7)
def mat(c,rough=.8,metal=0,emit=0):
    k=(c,rough,metal,emit)
    if k in M: return M[k]
    m=bpy.data.materials.new('m'); b=m.node_tree.nodes['Principled BSDF'].inputs; rgb=tuple((int(c[i:i+2],16)/255)**2.2 for i in(1,3,5))+(1,)
    b['Base Color'].default_value=rgb; b['Roughness'].default_value=rough; b['Metallic'].default_value=metal; b['Specular IOR Level'].default_value=.25
    if emit: b['Emission Color'].default_value=rgb; b['Emission Strength'].default_value=emit
    M[k]=m; return m
def obj(b,m,p=None,loc=(0,0,0),rot=(0,0,0)):
    d=bpy.data.meshes.new('d'); b.to_mesh(d); b.free(); d.materials.append(m); o=bpy.data.objects.new('o',d); C.objects.link(o); o.parent=p; o.location=loc; o.rotation_euler=tuple(map(rd,rot)); return o
def em(p=None,loc=(0,0,0),rot=(0,0,0)): e=bpy.data.objects.new('e',None); C.objects.link(e); e.parent=p; e.location=loc; e.rotation_euler=tuple(map(rd,rot)); return e
def hull(P,m,p=None,loc=(0,0,0),rot=(0,0,0)):
    b=bmesh.new(); [b.verts.new(v) for v in P]; r=bmesh.ops.convex_hull(b,input=b.verts[:]); bmesh.ops.delete(b,geom=[v for v in b.verts if not v.link_faces],context='VERTS'); bmesh.ops.recalc_face_normals(b,faces=b.faces[:]); return obj(b,m,p,loc,rot)
def box(sz,m,p=None,loc=(0,0,0),rot=(0,0,0)): b=bmesh.new(); bmesh.ops.create_cube(b,size=1); [setattr(v,'co',Vector((v.co.x*sz[0],v.co.y*sz[1],v.co.z*sz[2]))) for v in b.verts]; return obj(b,m,p,loc,rot)
def cyl(r,h,m,p=None,loc=(0,0,0),rot=(0,0,0),n=12,r2=None): b=bmesh.new(); bmesh.ops.create_cone(b,cap_ends=True,segments=n,radius1=r,radius2=r if r2 is None else r2,depth=h); return obj(b,m,p,loc,rot)
def loft(R,m,p=None,n=7,ph=0,closed=True): # anneaux (x,y,z,rx,ry), reliés en facettes triangulaires
    b=bmesh.new(); V=[[b.verts.new((x+rx*cos(2*pi*(i/n)+ph+j*.0),y+ry*sin(2*pi*(i/n)+ph),z)) for i in range(n)] for j,(x,y,z,rx,ry) in enumerate(R)]
    for a,c in zip(V,V[1:]):
        for i in range(n):
            q=[a[i],a[(i+1)%n],c[(i+1)%n],c[i]]
            (b.faces.new((q[0],q[1],q[2])),b.faces.new((q[0],q[2],q[3]))) if i%2 else (b.faces.new((q[0],q[1],q[3])),b.faces.new((q[1],q[2],q[3])))
    b.faces.new(V[0][::-1]); b.faces.new(V[-1]); bmesh.ops.recalc_face_normals(b,faces=b.faces[:]); return obj(b,m,p)
def limb(a,b,r1,r2,m,n=6,bulge=1.0): # un segment taillé entre deux points
    a,b=Vector(a),Vector(b); L=(b-a).length; o=loft([(0,0,0,r1,r1),(0,0,L*.45,(r1+r2)/2*bulge*1.06,(r1+r2)/2*bulge*1.06),(0,0,L,r2,r2)],m,None,n,.3); o.matrix_world=Matrix.Translation(a)@(b-a).to_track_quat('Z','Y').to_matrix().to_4x4(); return o
def ik(a,c,l1,l2,pole): # coude ou genou
    a,c,pole=Vector(a),Vector(c),Vector(pole); d=c-a; L=min(d.length,(l1+l2)*.999); d.normalize(); x=(l1*l1-l2*l2+L*L)/(2*L); h=max(0,l1*l1-x*x)**.5; u=(pole-d*pole.dot(d)).normalized(); return a+d*x+u*h,a+d*L
# ——— la montre, petite vedette : ses aiguilles font la bouche. 10 h 10, elle sourit ; 8 h 20, elle boude.
def montre(loc,rotz,s=1,humeur=1,look=(0,0),up=0,tilt=0,blink=0):
    w=em(None,loc,(0,tilt,rotz)); w.scale=(s,)*3; g=mat('#f2b23e',.34,.55); cu=mat('#8a4a22',.85); k=mat('#17110c',.6)
    for x in(-1,1): box((.045,.06,.085),cu,w,(x*.06,0,.042)); box((.062,.09,.022),k,w,(x*.06,-.012,.011))
    b=em(w,(0,0,.25+up)); cyl(.185,.11,g,b,(0,0,0),(90,0,0),14); cyl(.162,.02,mat('#c27f25',.35,.8),b,(0,-.052,0),(90,0,0),14); cyl(.150,.02,mat('#f6ecd6',.6,0,.10),b,(0,-.058,0),(90,0,0),28)
    for i in range(12): a=i*pi/6; box((.010,.006,.026 if i%3 else .036),g,b,(.130*sin(a),-.071,.130*cos(a)),(0,a*180/pi,0))
    cyl(.026,.035,g,b,(.20,0,0),(0,90,0),8)
    for x in(-1,1): box((.030,.014,max(.006,.062*(1-blink))),k,b,(x*.050+look[0]*.014,-.074,.062+look[1]*.012))
    for x in(-1,1): a=rd(60 if humeur>0 else 120)*x; L=.075; box((.014,.010,L),k,b,(L/2*sin(a),-.076,-.040+L/2*cos(a)),(0,a*180/pi,0))
    cyl(.012,.014,g,b,(0,-.078,-.040),(90,0,0),8)
    for x in(-1,1): box((.05,.05,.11),cu,b,(x*.205,0,-.06),(0,-x*(22 if humeur<0 else 140 if humeur>1 else 42),0))
    return w
# ——— l'homme
def main_(at,dirv,up,m,ouverte=0,side=1):
    d=Vector(dirv).normalized(); u=Vector(up); u=(u-d*u.dot(d)).normalized(); x=u.cross(d); h=em(); h.matrix_world=Matrix((x,d,u)).transposed().to_4x4(); h.location=at
    hull([(a*.036,y,b*.016) for a in(-1,1) for y in(0,.085) for b in(-1,1)]+[(.043,.05,0),(-.043,.05,0)],m,h)
    for i in range(4):
        X=-.029+i*.0195; c=28*(1-ouverte)+4; f=em(h,(X,.083,0),(-c*.8,0,(1.5-i)*(3 if ouverte else .5))); L=(.036,.041,.039,.030)[i]; box((.0165,L,.018),m,f,(0,L/2,0)); q=em(f,(0,L,0),(-c,0,0)); box((.0145,L*.85,.0155),m,q,(0,L*.42,0))
    t=em(h,(-side*.036,.030,0),(-18,0,side*42)); box((.019,.056,.020),m,t,(0,.026,0)); return h
def homme(loc,rotz,Lh=None,Rh=None,head=(0,0,0),bouche='plat',look=(0,0),lean=0,brow=0,top='#efe2c6',bas='#1d2140',peau='#f0b076',chev='#4b2413',montre_=True,wat=None):
    root=em(None,loc,(0,0,rotz)); bpy.context.view_layer.update(); B=root.matrix_world; sk=mat(peau,.75); tp=mat(top,.85); lg=mat(bas,.9); sh=mat('#120f12',.6); hr=mat(chev,.8); N=[]
    w=lambda v:B@Vector(v)
    def add(o): N.append(o); return o
    hips=[(x*.095,0,.93) for x in(-1,1)]; feet=[(-.11,.06,.09),(.11,-.06,.09)]
    for h,f in zip(hips,feet): k,_=ik(w(h),w(f),.43,.43,B.to_3x3()@Vector((0,-1,0))); limb(w(h),k,.100,.068,lg,7); limb(k,w(f),.070,.050,lg,6); o=hull([(x*.050,y,z) for x in(-1,1) for y,z in((-.17,-.09),(-.17,-.06),(-.05,.0),(.08,.01),(.09,-.09))],sh,root,f)
    hull([(x*.155,y,.985) for x in(-1,1) for y in(-.085,.085)]+[(x*.172,y,.90) for x in(-1,1) for y in(-.07,.08)]+[(0,-.07,.82),(0,.07,.82)],lg,root)
    T=em(root,(0,0,.90),(lean,0,0)); loft([(0,0,.015,.176,.118),(0,0,.07,.170,.114),(0,0,.14,.150,.104),(0,-.008,.30,.172,.115),(0,0,.44,.200,.118),(0,.005,.53,.175,.095),(0,.01,.575,.075,.065)],tp,T,8,pi/8)
    hull([(x*.055,-.052 if s else .045,z) for x in(-1,1) for s,z in((1,.555),(0,.575),(1,.61),(0,.625))],mat('#e3d3b2'),T); loft([(0,.01,.57,.050,.050),(0,-.005,.68,.047,.050)],sk,T,6)
    H=em(T,(0,-.005,.655),head); q=1.0
    hull([(x*.042,-.120,.005) for x in(-1,1)]+[(x*.095,-.075,.035) for x in(-1,1)]+[(x*.112,.010,.060) for x in(-1,1)]+[(x*.118,-.075,.130) for x in(-1,1)]+[(x*.108,-.108,.205) for x in(-1,1)]+[(x*.118,.03,.25) for x in(-1,1)]+[(x*.06,.12,.10) for x in(-1,1)]+[(x*.07,.13,.24) for x in(-1,1)]+[(0,-.128,.110),(0,-.122,.215)],sk,H)
    hull([(0,-.178,.098),(.022,-.118,.086),(-.022,-.118,.086),(.010,-.112,.168),(-.010,-.112,.168)],mat('#f6bd88',.75),H)
    for x in(-1,1): hull([(x*.108,.005,.10),(x*.108,.045,.10),(x*.128,.035,.150),(x*.108,.0,.145),(x*.108,.045,.15)],sk,H)
    for x in(-1,1):
        ink=mat('#1a0f0c',.35); ex=x*.050+look[0]*.010; ez=.150+look[1]*.008; hull([(ex+u*.019*(1 if abs(v)<1 else .6),y,ez+v*.032) for u in(-1,1) for v in(-1,-.5,.5,1) for y in(-.131,-.10)],ink,H); box((.010,.004,.013),mat('#ffffff',.3,0,1.2),H,(ex-.007,-.1325,ez+.013))
        box((.060,.020,.015),hr,H,(x*.053,-.127,.208+brow*.012),(0,x*brow*-10,x*10))
    dk=mat('#5b1d16',.8)
    if bouche=='plat': box((.050,.012,.008),dk,H,(0,-.122,.050))
    elif bouche=='parle': hull([(x*.030,y,.062) for x in(-1,1) for y in(-.128,-.10)]+[(x*.016,y,.034) for x in(-1,1) for y in(-.126,-.10)],dk,H); box((.042,.012,.008),mat('#fff8ec'),H,(0,-.124,.059))
    else: hull([(x*.042,y,.068) for x in(-1,1) for y in(-.126,-.10)]+[(x*.020,y,.036) for x in(-1,1) for y in(-.127,-.10)],dk,H); box((.066,.012,.010),mat('#fff8ec'),H,(0,-.1235,.064))
    # les cheveux : une calotte taillée, puis des mèches
    hull([(x*.126,-.060,.215) for x in(-1,1)]+[(x*.124,.045,.135) for x in(-1,1)]+[(x*.075,.140,.085) for x in(-1,1)]+[(x*.085,.150,.25) for x in(-1,1)]+[(x*.10,-.112,.245) for x in(-1,1)]+[(x*.09,-.05,.305) for x in(-1,1)]+[(x*.06,.09,.315) for x in(-1,1)],hr,H)
    for a,y,z,l,dx,dy,w_ in((-.075,-.095,.235,.080,-.030,-.050,.045),(-.015,-.105,.245,.105,.055,-.060,.055),(.055,-.095,.240,.085,.065,-.030,.048),(-.050,-.015,.275,.085,.020,-.030,.060),(.035,.020,.285,.075,.060,.010,.060),(-.040,.085,.270,.065,-.020,.050,.055),(.050,.100,.250,.055,.040,.050,.050)):
        hull([(a+u*w_,y+v*w_*.8,z-.02) for u in(-1,1) for v in(-1,1)]+[(a+dx+u*.012,y+dy,z+l) for u in(-1,1)]+[(a+dx*.5-.02,y+dy*.3,z+l*.85)],hr,H)
    for s,hd,sx in((1,Lh,.205),(-1,Rh,-.205)): # bras : épaule, coude, poignet
        hd=hd or dict(at=(s*.27,-.04,.86),d=(0,-.1,-1),up=(s,0,0)); sh_=T.matrix_basis@Vector((sx,0,.475)); a=w(sh_); c=w(hd['at']); e,c=ik(a,c,.285,.265,B.to_3x3()@Vector(hd.get('pole',(s*.5,.6,-.6)))); limb(a,e,.074,.056,tp,6); limb(e,a+(e-a)*1.0+(c-e)*.90,.058,.044,tp,6)
        hull([a+Vector(v)*.078 for v in((1,0,0),(-1,0,0),(0,1,0),(0,-1,0),(0,0,.95),(.6,.6,.5),(-.6,-.6,.5),(0,0,-1))],tp); limb(e+(c-e)*.86,e+(c-e)*.95,.048,.048,mat('#d9c7a2'),6); limb(e+(c-e)*.93,c,.034,.030,sk,6)
        D=B.to_3x3()@Vector(hd['d']); U=B.to_3x3()@Vector(hd['up']); main_(c,D,U,sk,hd.get('o',0),s)
        if s==1 and montre_:
            f=(c-e).normalized(); n=Vector(wat) if wat else U; n=(n-f*n.dot(f)).normalized(); wr=em(); wr.matrix_world=Matrix((n.cross(f)*-1,f,n)).transposed().to_4x4() if False else Matrix((f.cross(n),f,n)).transposed().to_4x4(); wr.location=c-f*.006; g=mat('#f2b23e',.34,.55)
            cyl(.040,.030,mat('#3a1d10'),wr,(0,0,-.006),(90,0,0),10); cyl(.041,.022,g,wr,(0,0,.040),(0,0,0),12); cyl(.034,.006,mat('#f6ecd6',.5,0,.2),wr,(0,0,.053),(0,0,0),20); [box((.005,L,.003),mat('#17110c'),wr,(L/2*sin(rd(a)),L/2*cos(rd(a)),.058),(0,0,-a)) for a,L in((-56,.019),(58,.026))]
    return root
def area(pos,to,sx,sy,e,col): l=bpy.data.lights.new('a','AREA'); l.shape='RECTANGLE'; l.size=sx; l.size_y=sy; l.energy=e; l.color=col; o=bpy.data.objects.new('a',l); C.objects.link(o); o.location=pos; o.rotation_euler=(Vector(to)-Vector(pos)).to_track_quat('-Z','Y').to_euler(); o.visible_camera=False; return o
def spot(pos,to,e,col,ang=70,bl=.5,r=.05): l=bpy.data.lights.new('s','SPOT'); l.energy=e; l.color=col; l.spot_size=rd(ang); l.spot_blend=bl; l.shadow_soft_size=r; o=bpy.data.objects.new('s',l); C.objects.link(o); o.location=pos; o.rotation_euler=(Vector(to)-Vector(pos)).to_track_quat('-Z','Y').to_euler(); return o
def world(c,e): w=bpy.data.worlds.new('w'); S.world=w; n=w.node_tree.nodes['Background'].inputs; n[0].default_value=(*c,1); n[1].default_value=e
def ville(y=7,z0=-9): # la ville la nuit, derrière la vitre
    sky=[box((60,.1,2.6),mat(c,1,0,1),None,(0,30,-9+i*2.6)) for i,c in enumerate(('#8a3d6e','#7d3a74','#6c3778','#5a327a','#492d78','#3a2872','#2d2269','#231c5e','#1b1752','#151346','#110f3b','#0e0c32'))]
    for L,(yy,c,e) in enumerate(((y,'#2c1f4a',.45),(y+5,'#3a2760',.55),(y+11,'#4a2f72',.65))):
        x=-13
        while x<13:
            w=rnd.uniform(1.2,2.6); h=rnd.uniform(6.5,11.5)+L*1.9; box((w,1.5,h),mat(c,1,0,e),None,(x+w/2,yy,z0+h/2)); nx=int(w/.48)
            for a in range(nx):
                for b in range(int(h/.72)):
                    if rnd.random()<(.30 if L else .42): col=rnd.choice(['#ffb33e','#ffcf70','#ff8a30','#ffe2a0']); box((.20,.03,.34),mat(col,1,0,rnd.choice((1.1,1.9,2.8))),None,(x+.3+a*.48,yy-.77,z0+.5+b*.72))
            x+=w+rnd.uniform(.05,.35)
def atelier():
    world((.09,.07,.30),.42); wd=mat('#c98f52',.75); wd2=mat('#a86f3a',.8); blk=mat('#141116',.6); ville()
    box((8,8,.1),mat('#3a2030',.85),None,(0,0,-.05))
    # mur percé à gauche, grande vitre à droite
    box((2.6,.08,3.4),mat('#dba866',.85),None,(-1.55,1.5,1.7)); dot=mat('#7a4a22',.9); [cyl(.011,.01,dot,None,(-2.75+i*.115,1.457,1.02+j*.115),(90,0,0),6) for i in range(22) for j in range(18)]
    for i in range(6): box((.045,.07,3.4),blk,None,(-.22+i*.62,1.5,1.7))
    for j in(.52,1.10,1.68,2.26,2.84): box((3.4,.06,.04),blk,None,(1.45,1.5,j))
    box((3.6,.10,.5),wd2,None,(1.45,1.5,.25)); box((8,.6,1.6),mat('#6b3f22',.85),None,(0,1.4,3.75)); box((8,4,.1),mat('#2a1a22',.9),None,(0,0,3.6))
    # l'établi
    box((1.75,.72,.07),mat('#e0aa68',.65),None,(-1.20,1.08,.965)); box((1.75,.70,.03),blk,None,(-1.20,1.09,.915))
    box((1.66,.62,.90),wd,None,(-1.20,1.10,.45)); [(box((.50,.02,.235),mat('#d69c5d',.75),None,(-.66-c*.54,.782,.17+r*.27)),box((.20,.03,.022),blk,None,(-.66-c*.54,.765,.235+r*.27))) for c in(0,1,2) for r in(0,1,2)]
    # outils d'horloger au mur, et la lampe
    for x,h in((-1.95,.26),(-1.80,.20),(-1.68,.30)): box((.022,.02,h),mat('#5a3218'),None,(x,1.44,1.72)); box((.03,.03,.10),mat('#c9ccd2',.35,.8),None,(x,1.44,1.72-h/2-.04))
    cyl(.13,.02,blk,None,(-1.05,1.44,1.80),(90,0,0),14); cyl(.115,.022,mat('#f6ecd6',.7),None,(-1.05,1.436,1.80),(90,0,0),14); [box((.012,.01,L),blk,None,(-1.05+L/2*sin(rd(a)),1.42,1.80+L/2*cos(rd(a))),(0,a,0)) for a,L in((-56,.06),(58,.085))]
    b=(-1.72,1.20,1.0); cyl(.075,.025,blk,None,(b[0],b[1],1.012),n=10); j=Vector((-1.84,1.2,1.36)); t=Vector((-1.50,1.08,1.60)); limb((b[0],b[1],1.02),j,.012,.012,blk,6); limb(j,t,.012,.012,blk,6)
    dv=Vector((.45,-.10,-.80)).normalized(); o=cyl(.035,.13,mat('#c8401f',.5),None,n=10,r2=.095); o.matrix_world=Matrix.Translation(t+dv*.05)@dv.to_track_quat('Z','Y').to_matrix().to_4x4()
    spot(t+dv*.10,t+dv,46,(1,.66,.30),130,.8,.05); spot((-1.15,.15,2.75),(-1.02,1.35,1.15),150,(1,.70,.36),58,.95,.10); area((2.2,1.25,2.3),(.3,.5,1.3),1.0,1.6,60,(.42,.34,1)); spot((-1.5,-.9,1.9),(.25,.7,1.38),150,(1,.72,.46),50,.9,.18); area((.2,-2.4,2.2),(0,.8,1.2),1.4,1.4,7,(.8,.55,.75))
cam=bpy.data.objects.new('cam',bpy.data.cameras.new('cam')); C.objects.link(cam); S.camera=cam; cam.data.sensor_fit='HORIZONTAL'; cam.data.sensor_width=24
def shot(pos,to,lens,f=0,foc=None):
    cam.location=pos; cam.rotation_euler=(Vector(to)-Vector(pos)).to_track_quat('-Z','Y').to_euler(); cam.data.lens=lens
    if f: cam.data.dof.use_dof=True; cam.data.dof.aperture_fstop=f; cam.data.dof.focus_distance=(Vector(foc or to)-Vector(pos)).length
atelier(); X=dict(at=(-.16,-.36,1.20),d=(-.9,-.25,.25),up=(-.1,-.5,1),pole=(.6,0,-.9))
if plan=='face': # ils se parlent, l'un en face de l'autre
    montre((-.62,1.0,1.0),38,1.0,1,(1,.6)); homme((.34,.78,0),-72,Rh=dict(at=(-.16,-.33,1.16),d=(0,-1,.18),up=(.25,0,1),o=1,pole=(-.4,.3,-.9)),head=(7,0,0),bouche='parle',look=(0,-.5),brow=1,lean=3); shot((-.05,-1.95,1.42),(-.14,1,1.33),31,5.6,(-.1,.9,1.3))
elif plan=='montre':
    montre((-.95,1.0,1.0),14,1.0,-1,(.6,.5)); shot((-.62,-.02,1.30),(-.94,1.05,1.285),29,4.0,(-.95,.9,1.25))
else: # il la montre, fier
    montre((-.66,.98,1.0),30,1.0,2,(.9,.9),.05); homme((.20,.62,0),-14,Lh=dict(at=(.07,-.33,1.30),d=(-.95,-.05,.42),up=(.05,-1,.1),pole=(.7,0,-1)),head=(3,0,-4),bouche='rire',look=(0,0),brow=1,wat=(0,-1,.15)); shot((-.20,-1.35,1.45),(-.07,.7,1.40),33,5.6,(.1,.35,1.4))
r=S.render; r.engine='CYCLES'; c=S.cycles; c.device='CPU'; c.samples=spp; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.use_adaptive_sampling=True; c.adaptive_threshold=.06; c.max_bounces=4; c.diffuse_bounces=3; c.caustics_reflective=c.caustics_refractive=False; c.sample_clamp_indirect=3
r.resolution_x=W; r.resolution_y=W*16//9; r.image_settings.file_format='JPEG'; r.image_settings.quality=95; r.filepath=os.path.abspath(out); S.view_settings.view_transform='Standard'; S.view_settings.look='Medium High Contrast' if False else 'None'; r.threads_mode='FIXED'; r.threads=int(os.environ.get('TH','4'))
import time; a=time.time(); bpy.ops.render.render(write_still=True); print('IMG',plan,round(time.time()-a,1))
