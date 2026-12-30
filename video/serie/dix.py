"""Le 10-10 quotidien : les aiguilles filent, puis tout s'arrête sur 10 h 10. python dix.py <sortie> <largeur> <spp> <plan: ouvre|fin|une montre> <all|images> <reste/modulo>"""
import os,sys,time,math; H=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,H+'/../studio'); from watch import *; from set import S
FPS=24; out,W,spp,plan,sel=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4],sys.argv[5]; k,mod=map(int,sys.argv[6].split('/')); os.makedirs(out,exist_ok=True)
OR=dict(metal='or_',index='or_',dial=(.004,.004,.005),texture='laque',band='cuir',bandcolor=(.006,.006,.006),ink=(.95,.66,.30),flange=(.01,.01,.01))
io=lambda x:(lambda y:y*y*(3-2*y))(max(0,min(1,x))); eo=lambda x:1-(1-max(0,min(1,x)))**4; mix=lambda a,b,x:tuple(p+(q-p)*x for p,q in zip(a,b))
MUR=['chronographe','verte','bordeaux','pilote','romaine','plongee-bleue','saumon','plongee','macro-bleue']; seul=plan in('ouvre','fin')
D,ts={'ouvre':(3.1,1.5),'fin':(3.0,0)}.get(plan,(2.1,1.0)); c=dict(OR if seul else S[plan][0]); c['time']=(10,10,35); c.pop('date',None)
s=reset(); s.render.threads_mode='FIXED'; s.render.threads=int(os.environ.get('TH','2')); s.render.use_persistent_data=True; s.render.use_motion_blur=True; s.render.motion_blur_shutter=.6
r=build(c); studio((.006,.006,.007) if seul else tuple(x*.6 for x in S[plan][3]),floor=-2.9,rough=.55,key=.55 if seul else .8,world=.008)
WIDE=os.environ.get('WIDE'); o=camera((0,-5.4,11.4),(0,-.45,.1),62*(.62 if WIDE else 1),f=8,focus=(0,0,.2)); o.data.sensor_fit='HORIZONTAL'; o.data.sensor_width=28.8; strip=area((0,2.5,7),(0,0,0),.9,9,800)
def cam(t):
    if plan=='ouvre': # au ras des aiguilles, puis un bond en arrière à l'arrêt
        a=mix((-3.4,-5.4,4.4),(-2.2,-5.8,6.0),io(t/1.5)),mix((.2,.2,.1),(.1,.1,.1),io(t/1.5)); z=eo((t-ts)/.45)*.93+.07*max(0,(t-ts)/1.6)
        return mix(a[0],(0,-4.8,11.6),z),mix(a[1],(0,-.40,.1),z)
    if plan=='fin': e=t/D; return mix((1.9,-4.2,11.4),(-.7,-3.4,10.4),io(e)),(0,-.95,.1)
    return (0,-5.0,10.6),(0,-.30,.1)
n=0 if seul else MUR.index(plan)
for f in range(-1,round(D*FPS)+2):
    t=f/FPS; u=t-ts; m=610-60*(3.3+.23*n)*(-u)*(1+.35*min(1,-u)) if u<0 else 610+2.6*math.exp(-u*13)*math.sin(u*62)
    a,b=cam(t); o.location=a; o.rotation_euler=(Vector(b)-Vector(a)).to_track_quat('-Z','Y').to_euler(); o.data.dof.focus_distance=(Vector((0,0,.2))-Vector(a)).length; o.data.dof.keyframe_insert('focus_distance',frame=f)
    r.rotation_euler=(0,0,radians({'ouvre':22-16*io(t/3),'fin':-7+9*t/D}.get(plan,(-7,0,7)[n%3]*(1-.6*io(t/2)))))
    c['_h'].rotation_euler=(0,0,-radians(m/2)); c['_m'].rotation_euler=(0,0,-radians(m*6)); c['_s'].rotation_euler=(0,0,-radians((35+math.floor(max(0,u)*8)/8)*6 if u>=0 else 210+u*1500))
    strip.location=(-8+16*((t*.40+.1*n)%1),2.5,7); strip.rotation_euler=(-strip.location).to_track_quat('-Z','Y').to_euler()
    for ob in(o,r,c['_h'],c['_m'],c['_s'],strip): ob.keyframe_insert('rotation_euler',frame=f)
    o.keyframe_insert('location',frame=f); strip.keyframe_insert('location',frame=f)
for f in(range(round(D*FPS)) if sel=='all' else map(int,sel.split(','))):
    p=f'{out}/{f:04d}.jpg'
    if f%mod!=k or(os.path.exists(p) and sel=='all'): continue
    t=time.time(); s.frame_set(f); render(p,W,round(W*9/16 if WIDE else W*16/9),spp); print('IMG',f,round(time.time()-t,1),flush=True)
