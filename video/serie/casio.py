"""La Casio MTP-1302PD-3A, modelée d'après la photo du fabricant (38,5 mm, 1 unité = 10 mm).
python casio.py <sortie> <largeur> <spp> <plan: monte|tour|fin> <all|a-b|images> <reste/modulo>"""
import os,sys,math,time; H=os.path.dirname(os.path.abspath(__file__)); out,W,spp,plan,sel,part=sys.argv[1:7]; W,spp=int(W),int(spp); kk,mod=map(int,part.split('/')); os.makedirs(out,exist_ok=True)
sys.path.insert(0,H+'/../studio'); from watch import *
FPS=24; DUR={'monte':3.6,'tour':3.2,'fin':3.8}[plan]; s=reset(); s.cycles.max_bounces=6; s.render.threads_mode='FIXED'; s.render.threads=int(os.environ.get('TH','4')); s.render.use_persistent_data=True; s.render.use_motion_blur=True; s.render.motion_blur_shutter=.45; s.render.fps=FPS
cl=lambda x:max(0,min(1,x)); io=lambda x:(lambda y:y*y*(3-2*y))(cl(x)); eo=lambda x:1-(1-cl(x))**4; mixv=lambda a,b,x:tuple(p+(q-p)*x for p,q in zip(a,b))
new=lambda n,p=None:(lambda e:(bpy.context.collection.objects.link(e),setattr(e,'parent',p),e)[2])(bpy.data.objects.new(n,None))
A=METAL['acier']; pol=mat('poli',A,rough=.07); bru=mat('brosse',(.60,.61,.63),rough=.30,aniso=.6); sat=mat('satine',(.62,.63,.65),rough=.26,bump=('brush',(6,260,260),.10)); link_s=mat('maillon',(.60,.61,.63),rough=.28,bump=('brush',(260,6,260),.10)); gris=mat('aiguille',(.50,.51,.52),rough=.24); lum=mat('lume',(.86,.90,.84),0,.5,emit=.10); noir=mat('noir',(.01,.01,.01),0,.5)
root=new('montre'); G={n:new(n,root) for n in('verre','lunette','seconde','minute','heure','index','cadran','module','boite','fond')}
# --- cadran vert soleil, avec son impression
def dial_mat():
    m=mat('vert',(.003,.085,.024),.90,.27,.80); n,l=m.node_tree.nodes,m.node_tree.links; p=next(x for x in n if x.type=='BSDF_PRINCIPLED'); out_=next(x for x in n if x.type=='OUTPUT_MATERIAL')
    p.inputs['Coat Weight'].default_value=.12; tc=n.new('ShaderNodeTexCoord'); mp=n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1/3.2,1/3.2,1); mp.inputs['Location'].default_value=(.5,.5,0); im=n.new('ShaderNodeTexImage'); im.image=bpy.data.images.load(os.path.abspath(os.environ.get('IMP','c/impression.png'))); im.image.colorspace_settings.name='Non-Color'; im.extension='CLIP'
    l.new(tc.outputs['Object'],mp.inputs[0]); l.new(mp.outputs[0],im.inputs[0]); w=n.new('ShaderNodeBsdfDiffuse'); w.inputs[0].default_value=(.86,.87,.84,1); x=n.new('ShaderNodeMixShader'); l.new(im.outputs[0],x.inputs[0]); l.new(p.outputs[0],x.inputs[1]); l.new(w.outputs[0],x.inputs[2]); l.new(x.outputs[0],out_.inputs[0]); return m
D=.16; o=disc('plat',1.60,0,dial_mat(),256,G['cadran']); o.location=(0,0,D); disc('dos',1.60,D-.04,bru,128,G['cadran']); lathe('tranche',[(1.60,D),(1.60,D-.04)],bru,128,G['cadran'])
lathe('rehaut',[(1.66,.36),(1.60,.30),(1.575,.165)],mat('rehaut',(.003,.055,.016),.4,.25),256,G['cadran'])
def pill(w,L,m=10): # bâton aux bouts arrondis
    r=min(w,.032); P=[]
    for cx,cy,a0 in((w-r,L-r,0),(-w+r,L-r,90),(-w+r,-L+r,180),(w-r,-L+r,270)): P+=[(cx+r*cos(radians(a0+90*i/m)),cy+r*sin(radians(a0+90*i/m))) for i in range(m+1)]
    return P
