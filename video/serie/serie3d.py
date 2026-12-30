"""WIDE=1 : en 16/9, la montre s'ouvre à l'horizontale. LENT=0.75 ralentit.
La série de trois : python serie3d.py <sortie> <largeur> <spp> <plan> <all|images> <reste/modulo>
plans : ouvre (la montre s'ouvre, le mouvement bat), m1 à m4 (en garder une), grave (le numéro). 24 images par seconde, clés posées à 30."""
import os,sys,math,time,json,random; H=os.path.dirname(os.path.abspath(__file__)); out,W,spp,plan,sel,part=sys.argv[1:7]; W,spp=int(W),int(spp); k,mod=map(int,part.split('/')); os.makedirs(out,exist_ok=True)
sys.path.insert(0,H+'/../studio'); FPS=24; K=30
cl=lambda x:max(0,min(1,x)); io=lambda x:(lambda y:y*y*(3-2*y))(cl(x)); eo=lambda x:1-(1-cl(x))**4; ss=lambda x:(lambda y:y**3*(y*(6*y-15)+10))(cl(x)); mix=lambda a,b,x:tuple(p+(q-p)*x for p,q in zip(a,b))
WIDE=os.environ.get('WIDE'); LENT=float(os.environ.get('LENT','1')); DUR={'ouvre':9.0,'grave':7.5}.get(plan,4.6)
MV=None
if plan=='ouvre': # le mouvement qui bat, repris de tiktok/mecanique.py, avant tout le reste (il vide la scène)
    f=H+'/../tiktok/mecanique.py'; src=open(f).read().split('# --- lumière, caméra')[0]; av=sys.argv; sys.argv=[f,'/tmp','100','1','0','0/1']; MV={'__file__':f,'__name__':'mv'}; exec(compile(src,f,'exec'),MV); sys.argv=av
from watch import *; from set import S
s=bpy.context.scene if MV else reset()
if MV:
    s.cycles.max_bounces=8; s.cycles.transparent_max_bounces=8
s.render.threads_mode='FIXED'; s.render.threads=int(os.environ.get('TH','4')); s.render.use_persistent_data=True; s.render.use_motion_blur=True; s.render.motion_blur_shutter=.5
F=range(-1,int(DUR*K)+3); key=lambda o,p,f:o.keyframe_insert(p,frame=f)
def aim(o,pos,to,f,foc=None,roll=0):
    o.location=pos; o.rotation_euler=((Vector(to)-Vector(pos)).to_track_quat('-Z','Y')@Euler((0,0,radians(roll))).to_quaternion()).to_euler('XYZ',o.rotation_euler); key(o,'location',f); key(o,'rotation_euler',f); o.data.dof.focus_distance=(Vector(foc or to)-Vector(pos)).length; o.data.dof.keyframe_insert('focus_distance',frame=f)
def orb(to,az,el,d): a,e=radians(az),radians(el); return (to[0]+d*cos(e)*sin(a),to[1]-d*cos(e)*cos(a),to[2]+d*sin(e))
def cam(lens,fs):
    o=camera((0,-9,19),(0,0,0),lens*(.56 if WIDE else 1),f=fs); o.data.sensor_fit='HORIZONTAL'; o.data.sensor_width=28.8; return o
