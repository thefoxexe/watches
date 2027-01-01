"""Le petit bonhomme 10-10 : python toon.py <sortie> <largeur> <spp> <scène> <all|images> <reste/modulo>
12 poses par seconde, comme une figurine animée image par image. Décors et personnages faits ici."""
import bpy,sys,os,math,random,time
from math import sin,cos,pi,radians as rd
from mathutils import Vector,Euler
H=os.path.dirname(os.path.abspath(__file__)); out,W,spp,scene,sel,part=sys.argv[1:7]; W,spp=int(W),int(spp); k,mod=map(int,part.split('/')); os.makedirs(out,exist_ok=True)
FPS=12; cl=lambda x,a=0,b=1:max(a,min(b,x)); io=lambda x:(lambda y:y*y*(3-2*y))(cl(x)); eo=lambda x:1-(1-cl(x))**3; mix=lambda a,b,u:a+(b-a)*u
def back(x): x=cl(x); return 1+2.7*(x-1)**3+1.7*(x-1)**2 # dépasse un peu, puis se pose
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; C=bpy.context.collection
M={}
def mat(c,rough=.5,metal=0,emit=0,coat=0):
    key=(c,rough,metal,emit,coat)
    if key in M: return M[key]
    m=bpy.data.materials.new('m'); b=m.node_tree.nodes['Principled BSDF'].inputs; rgb=tuple(((int(c[i:i+2],16)/255+.055)/1.055)**2.4 if int(c[i:i+2],16)>10 else int(c[i:i+2],16)/255/12.92 for i in(1,3,5))+(1,)
    b['Base Color'].default_value=rgb; b['Roughness'].default_value=rough; b['Metallic'].default_value=metal; b['Coat Weight'].default_value=coat
    if emit: b['Emission Color'].default_value=rgb; b['Emission Strength'].default_value=emit
    M[key]=m; return m
def em(p=None,loc=(0,0,0)): e=bpy.data.objects.new('e',None); C.objects.link(e); e.parent=p; e.location=loc; return e
MESH={}
def box(sz,m,p=None,loc=(0,0,0),r=.06,rot=(0,0,0),seg=4):
    key=(sz,r,seg,m)
    if key not in MESH:
        import bmesh; b=bmesh.new(); bmesh.ops.create_cube(b,size=1); [setattr(v,'co',Vector((v.co.x*sz[0],v.co.y*sz[1],v.co.z*sz[2]))) for v in b.verts]
        q=min(r,min(sz)*.49)
        if q>0: bmesh.ops.bevel(b,geom=b.edges[:],offset=q,segments=seg,profile=.5,affect='EDGES')
        d=bpy.data.meshes.new('b'); b.to_mesh(d); b.free(); d.materials.append(m); d.polygons.foreach_set('use_smooth',[True]*len(d.polygons)); d.set_sharp_from_angle(angle=rd(38)); MESH[key]=d
    o=bpy.data.objects.new('b',MESH[key]); C.objects.link(o); o.parent=p; o.location=loc; o.rotation_euler=rot; return o
def cyl(r,h,m,p=None,loc=(0,0,0),rot=(0,0,0),n=48,bev=.012):
    import bmesh; b=bmesh.new(); bmesh.ops.create_cone(b,cap_ends=True,segments=n,radius1=r,radius2=r,depth=h)
    if bev: bmesh.ops.bevel(b,geom=[e for e in b.edges if len(e.link_faces)==2 and any(len(f.verts)>4 for f in e.link_faces)],offset=bev,segments=3,profile=.5,affect='EDGES')
    d=bpy.data.meshes.new('c'); b.to_mesh(d); b.free(); d.materials.append(m); d.polygons.foreach_set('use_smooth',[True]*len(d.polygons)); d.set_sharp_from_angle(angle=rd(40)); o=bpy.data.objects.new('c',d); C.objects.link(o); o.parent=p; o.location=loc; o.rotation_euler=rot; return o