for h in range(12):
    a=h*30; L,r=(.108,1.268) if h==3 else (.200,1.165)
    for dx in((-.068,.068) if h%3==0 else (0,)):
        w=.034 if h==3 else .041; x,y=r*sin(radians(a))+dx*cos(radians(a)),r*cos(radians(a))-dx*sin(radians(a)); prism('i',pill(w+.007,L+.007),D+.001,D+.022,pol,.006,G['index'],rot=a,loc=(x,y)); prism('il',pill(w-.006,L-.006),D+.022,D+.030,gris,.003,G['index'],rot=a,loc=(x,y))
# date : un cadre, un creux, un chiffre
def frame(x0,y0,x1,y1,t,z0,z1,m,p):
    for a,b,c,d in((x0,y0,x1,y0+t),(x0,y1-t,x1,y1),(x0,y0+t,x0+t,y1-t),(x1-t,y0+t,x1,y1-t)): prism('d',[(a,b),(c,b),(c,d),(a,d)],z0,z1,m,0,p)
blanc=mat('blanc',(.88,.88,.86),0,.5); frame(.775,-.145,1.115,.145,.016,D+.001,D+.006,blanc,G['cadran']); prism('fen',[(.845,-.078),(1.045,-.078),(1.045,.078),(.845,.078)],D+.001,D+.004,blanc,0,G['cadran']); text('5',.17,.945,0,D+.005,noir,G['cadran'],ext=.001)
# aiguilles
def aig(P,g,z,w,L,tail,l0):
    prism('h',[(-w*.8,-tail),(w*.8,-tail),(w,0),(w,L-.11),(0,L),(-w,L-.11),(-w,0)],z,z+.018,gris,.006,g); prism('hl',[(-w*.62,l0),(w*.62,l0),(w*.62,L-.13),(-w*.62,L-.13)],z+.018,z+.024,lum,.003,g); lathe('moyeu',[(.085,z),(.085,z+.018),(.0001,z+.020)],gris,48,g)
aig(0,G['heure'],D+.045,.066,.90,.33,.27); aig(0,G['minute'],D+.085,.052,1.30,.33,.27)
prism('s',[(-.012,-.12),(.012,-.12),(.005,1.32),(-.005,1.32)],D+.125,D+.135,gris,.002,G['seconde']); lathe('axe',[(.055,D+.12),(.055,D+.142),(.0001,D+.150)],pol,48,G['seconde'])
# --- lunette : un filet poli, puis cent vingt cannelures
def fluted(): # facettes franches : une arête, un creux
    n=240; pr=[(1.845,.272),(1.700,.402)]; v=[]
    for i in range(n):
        a=2*pi*i/n; k=.034*(i%2)
        for r,z in pr: v.append((r*sin(a),r*cos(a),z-k))
    obj('cannelee',v,[(i*2,((i+1)%n)*2,((i+1)%n)*2+1,i*2+1) for i in range(n)],pol,smooth=False,parent=G['lunette'])
    lathe('filet',[(1.935,.17),(1.935,.235),(1.915,.252),(1.868,.258),(1.850,.262),(1.842,.20)],pol,256,G['lunette']); lathe('gorge',[(1.703,.33),(1.698,.404),(1.688,.412),(1.672,.415),(1.655,.405),(1.650,.33)],pol,256,G['lunette'])
fluted()
# --- verre minéral
def glass():
    m=bpy.data.materials.new('verre'); m.use_nodes=True; n,l=m.node_tree.nodes,m.node_tree.links; o_=next(x for x in n if x.type=='OUTPUT_MATERIAL'); t=n.new('ShaderNodeBsdfTransparent'); g=n.new('ShaderNodeBsdfGlossy'); g.inputs['Roughness'].default_value=.02; f=n.new('ShaderNodeFresnel'); f.inputs[0].default_value=1.12; x=n.new('ShaderNodeMixShader'); l.new(f.outputs[0],x.inputs[0]); l.new(t.outputs[0],x.inputs[1]); l.new(g.outputs[0],x.inputs[2]); l.new(x.outputs[0],o_.inputs[0]); return m
