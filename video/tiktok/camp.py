"""Pub « T'es de quel côté ? ». python camp.py <sortie> <largeur> <spp> <plan> <all|images> <reste/modulo>"""
import os,sys,time,math; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','studio')); from watch import *; from set import S
FPS=30; out,W,spp,plan=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]; sel=sys.argv[5]; k,mod=map(int,sys.argv[6].split('/')); os.makedirs(out,exist_ok=True)
cl=lambda x:max(0,min(1,x)); io=lambda x:(lambda y:y*y*(3-2*y))(cl(x)); eo=lambda x:1-(1-cl(x))**4
mix=lambda a,b,x:tuple(p+(q-p)*x for p,q in zip(a,b))
ACIER=dict(metal='acier',dial=(.006,.006,.008),texture='soleil',band='oyster',time=(10,10,35))
PL={'a':(0,1.95),'q':(2.90,4.10),'c':(4.10,6.75),'d':(6.75,9.45),'e':(9.45,12.0)}; t0,t1=PL[plan]; f0,f1=round(t0*FPS),round(t1*FPS)
s=reset(); s.render.threads_mode='FIXED'; s.render.threads=int(os.environ.get('TH','4')); s.render.use_persistent_data=True; s.render.use_motion_blur=True; s.render.motion_blur_shutter=.5
def cam(pos,to,lens,f=9):
    o=camera(pos,to,lens,f=f,focus=(0,0,.2)); o.data.sensor_fit='HORIZONTAL'; o.data.sensor_width=28.8; return o
def aim(o,pos,to,f):
    o.location=pos; o.rotation_euler=(Vector(to)-Vector(pos)).to_track_quat('-Z','Y').to_euler(); o.keyframe_insert('location',frame=f); o.keyframe_insert('rotation_euler',frame=f); o.data.dof.focus_distance=(Vector((0,0,.2))-Vector(pos)).length; o.data.dof.keyframe_insert('focus_distance',frame=f)