def ball(sc,m,p,loc):
    if 'ball' not in MESH: bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=16,radius=1); o=bpy.context.object; MESH['ball']=o.data; o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons)); bpy.data.objects.remove(o)
    o=bpy.data.objects.new('s',MESH['ball'].copy()); o.data.materials.clear(); o.data.materials.append(m); C.objects.link(o); o.parent=p; o.location=loc; o.scale=sc; return o
def arc(r,a0,a1,th,m,p,loc,rot=(0,0,0)):
    cu=bpy.data.curves.new('a','CURVE'); cu.dimensions='3D'; s=cu.splines.new('POLY'); n=20; s.points.add(n-1)
    for i,q in enumerate(s.points): a=mix(a0,a1,i/(n-1)); q.co=(r*cos(a),0,r*sin(a),1)
    cu.bevel_depth=th; cu.use_fill_caps=True; cu.materials.append(m); o=bpy.data.objects.new('a',cu); C.objects.link(o); o.parent=p; o.location=loc; o.rotation_euler=rot; return o
def demi(w,h,m,p,loc): # une bouche qui rit : un demi-disque aux coins ronds
    cu=bpy.data.curves.new('d','CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'; q=cu.splines.new('POLY'); P=[(w*cos(a),h*sin(a)*1.0) for a in [pi+pi*i/24 for i in range(25)]]; q.points.add(len(P)-1); q.use_cyclic_u=True
    for a,b in zip(q.points,P): a.co=(*b,0,1)
    cu.extrude=.008; cu.bevel_depth=.008; cu.materials.append(m); o=bpy.data.objects.new('d',cu); C.objects.link(o); o.parent=p; o.location=loc; o.rotation_euler=(pi/2,0,0) if p is not None and p.type=='EMPTY' else (0,0,0)
    return o
GOLD=lambda:mat('#e2a94e',.16,1); STEEL=lambda:mat('#d9dce0',.18,1)
def watch(p,loc,rot,dial='#f5f1e6',case=None,strap='#1a1513',s=1): # une vraie petite montre, à 10 h 10
    w=em(p,loc); w.rotation_euler=rot; w.scale=(s,)*3; case=case or GOLD(); cyl(.15,.07,case,w,(0,0,.03),bev=.018); cyl(.126,.012,mat(dial,.25,0,0,1),w,(0,0,.068),bev=0); g=case
    for i in range(12): a=i*pi/6; L=.030 if i%3 else .042; box((.010,L,.006),g,w,(.101*sin(a),.101*cos(a),.077),0,(0,0,-a),1)
    for a,L,t in((-54,.058,.014),(60,.088,.010)): box((t,L,.006),g,w,(L/2*sin(rd(a)),L/2*cos(rd(a)),.082),0,(0,0,-rd(a)),1)
    cyl(.010,.02,g,w,(0,0,.082),bev=0); cyl(.018,.04,case,w,(.165,0,.03),(0,pi/2,0),bev=.004); return w
HAIR={'court':[((.66,.60,.16),(0,.02,.62)),((.66,.16,.34),(0,.27,.40))],'meche':[((.67,.62,.15),(0,.01,.63)),((.67,.16,.40),(0,.27,.38)),((.50,.10,.14),(-.08,-.30,.60))],'long':[((.68,.60,.16),(0,.02,.62)),((.70,.17,.78),(0,.28,.24)),((.09,.40,.56),(.34,.08,.30)),((.09,.40,.56),(-.34,.08,.30))],'chignon':[((.67,.62,.15),(0,.01,.63)),((.67,.16,.40),(0,.27,.38)),((.26,.24,.24),(0,.20,.80))],'bonnet':[((.68,.64,.24),(0,0,.60)),((.71,.67,.12),(0,0,.49))],'casquette':[((.67,.63,.20),(0,0,.62)),((.52,.30,.05),(0,-.42,.55))],'chauve':[]}
class Toon:
    def __init__(s,skin='#f0b78d',hair='meche',hc='#3a2417',top='#1f3a5f',under=None,leg='#2a2c33',shoe='#f4f1ea',wat=True,dial='#f5f1e6',case=None,strap='#1a1513',big=1,beard=None,glasses=False):
        sk=mat(skin,.45); tp=mat(top,.75); lg=mat(leg,.8); s.root=em(); s.hip=em(s.root,(0,0,.62)); s.tor=em(s.hip)
        box((.58,.34,.60),tp,s.tor,(0,0,.34),.10); box((.52,.32,.16),lg,s.hip,(0,0,.02),.06)
        if under: box((.16,.05,.44),mat(under,.7),s.tor,(0,-.155,.40),.02); [box((.07,.05,.40),tp,s.tor,(x*.11,-.170,.42),.02,(0,rd(x*9),0)) for x in(-1,1)]
        s.head=em(s.tor,(0,0,.66)); box((.64,.58,.60),sk,s.head,(0,0,.33),.17,seg=8); hm=mat(hc,.55)
        for z,l in HAIR[hair]: box(z,hm,s.head,l,.07)
        box((.07,.06,.07),mat(skin,.5),s.head,(0,-.30,.27),.03)
        [box((.06,.14,.15),sk,s.head,(x*.33,.02,.30),.03) for x in(-1,1)]
        if beard: box((.60,.20,.20),mat(beard,.6),s.head,(0,-.21,.12),.07)
        if glasses: [arc(.105,0,2*pi,.012,mat('#111111',.3),s.head,(x*.15,-.318,.36)) for x in(-1,1)]
        s.eye=[]; s.pup=[]; s.brow=[]
        for x in(-1,1):
            e=ball((.078,.030,.098),mat('#ffffff',.2,0,.10,1),s.head,(x*.15,-.282,.36)); s.eye.append(e); q=em(s.head,(x*.15,-.306,.36)); ball((.044,.014,.056),mat('#120d0a',.12,0,0,1),q,(0,0,0)); ball((.014,.006,.016),mat('#ffffff',.2,0,1.5),q,(-.014,-.013,.020)); s.pup.append(q)
            s.brow.append(box((.15,.04,.036),hm if hair not in('bonnet','casquette') else mat('#2a1b12',.6),s.head,(x*.15,-.300,.505),.016))
        d=mat('#3a1512',.4); s.mouth={'rire':arc(.095,pi*1.12,pi*1.88,.018,d,s.head,(0,-.295,.235)),'plat':box((.12,.03,.026),d,s.head,(0,-.295,.145),.012),'triste':arc(.085,pi*.16,pi*.84,.017,d,s.head,(0,-.295,.085)),'oh':ball((.050,.020,.066),d,s.head,(0,-.288,.140)),'joie':demi(.115,.100,d,s.head,(0,-.291,.205))}; lg_=demi(.070,.040,mat('#d8675f',.5),s.mouth['joie'],(0,-.056,.010)); de=box((.150,.026,.010),mat('#ffffff',.2),s.mouth['joie'],(0,-.016,.016),.004); s.sub=[lg_,de]
        s.arm=[];s.elb=[];s.leg=[];s.kne=[]
        for x in(1,-1): # 0 : bras gauche du personnage, celui de la montre
            a=em(s.tor,(x*.36,0,.55)); box((.18,.20,.38),tp,a,(0,0,-.14),.075); e=em(a,(0,0,-.32)); box((.165,.185,.20),tp,e,(0,0,-.06),.06); box((.135,.15,.22),sk,e,(0,0,-.20),.05); box((.155,.17,.17),sk,e,(0,0,-.37),.065); box((.06,.07,.10),sk,e,(-x*.02,-.10,-.35),.028)
            if x==1 and wat: box((.155,.172,.085),mat(strap,.5) if strap else STEEL(),e,(0,0,-.245),.03); s.w=watch(e,(x*.075,0,-.245),(0,pi/2,0),dial,case,strap,big); s.w.rotation_euler=Euler((0,pi/2,0)); s.w.rotation_euler.rotate_axis('Z',pi)
            s.arm.append(a); s.elb.append(e); l=em(s.hip,(x*.145,0,-.02)); box((.22,.24,.34),lg,l,(0,0,-.14),.06); n=em(l,(0,0,-.29)); box((.21,.23,.28),lg,n,(0,0,-.10),.06); box((.23,.36,.14),mat(shoe,.5),n,(0,-.05,-.24),.055); s.leg.append(l); s.kne.append(n)
        s.face('rire'); s.rest()
    def rest(s): [setattr(o,'rotation_euler',Euler((0,0,0))) for o in s.arm+s.elb+s.leg+s.kne+[s.hip,s.tor,s.head]]; s.hip.location.z=.62
    def face(s,m,look=(0,0),brow=0,tilt=0,blink=0,big=1):
        for n,o in s.mouth.items(): o.hide_render=n!=m
        for o in s.sub: o.hide_render=m!='joie'
        for i,x in enumerate((-1,1)):
            s.eye[i].scale=(.078*big,.030,.098*big*(1-.94*blink)); s.pup[i].scale=(1,1,max(.05,1-blink)); s.pup[i].location=(x*.15+look[0]*.032,-.306,.36+look[1]*.038); s.brow[i].location.z=.505+brow*.05; s.brow[i].rotation_euler=(0,rd(x*tilt),0)
    def r(s,o,x=0,y=0,z=0): o.rotation_euler=(rd(x),rd(y),rd(z))
    def walk(s,t,f=1.9,amp=32,arms=True): # un pas toutes les demi-secondes
        a=sin(t*f*2*pi/2); b=cos(t*f*2*pi/2)
        for i,g in enumerate((1,-1)): s.r(s.leg[i],g*a*amp); s.r(s.kne[i],max(0,-g*b)*48)
        s.hip.location.z=.62+.045*abs(b)-.02; s.r(s.tor,-4,0,a*5); s.r(s.head,2,0,-a*4)
        if arms: [ (s.r(s.arm[i],-g*a*34,-g*4),s.r(s.elb[i],-22)) for i,g in enumerate((1,-1))]
    def sit(s): [ (s.r(l,-88),s.r(n,88)) for l,n in zip(s.leg,s.kne)]; s.hip.location.z=.66
    def show(s,u,hi=0): s.r(s.arm[0],mix(0,-72-hi,u),0,mix(0,10,u)); s.r(s.elb[0],0,mix(0,86,u),0) # montre au poignet, cadran vers nous
    def phone(s,u=1,i=1): g=1 if i==0 else -1; s.r(s.arm[i],-34*u,0,g*-4); s.r(s.elb[i],-72*u,g*16*u)
def phone(t,i=1,glow=1.5): p=box((.17,.020,.30),mat('#0c0c0e',.2,0,0,1),t.elb[i],(0,-.11,-.43),.02); box((.15,.004,.27),mat('#bcd3ff',.3,0,glow),p,(0,.011,0),0); p.rotation_euler=(rd(62),0,0); return p
def sun(rot,e,col=(1,.93,.82),ang=3): l=bpy.data.lights.new('s','SUN'); l.energy=e; l.color=col; l.angle=rd(ang); o=bpy.data.objects.new('s',l); C.objects.link(o); o.rotation_euler=tuple(map(rd,rot)); return o
def area(pos,to,sx,sy,e,col=(1,1,1)): l=bpy.data.lights.new('a','AREA'); l.shape='RECTANGLE'; l.size=sx; l.size_y=sy; l.energy=e; l.color=col; o=bpy.data.objects.new('a',l); C.objects.link(o); o.location=pos; o.rotation_euler=(Vector(to)-Vector(pos)).to_track_quat('-Z','Y').to_euler(); return o
def world(top,bot,e): w=bpy.data.worlds.new('w'); S.world=w; n=w.node_tree.nodes['Background'].inputs; n[0].default_value=(*top,1); n[1].default_value=e
def img(path,w,h,p,loc,rot,emit=1): # une image posée dans le décor
    bpy.ops.mesh.primitive_plane_add(size=1); o=bpy.context.object; o.scale=(w,h,1); o.location=loc; o.rotation_euler=rot; o.parent=p; m=bpy.data.materials.new('i'); n=m.node_tree; t=n.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(path); b=n.nodes['Principled BSDF']; n.links.new(t.outputs['Alpha'],b.inputs['Alpha']); n.links.new(t.outputs['Color'],b.inputs['Base Color']); n.links.new(t.outputs['Color'],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=emit; o.data.materials.append(m); return o
cam=bpy.data.objects.new('cam',bpy.data.cameras.new('cam')); C.objects.link(cam); S.camera=cam; cam.data.sensor_fit='HORIZONTAL'; cam.data.sensor_width=24
def shot(pos,to,lens=32,roll=0,f=0,foc=None): cam.location=pos; cam.rotation_euler=((Vector(to)-Vector(pos)).to_track_quat('-Z','Y')@Euler((0,0,rd(roll))).to_quaternion()).to_euler(); cam.data.lens=lens; cam.data.dof.use_dof=f>0; cam.data.dof.aperture_fstop=f or 8; cam.data.dof.focus_distance=(Vector(foc or to)-Vector(pos)).length
HERO=dict(hair='meche',hc='#4a2c1a',top='#14181f',under='#f2eee5',leg='#3a4250',shoe='#f4f1ea',big=1.2)
CROWD=[dict(skin='#8d5a3b',hair='court',hc='#17100c',top='#b5462f',dial='#123a7a',case='S',strap=None),dict(skin='#f3c6a5',hair='long',hc='#c98a3d',top='#e9dcc3',leg='#5a4636',dial='#0f5a3c',case='S',strap=None),dict(skin='#e0a277',hair='bonnet',hc='#d8a33c',top='#2f4a3a',beard='#5a3a22',dial='#111111',case='S',strap='#5a3a22'),dict(skin='#5e3a26',hair='chignon',hc='#100b09',top='#d9a441',dial='#f5f1e6',case='G',strap='#7a2a22'),dict(skin='#f0b78d',hair='chauve',hc='#8d8d8d',top='#40506b',beard='#b9b4ab',glasses=True,dial='#f5f1e6',case='G',strap='#2a1a12'),dict(skin='#d79a6c',hair='casquette',hc='#b5372f',top='#e8e6e1',leg='#23324a',dial='#b5462f',case='S',strap='#1a1513'),dict(skin='#f6d0b3',hair='long',hc='#5b2b1c',top='#7c3b56',glasses=True,dial='#f5f1e6',case='G',strap=None),dict(skin='#a86f49',hair='meche',hc='#1a120d',top='#2b6a72',dial='#123a7a',case='G',strap='#1b2a4a')]
def folk(i,**o): d=dict(CROWD[i%len(CROWD)]); d['case']=STEEL() if d['case']=='S' else GOLD(); d.update(o); return Toon(**d)
def place(t,x,y,a=0,z=0): t.root.location=(x,y,z); t.root.rotation_euler=(0,0,rd(a))
def blink(t,p=2.3,o=0): return 1 if ((t+o)%p)<.09 else 0
exec(open(H+'/scenes.py',encoding='utf8').read())
pose,DUR=SC[scene]()
r=S.render; r.engine='CYCLES'; S.cycles.device='CPU'; S.cycles.samples=spp; S.cycles.use_denoising=True; S.cycles.denoiser='OPENIMAGEDENOISE'; S.cycles.use_adaptive_sampling=True; S.cycles.adaptive_threshold=.05; S.cycles.max_bounces=5; S.cycles.caustics_reflective=S.cycles.caustics_refractive=False; r.use_persistent_data=True; r.threads_mode='FIXED'; r.threads=int(os.environ.get('TH','4')); S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Medium High Contrast'; S.view_settings.exposure=EXPO.get(scene,0); r.resolution_x=W; r.resolution_y=round(W*16/9); r.resolution_percentage=100; r.image_settings.file_format='JPEG'; r.image_settings.quality=95
L=range(round(DUR*FPS)) if sel=='all' else list(map(int,sel.split(',')))
for i in L:
    p=f'{out}/{i:04d}.jpg'
    if sel=='all' and (i%mod!=k or os.path.exists(p)): continue
    a=time.time(); pose(i/FPS); bpy.context.view_layer.update(); r.filepath=p; bpy.ops.render.render(write_still=True); print('IMG',i,round(time.time()-a,1),flush=True)