lathe('glace',[(1.648,.34),(1.648,.415),(1.62,.428),(1.2,.436),(.0001,.440)],glass(),256,G['verre'])
# --- boîte : la carrure s'effile jusqu'aux cornes
def outer(y): return math.sqrt(1.915**2-y*y) if y<.80 else 1.740+(1.165-1.740)*((y-.80)/1.42)**1.06
B=G['boite']; lathe('carrure',[(1.60,-.42),(1.80,-.41),(1.90,-.30),(1.915,-.16),(1.915,.13),(1.90,.17),(1.62,.17)],sat,256,B)
for sx in(-1,1):
    for sy in(-1,1):
        Y=[.02+2.20*i/40 for i in range(41)]; v=[];f=[]
        for y in Y:
            dz=.30*max(0,(y-.9)/1.3)**2; zt,zb=.175-dz,-.36-dz*.75; xo=outer(y); xi=max(.975,math.sqrt(max(0,1.72**2-y*y))); e=.05; end=max(0,(y-2.12)/.10); zt-=.05*end*end
            v+=[(sx*xi,sy*y,zb),(sx*xi,sy*y,zt),(sx*(xo-e),sy*y,zt),(sx*(xo-e*.25),sy*y,zt-.018),(sx*xo,sy*y,zt-.06),(sx*xo,sy*y,zb+.05),(sx*(xo-.05),sy*y,zb)]
        c=7
        for i in range(40): f+=[(i*c+j,(i+1)*c+j,(i+1)*c+(j+1)%c,i*c+(j+1)%c) for j in range(c)]
        f+=[tuple(range(c)),tuple(range(40*c,41*c))]; o=obj('corne',v,f,sat,parent=B); o.data.materials.append(pol)
        for p_ in o.data.polygons:
            if abs(p_.normal.x)>.8 and abs(p_.center.x)>1.0: p_.material_index=1
def crown():
    o=lathe('couronne',[(.12,0),(.12,.05),(.235,.055),(.262,.085),(.262,.255),(.240,.285),(.0001,.300)],pol,480,B,knurl=26,depth=.035,kr=.24); o.matrix_local=Matrix.Rotation(-pi/2,4,'Z')@Matrix.Translation((0,1.90,-.06))@Matrix.Rotation(-pi/2,4,'X')