def turn(o,deg,f): o.rotation_euler=(0,0,-radians(deg)); o.keyframe_insert('rotation_euler',frame=f)
F=range(f0-1,f1+2)
if plan in 'ad':
    c=dict(ACIER); r=build(c); studio((.006,.006,.007),floor=-2.9,rough=.55,key=.75,world=.008); strip=area((0,2.5,7),(0,0,0),.9,9,700)
    links=[o for o in bpy.data.objects if o.name.startswith('link') or o.name.startswith('bout')]; home={o:o.location.copy() for o in links}
    if plan=='a':
        old=set(bpy.data.objects); cu=mat('cuirA',(.075,.026,.008),0,.42,bump=('leather',9,.55)); fil=mat('filA',(.62,.46,.28),0,.7); arms=[]
        for g in(1,-1):
            e=bpy.data.objects.new('bras',None); bpy.context.collection.objects.link(e); e.parent=r; strap(e,cu,g,stitch=fil); arms.append((e,g))
        o=cam((2.6,-7.6,7.6),(0,-.2,0),50,f=11)
        for f in F:
            t=f/FPS; x=io(t/1.95); aim(o,mix((3.4,-8.6,7.2),(-.8,-7.4,11.6),x),(0,-.35,0),f); turn(r,-22+30*x,f)
            for e,g in arms: # le cuir part d'un coup
                u=cl((t-.66)/.20); e.location=(0,g*13*u*u,1.6*u); e.rotation_euler=(radians(g*24*u),0,0); e.keyframe_insert('location',frame=f); e.keyframe_insert('rotation_euler',frame=f)
            for l in links: # l'acier se monte maille par maille
                h=home[l]; g=1 if h.y>0 else -1
                d=0 if l.name.startswith('bout') else min(2.9,(abs(h.y)-2)+max(0,-h.z)) ; u=eo((t-.70-d*.10)/.26); l.location=(h.x*(1+1.2*(1-u)),h.y+g*11*(1-u),h.z+3.5*(1-u)); l.hide_render=False; l.keyframe_insert('location',frame=f)
                l.scale=(1,1,1) if t>.66 else (0,0,0); l.keyframe_insert('scale',frame=f)
            turn(c['_s'],(20+t*8//1/8)*6,f); strip.location=(-8+15*x,2.5,7); strip.rotation_euler=(-strip.location).to_track_quat('-Z','Y').to_euler(); strip.keyframe_insert('location',frame=f); strip.keyframe_insert('rotation_euler',frame=f)
    else:
        o=cam((0,-7,11),(0,-.3,0),50,f=11); L=[x for x in bpy.data.objects if x.type=='LIGHT']; E0=[x.data.energy for x in L]
        for f in F:
            t=f/FPS; x=io((t-6.75)/2.7); aim(o,mix((0,-6.8,10.6),(0,-15,31),x),(0,-.35,0),f); dim=1-.80*io((t-6.95)/1.9)
            for l,e in zip(L,E0): l.data.energy=e*dim*(1+3*x); l.data.keyframe_insert('energy',frame=f)
            turn(c['_s'],(22+min(t-6.75,1.75)*8//1/8)*6,f) # à 8,5 s même la trotteuse se tait
elif plan=='q':
    c=dict(S['verte'][0]); c['time']=(10,10,14); c['date']=28; r=build(c); studio((.004,.012,.008),floor=-2.9,rough=.6,key=.6,world=.008); o=cam((2,-4,5),(0,0,.2),72,f=5.6); strip=area((0,2.5,7),(0,0,0),.9,9,700)
    for f in F:
        t=f/FPS; x=(t-t0)/(t1-t0); aim(o,mix((3.4,-4.2,4.6),(2.6,-4.4,6.0),x),mix((.62,.10,.2),(.45,.05,.2),x),f); n=sum(t>=a for a in(3.0,4.0)); a=max([b for b in(2.0,3.0,4.0) if b<=t]); u=t-a
        turn(c['_s'],(13+n+.22*math.exp(-u*26)*math.sin(u*95))*6,f); strip.location=(-3+9*x,2.5,7); strip.rotation_euler=(-strip.location).to_track_quat('-Z','Y').to_euler(); strip.keyframe_insert('location',frame=f); strip.keyframe_insert('rotation_euler',frame=f)
elif plan=='c':
    c=dict(S['plongee'][0]); c['time']=(10,10,35); c['date']=28; r=build(c); studio((.008,.009,.012),floor=-7,rough=.6,key=.75,world=.012); strip=area((0,2.5,8),(0,0,0),.9,9,600)
    def tube(name,x0,x1,hy,top,m,th,wob=0,n=160,e=2.5):
        cz=-3.3; v=[];fa=[]; N=70
        for i in range(N+1):
            x=x0+(x1-x0)*i/N; q=1+wob*(math.sin(x*1.7+.6)*.5+math.sin(x*3.9)*.25)
            for j in range(n):
                a=2*pi*j/n; C,D=math.cos(a),math.sin(a); w=1+wob*.6*math.sin(3*a+x*1.3); v.append((x,hy*w*math.copysign(abs(C)**(2/e),C),cz+(top-cz)*q*math.copysign(abs(D)**(2/e),D)))
        for i in range(N):
            for j in range(n): fa.append((i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j))
        o=obj(name,v,fa,m); d=o.modifiers.new('s','SOLIDIFY'); d.thickness=th; d.offset=-1; b=o.modifiers.new('b','BEVEL'); b.width=th*.45; b.segments=3; b.limit_method='ANGLE'; b.angle_limit=radians(50); return o
    tube('poignet',-16,16,3.45,-.62,mat('forme',(.012,.012,.014),0,.5),.1)
    arm=bpy.data.objects.new('manche',None); bpy.context.collection.objects.link(arm)
    toile=mat('laine',(.0045,.006,.013),0,.95,bump=('grain',45,.8)); chem=mat('chemise',(.62,.63,.66),0,.75,bump=('grain',80,.18)); fc=mat('couture',(.55,.56,.60),0,.8); bt=mat('bouton',METAL['or_'],1,.14)
    for q in(tube('chemise',-16,0,4.15,.86,chem,.09,.004),tube('veste',-16,-1.05,4.55,1.26,toile,.17,.010),tube('piqure',-.24,-.21,4.165,.872,fc,.012,.004)): q.parent=arm
    o=cam((3,-9,10),(0,-.3,0),50,f=11)
    for f in F:
        t=f/FPS; x=io((t-t0)/2.65); aim(o,mix((4.6,-7.6,6.4),(1.0,-7.0,11.0),x),(-.35*x,-.35,0),f); r.rotation_euler=(0,0,0)
        u=eo((t-5.28)/.62); arm.location=(-9.5+9.05*u,0,0); arm.keyframe_insert('location',frame=f) # « costume » : la manche arrive sur la lunette
        turn(c['_s'],(35+t*8//1/8)*6,f); strip.location=(8-14*x,2.5,8); strip.rotation_euler=(-strip.location).to_track_quat('-Z','Y').to_euler(); strip.keyframe_insert('location',frame=f); strip.keyframe_insert('rotation_euler',frame=f)
else: # la foule : la montre seule n'était pas seule
    names=['chronographe','verte','bordeaux','pilote','habillee-or','plongee','saumon','romaine','plongee-bleue','chrono-noir']; col=bpy.context.collection; kits=[]
    for n in [None]+names:
        was=set(bpy.data.objects); c=dict(ACIER) if n is None else dict(S[n][0]); c['time']=(10,10,35); c.pop('stitch',None); build(c); new=[x for x in bpy.data.objects if x not in was]; q=bpy.data.collections.new(n or 'acier')
        for x in new: q.objects.link(x); [z.objects.unlink(x) for z in list(x.users_collection) if z is not q]
        kits.append(q)
    import random; random.seed(10)
    for i in range(-4,5):
        for j in range(-5,6):
            z=0 if i==j==0 else 1+((i*3+j*7+(i*j)%3)%10); e=bpy.data.objects.new('m',None); e.instance_type='COLLECTION'; e.instance_collection=kits[z]; e.location=(i*5.0,j*8.4+(4.2 if i%2 else 0),0); e.rotation_euler=(0,0,0 if z==0 else radians(random.uniform(-3,3))); col.objects.link(e)
    studio((.010,.010,.012),floor=-2.9,rough=.55,key=.15,world=.02); o=cam((0,-15,31),(0,-.35,0),50,f=16)
    big=[area((-22,14,34),(0,0,0),16,40,26000),area((24,-8,30),(0,0,0),7,46,13000),area((0,40,26),(0,0,0),50,8,15000)]; sw=area((0,-40,16),(0,0,0),70,2.2,9000)
    for f in F:
        t=f/FPS; x=eo((t-9.45)/1.5); aim(o,mix(mix((0,-15,31),(0,-18,48),x),(0,-19,52),(t-9.45)/2.55),(0,-.35,0),f)
        for l,e in zip(big,(26000,13000,15000)): l.data.energy=e*(.02+.98*io((t-9.45)/.22)); l.data.keyframe_insert('energy',frame=f)
        sw.location=(0,-46+92*cl((t-9.5)/1.7),16); sw.rotation_euler=(0,0,0); sw.keyframe_insert('location',frame=f)
for f in (range(f0,f1) if sel=='all' else map(int,sel.split(','))):
    p=f'{out}/{f:04d}.jpg'
    if f%mod!=k or (os.path.exists(p) and sel=='all'): continue
    t=time.time(); s.frame_set(f); render(p,W,round(W*16/9),spp); print('IMG',f,round(time.time()-t,1),flush=True)