def look(o,f): o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler(); key(o,'location',f); key(o,'rotation_euler',f)
if plan=='ouvre':
    old=set(bpy.data.objects); mv=bpy.data.objects.new('mouvement',None); bpy.context.collection.objects.link(mv)
    for o in list(old):
        if o.name.split('.')[0] in('boite','boite2'): bpy.data.objects.remove(o); continue
        if o.parent is None: o.parent=mv
    mv.scale=(.0610,.0610,.043); mv.rotation_euler=(pi,0,radians(200)); new=lambda n:(lambda e:(bpy.context.collection.objects.link(e),e)[1])(bpy.data.objects.new(n,None))
    c=dict(metal='acier',dial=(.008,.040,.175),texture='soleil',band='oyster',time=(10,10,35)); r=build(c)
    G={n:new('G'+n) for n in('verre','aig','cad','boite','fond')}; links=[]
    for e in G.values(): e.parent=r
    for o in list(r.children):
        if o in G.values(): continue
        n=o.name.split('.')[0]
        if n in('link','bout'): links.append(o); continue
        g='verre' if n in('lunette','verre') else 'aig' if n in('h','hl','s','sl','canon') else 'boite' if n in('carrure','corne','cour') else 'fond' if n=='fond' else 'cad'; o.parent=G[g]
    D0=G['fond']; [bpy.data.objects.remove(x) for x in list(D0.children)]
    a=mat('dos',(.55,.55,.56),rough=.30,aniso=.75); lathe('dos',[(1.70,-.42),(1.66,-.47),(1.45,-.50),(1.43,-.485),(.0001,-.485)],a,parent=D0,n=256); lathe('filet',[(1.33,-.486),(1.30,-.492),(1.27,-.486)],mat('orf',METAL['or_'],1,.1),parent=D0,n=256)
    dd=new('dessous'); dd.parent=D0; dd.location=(0,0,-.486); dd.rotation_euler=(pi,0,0); au=mat('or2',METAL['or_'],1,.16); text('10-10',.62,0,.02,.002,au,dd,ext=.006); 
    for i,ch in enumerate('AUTOMATIQUE'): t_=(i-5)*11.5; text(ch,.17,1.10*sin(radians(t_)),1.10*cos(radians(t_)),.002,au,dd,rot=t_,ext=.003)
    for i,ch in enumerate('LE RÉSEAU DES PASSIONNÉS'): t_=180-(i-11.5)*8.6; text(ch,.13,1.10*sin(radians(t_)),1.10*cos(radians(t_)),.002,au,dd,rot=t_+180,ext=.003)
    G['mv']=mv; OFF={'verre':4.0,'aig':3.05,'cad':2.15,'mv':1.05,'boite':-2.55,'fond':-3.75}; BASE={'mv':-.045}
    home={o:o.location.copy() for o in links}
    studio((.004,.004,.005),floor=None,key=.8,world=.006); bpy.context.scene.world.cycles_visibility.camera=False; bpy.context.scene.world.node_tree.nodes['Background'].inputs[1].default_value=.35; under=[area((-6,-5,-7),(0,0,0),3,6,520),area((6,-3,-6),(0,0,0),1.2,8,420),area((0,8,-5),(0,0,0),8,1.6,300)]
    under.append(area((5,-6,-1.5),(0,0,.6),2.5,2.5,330,(1,.72,.42))); strip=area((0,2.5,7),(0,0,0),.9,9,700); o=cam(50,14)
    for n_,v_,r_ in(('brosse',.36,.26),('satine',.40,.24),('maillon',.50,.25)):
        for m_ in bpy.data.materials:
            if m_.name.split('.')[0]==n_: b_=m_.node_tree.nodes['Principled BSDF'].inputs; b_['Base Color'].default_value=(v_,v_*1.01,v_*1.03,1); b_['Roughness'].default_value=r_; OP,CL=1.25,6.55
    def q(t,d=0): return eo((t-OP-d)/1.35)*(1-ss((t-CL-d*.4)/.72)) # part d'un coup, revient aimantée
    PT=[(0,-14,62,8.6,0),(1.2,-6,60,8.1,0),(2.35,22,25,13.2,.1),(3.4,38,8,10.4,.35),(4.7,58,-20,6.2,.10),(5.7,78,-27,7.4,-.15),(6.5,84,-22,12.6,.0),(7.45,6,70,10.2,0),(9.0,2,74,9.0,0)]
    def path_(t):
        i=max(0,min(len(PT)-2,sum(p[0]<=t for p in PT)-1)); a_,b_=PT[i],PT[i+1]; h=b_[0]-a_[0]; u=cl((t-a_[0])/h)
        tan=lambda j:(0,0,0,0) if j in(0,len(PT)-1) else [(y-x)/(PT[j+1][0]-PT[j-1][0]) for x,y in zip(PT[j-1][1:],PT[j+1][1:])]
        ta,tb=tan(i),tan(i+1); return [(2*u**3-3*u*u+1)*x+(u**3-2*u*u+u)*h*p+(-2*u**3+3*u*u)*y+(u**3-u*u)*h*w for x,y,p,w in zip(a_[1:],b_[1:],ta,tb)]
    # les ponts du mouvement s'écartent aussi, un à un
    for j,(g,dz) in enumerate(MV['PONTS']):
        g.animation_data_clear()
        for f in F: g.location=(0,0,(9+15*j)*q(f/K,.12+.05*j)); key(g,'location',f)
    for f in F:
        t=f/K
        for n,g in G.items():
            d=.02*list(OFF).index(n); g.location=(0,0,BASE.get(n,0)+OFF[n]*q(t,d)); key(g,'location',f)
        for l in links: # le bracelet se défait maille par maille
            h=home[l]; g=1 if h.y>0 else -1; w=0 if l.name.startswith('bout') else min(2.9,abs(h.y)-2+max(0,-h.z)); u=ss((t-OP+.10-(2.9-w)*.05)/.55)*(1-eo((t-CL-.42-w*.10)/.40)); l.location=(h.x*(1+2.2*u),h.y+g*13*u,h.z+(1.5+h.x)*u-G['boite'].location.z*0); key(l,'location',f); l.scale=(0,0,0) if u>.985 else (1,1,1); key(l,'scale',f)
        az,el,ds,tz=path_(t); to=(0,-.25*(1-q(t)),tz); aim(o,orb(to,az,el,ds),to,f,roll=90*q(t) if WIDE else 0)
        c['_s'].rotation_euler=(0,0,-radians((35+math.floor(t*8)/8)*6)); key(c['_s'],'rotation_euler',f)
        strip.location=(-9+18*cl((t%4.5)/4.5),2.5,7); look(strip,f)
        for l,e in zip(under,(520,420,300,330)): l.data.energy=e*io((t-1.6)/1.2)*(1-io((t-6.7)/.6)); l.data.keyframe_insert('energy',frame=f)