crown(); lathe('dessous',[(1.70,-.42),(1.66,-.47),(1.45,-.50),(.0001,-.49)],bru,256,G['fond'])
# --- mouvement à quartz, simplifié : platine, pile, bobine, circuit
MO=G['module']; plat=mat('platine',(.55,.56,.58),1,.32); lathe('platine',[(1.42,-.30),(1.42,.06),(1.38,.09),(.0001,.09)],plat,160,MO); lathe('pile',[(.50,-.36),(.50,-.31),(.48,-.29),(.0001,-.29)],pol,96,MO); bpy.data.objects['pile'].location=(.62,-.45,-.05)
cu=mat('cuivre',(.80,.34,.14),1,.25); pcb=mat('circuit',(.02,.16,.07),0,.35)
prism('circuit',[(-1.1,-.75),(-.05,-1.15),(.0,-.2),(-.35,.35),(-1.15,.30)],-.33,-.30,pcb,.01,MO)
for i in range(26): lathe('sp',[(.105,0),(.125,.012),(.105,.024)],cu,24,MO).matrix_local=Matrix.Translation((-.35+i*.030,.72,-.38))@Matrix.Rotation(pi/2,4,'Y')
# --- bracelet à trois rangs, rang central poli
LK=[]
def bracelet3(sign):
    step=.485
    for x0,x1,y0,y1,m in((-.965,-.515,1.50,2.215,link_s),(.515,.965,1.50,2.215,link_s),(-.505,.505,1.50,2.09,pol)):
        o=prism('bout',[(x0,sign*y0),(x1,sign*y0),(x1,sign*y1),(x0,sign*y1)],-.34,.085 if m is link_s else .10,m,.02,G['boite'])
    for k in range(9):
        for cx,cw,off,m in((-.740,.225,.38,link_s),(0,.505,.13,pol),(.740,.225,.38,link_s)):
            t=(k+.5)*step+off-.02; y,z,a=path(t,start=2.0,drop=.92); w=1-.02*min(1,t/3); hw,hl,hh=cw*w,step*.486,.125; pr=[]
            for i in range(11): q=-1+i/5; pr.append((q*hl,hh*(1-.30*abs(q)**5)))
            pr+=[(hl,-hh),(-hl,-hh)]; n=len(pr); v=[(x,yy,zz) for x in(-hw,hw) for yy,zz in pr]; f=[tuple(range(n)),tuple(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]
            o=obj('link',v,f,m,bevel=.016,seg=2,parent=root); o.location=(cx*w,sign*y,z); o.rotation_euler=(-sign*a,0,0); LK.append((o,o.location.copy(),k,sign))
bracelet3(1); bracelet3(-1)
hm=(10,9); G['heure'].rotation_euler=(0,0,-radians(hm[0]*30+hm[1]*.5)); G['minute'].rotation_euler=(0,0,-radians(hm[1]*6)); sec=lambda t:-radians((36+math.floor(t*1+.001))*6)
# --- plans
key=lambda o,p,f:o.keyframe_insert(p,frame=f)
def orb(to,az,el,d): a,e=radians(az),radians(el); return (to[0]+d*cos(e)*sin(a),to[1]-d*cos(e)*cos(a),to[2]+d*sin(e))
def aim(o,pos,to,f,foc=None): o.location=pos; o.rotation_euler=(Vector(to)-Vector(pos)).to_track_quat('-Z','Y').to_euler(); key(o,'location',f); key(o,'rotation_euler',f); o.data.dof.focus_distance=(Vector(foc or to)-Vector(pos)).length; o.data.dof.keyframe_insert('focus_distance',frame=f)
def look(o,f): o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler(); key(o,'location',f); key(o,'rotation_euler',f)
studio((.005,.012,.008),floor=None,rough=.42,key=.85,world=.008); strip=area((0,2.5,7),(0,0,0),.9,9,850); area((6,-7,2),(0,0,0),2,5,260,(1,.80,.55)); area((-2,4,14),(0,0,0),12,7,900); area((9,3,5),(0,0,0),3,9,520); area((-9,0,4),(0,0,0),3,9,420)
bpy.context.scene.world.cycles_visibility.camera=False
o=camera((0,-9,19),(0,0,0),58,f=11); o.data.sensor_fit='HORIZONTAL'; o.data.sensor_width=28.8; F=range(-1,int(DUR*FPS)+3)
OFF={'verre':5.2,'lunette':4.1,'seconde':3.2,'minute':2.65,'heure':2.1,'index':1.45,'cadran':.8,'module':-.9,'boite':-2.2,'fond':-3.5}; LAND={'boite':.75,'fond':.85,'module':1.0,'cadran':1.25,'index':1.4,'heure':1.6,'minute':1.72,'seconde':1.84,'lunette':2.05,'verre':2.2}
for f in F:
    t=f/FPS; g=G['seconde']; g.rotation_euler=(0,0,sec(t)); key(g,'rotation_euler',f)
    if plan=='monte': # tout vole, puis se pose, pièce après pièce
        for n,g in G.items():
            u=1-io((t-(LAND[n]-.42))/.42)**1.6; h=OFF[n]*u; g.location=(0,0,h+(.04*sin(t*3+OFF[n])*u)); key(g,'location',f)
            if n in('lunette','verre','index'): g.rotation_euler=(0,0,radians(70*u*(1 if n=='lunette' else -.6))); key(g,'rotation_euler',f)
        for l,h,k,sg in LK:
            u=1-eo((t-1.0-.07*k)/.55); l.location=(h.x*(1+1.6*u),h.y+sg*(5+k*.6)*u,h.z+1.6*u*(1 if k%2 else -1)); key(l,'location',f); l.scale=(0,0,0) if u>.995 else (1,1,1); key(l,'scale',f)
        e=io(t/2.35); to=mixv((0,.0,.7),(0,-.10,0),io((t-1.0)/1.4)); aim(o,orb(to,-46+44*e+3*t,20+42*e,11.2+1.6*io((t-1.5)/1.0)+.12*t),to,f,(0,0,.2)); strip.location=(-8+16*cl((t-1.9)/1.2),2.5,7); look(strip,f)
    elif plan=='tour': # au plus près du cadran, la lumière tourne
        e=t/DUR; to=(mix_:=(-.35+.7*e),.12-.25*e,.15); aim(o,orb(to,-38+76*e,34+16*sin(pi*e),5.0+.5*e),to,f,(to[0],to[1],.2)); o.data.dof.aperture_fstop=7; strip.location=(-8+16*cl((t%2.75)/2.75),2.5,7); look(strip,f)
    else:
        e=eo(t/1.1); to=(0,.62,0); aim(o,orb(to,26*(1-e)-4-1.6*t,50+12*e,9.6+4.6*e+.10*t),to,f,(0,0,.2)); root.rotation_euler=(0,0,radians(-2+1.4*t)); key(root,'rotation_euler',f); strip.location=(-8+16*cl(((t-.4)%2.2)/2.0),2.5,7); look(strip,f)
for a in bpy.data.actions:
    for l in a.layers:
        for st_ in l.strips:
            for b in st_.channelbags:
                for fc in b.fcurves: fc.keyframe_points.foreach_set('interpolation',[1]*len(fc.keyframe_points))
L=range(int(DUR*FPS)) if sel=='all' else range(*map(int,sel.split('-'))) if '-' in sel else list(map(int,sel.split(',')))
for i in L:
    p=f'{out}/{i:04d}.jpg'
    if not isinstance(L,list) and (i%mod!=kk or os.path.exists(p)): continue
    t0=time.time(); s.frame_set(i); render(p,W,round(W*16/9),spp); print('IMG',i,round(time.time()-t0,1),flush=True)