elif plan[0]=='m':
    n={'1':'verte','2':'plongee-bleue','3':'chronographe','4':'habillee-or'}[plan[1]]; c=dict(S[n][0]); c['time']=(10,10,35); 
    c.pop('lune',None)
    if 'date' in c: c['date']=30
    r=build(c); bg=S[n][3]; studio(bg,floor=-2.9,rough=.55,key=.85,world=.010); strip=area((0,2.5,7),(0,0,0),.9,9,900); o=cam(62,11); g={'1':1,'2':-1,'3':1,'4':-1}[plan[1]]
    for f in F:
        t=f/K; a=eo(t/.55); el=54+16*io((t-.0)/1.0); az=g*(38*(1-a)-3-1.8*t); d=8.3+3.6*eo(t/.95)+.12*t; to=(g*.35*(1-io(t/.9)),-.30*io(t/.8),0); aim(o,orb(to,az,el,d),to,f,(0,0,.2))
        r.rotation_euler=(0,0,radians(g*(-3+2.2*t))); key(r,'rotation_euler',f); c['_s'].rotation_euler=(0,0,-radians((33+math.floor(t*8)/8)*6)); key(c['_s'],'rotation_euler',f)
        strip.location=(g*(-8+16*cl((t%2.3)/2.3)),2.5,7); look(strip,f)
else: # grave : un laser écrit le numéro dans l'acier
    st=mat('acierfonce',(.20,.20,.21),rough=.34,aniso=.80); pl=mat('poli',METAL['acier'],rough=.08); R=2.0
    lathe('fond',[(2.5,-.5),(2.48,-.22),(2.36,-.10),(2.20,-.04),(2.16,-.06),(2.14,0),(.0001,0)],st,n=360); lathe('bord',[(2.9,-.9),(2.88,-.40),(2.72,-.22),(2.52,-.20),(2.5,-.5)],pl,n=300)
    gr=mat('noirci',(.012,.012,.012),0,.6)
    root=bpy.data.objects.new('r',None); bpy.context.collection.objects.link(root)
    for i in range(6): a_=i*60+30; o_=prism('enc',[(-.17,-.11),(.17,-.11),(.17,.11),(-.17,.11)],-.19,-.16,gr,.01,root,rot=a_,loc=(2.62*sin(radians(a_)),2.62*cos(radians(a_))))
    for i,ch in enumerate('MEMBRE FONDATEUR'): t_=(i-7.5)*8.4; text(ch,.21,1.80*sin(radians(t_)),1.80*cos(radians(t_)),.002,gr,root,rot=t_,ext=.003)
    for i,ch in enumerate('10-10.WATCH'): t_=180-(i-5)*8.4; text(ch,.21,1.80*sin(radians(t_)),1.80*cos(radians(t_)),.002,gr,root,rot=t_+180,ext=.003)
    # chiffres à un seul trait : c'est ce que suit le laser
    el_=lambda cx,cy,rx,ry,a0,a1,m=40:[(cx+rx*cos(radians(a0+(a1-a0)*i/m)),cy+ry*sin(radians(a0+(a1-a0)*i/m))) for i in range(m+1)]
    GL=[('N',0,.62,[[(0,0),(0,1),(.62,0),(.62,1)]]),('o',.80,.26,[el_(.13,.86,.12,.13,90,450)]),('0',1.38,.60,[el_(.30,.5,.30,.5,90,450)]),('4',2.16,.62,[[(.46,0),(.46,1),(0,.30),(.64,.30)]]),('7',2.96,.58,[[(0,1),(.58,1),(.20,0)]])]
    sc=.80; wd=3.54; TR=[]
    for n,x0,w,sts in GL:
        for p in sts: TR.append([((x0+x-wd/2)*sc,(y-.5)*sc,0) for x,y in p])
    au=mat('orgrave',METAL['or_'],1,.17); hot=mat('chaud',(1,.33,.05),0,.5,emit=26); wh=mat('blanc',(1,.80,.55),0,.5,emit=260)
    T0,T1=.0,4.0; lens=[sum(math.dist(a,b) for a,b in zip(p,p[1:])) for p in TR]; gap=.10; tot=sum(lens)+gap*3*(len(TR)-1); marks=[]; d0=-.62 # déjà commencé à la première image
    v=(tot+.62)/(T1-T0); acc=0
    def crv(n,p,b,m,z):
        cu=bpy.data.curves.new(n,'CURVE'); cu.dimensions='3D'; sp=cu.splines.new('POLY'); sp.points.add(len(p)-1)
        for q_,(x,y,zz) in zip(sp.points,p): q_.co=(x,y,z,1)
        cu.bevel_depth=b; cu.bevel_resolution=5; cu.use_fill_caps=True; cu.bevel_factor_mapping_start=cu.bevel_factor_mapping_end='SPLINE'; cu.materials.append(m); ob=bpy.data.objects.new(n,cu); bpy.context.collection.objects.link(ob); return cu
    for p,L_ in zip(TR,lens): marks.append((acc,L_,p,crv('or',p,.046,au,.006),crv('chaud',p,.050,hot,.008))); acc+=L_+gap*3
    def tip(t):
        s_=(t-T0)*v+ .62
        for a_,L_,p,_,_ in marks:
            if a_<=s_<=a_+L_:
                e=s_-a_
                for A,B in zip(p,p[1:]):
                    m_=math.dist(A,B)
                    if e<=m_: return tuple(x+(y-x)*e/max(m_,1e-6) for x,y in zip(A,B)),True
                    e-=m_
        nx=[m_ for m_ in marks if m_[0]>s_]
        if nx:
            pv=marks[marks.index(nx[0])-1]; u=(s_-pv[0]-pv[1])/(nx[0][0]-pv[0]-pv[1]); return mix(pv[2][-1],nx[0][2][0],u),False
        return marks[-1][2][-1],False
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=8,radius=.030); tp=bpy.context.object; tp.data.materials.append(wh); L=bpy.data.lights.new('pt','POINT'); L.color=(1,.50,.18); L.shadow_soft_size=.05; lt=bpy.data.objects.new('pt',L); bpy.context.collection.objects.link(lt)
    beam=lathe('rayon',[(.007,0),(.007,14)],mat('ray',(1,.62,.3),0,.5,emit=16),12); rnd=random.Random(7); SPK=[]; me=None
    for i in range(90):
        if me is None: bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=.0085); e=bpy.context.object; me=e.data; me.materials.append(mat('etinc',(1,.50,.14),0,.5,emit=130))
        else: e=bpy.data.objects.new('e',me); bpy.context.collection.objects.link(e)
        an,sp_,up=rnd.random()*2*pi,rnd.uniform(1.2,5.2),rnd.uniform(1.5,6.0); SPK.append((e,i/90*.45,cos(an)*sp_,sin(an)*sp_,up,rnd.uniform(.20,.45)))
    studio((.010,.010,.012),floor=-6,rough=.6,key=.42,world=.004); strip=area((0,2.5,5),(0,0,0),.7,9,420); o=cam(60,3.2)
    for f in F:
        t=f/K; p,on=tip(t); on=on and t<T1; lp=tp.location=(p[0],p[1],.02); key(tp,'location',f); tp.scale=(1,1,1) if on else (0,0,0); key(tp,'scale',f); fl=.75+.25*math.sin(t*131)*math.sin(t*71)
        lt.location=(p[0],p[1],.22); key(lt,'location',f); L.energy=26*fl if on else 0; L.keyframe_insert('energy',frame=f); beam.location=(p[0],p[1],.02); key(beam,'location',f); beam.scale=(1,1,1) if on else (0,0,0); key(beam,'scale',f)
        s_=(t-T0)*v+.62
        for a_,L_,_,cg,ch in marks:
            e=cl((s_-a_)/L_); cg.bevel_factor_end=e; cg.keyframe_insert('bevel_factor_end',frame=f); ch.bevel_factor_end=e; ch.bevel_factor_start=min(1,max(0,(s_-.55-a_)/L_)); ch.keyframe_insert('bevel_factor_end',frame=f); ch.keyframe_insert('bevel_factor_start',frame=f)
        for e,ph,vx,vy,vz,life in SPK:
            n_=math.floor((t-ph)/.45); tb=n_*.45+ph; u=t-tb; q0,on0=tip(tb); live=on0 and 0<u<life and tb<T1; e.location=(q0[0]+vx*u,q0[1]+vy*u,max(.01,.03+vz*u-11*u*u)); k_=1-u/life if live else 0; e.scale=(k_,)*3; key(e,'location',f); key(e,'scale',f)
        far=io((t-2.9)/1.7); fol=mix((p[0]*.80,p[1]*.35,0),(0,-.05,0),far); pos=orb(fol,-26+26*far,38+44*far,4.0+7.6*far+.05*t); aim(o,pos,fol,f,mix((p[0],p[1],0),(0,0,0),far)); o.data.dof.aperture_fstop=3.2+9*far; o.data.dof.keyframe_insert('aperture_fstop',frame=f)
        strip.location=(-7+14*cl((t-4.3)/2.4),2.5,5); look(strip,f)
for a in bpy.data.actions: # clés droites : tout est déjà calculé image par image
    for l in a.layers:
        for st_ in l.strips:
            for b in st_.channelbags:
                for fc in b.fcurves: fc.keyframe_points.foreach_set('interpolation',[1]*len(fc.keyframe_points))
L=range(int(DUR*FPS/LENT)) if sel=='all' else range(*map(int,sel.split('-'))) if '-' in sel else list(map(int,sel.split(',')))
for i in L:
    p=f'{out}/{i:04d}.jpg'
    if not isinstance(L,list) and (i%mod!=k or os.path.exists(p)): continue
    t=time.time(); x=i*K/FPS*LENT; s.frame_set(int(x),subframe=x%1); render(p,W,round(W*9/16 if WIDE else W*16/9),spp); print('IMG',i,round(time.time()-t,1),flush=True)
