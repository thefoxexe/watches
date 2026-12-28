"""Pub « 10 h 10 » : les aiguilles filent puis s'arrêtent net. python dixdix.py <sortie> <largeur> <spp> <plan> <all|images> <reste/modulo>"""
import os,sys,time,math; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','studio')); from watch import *; from set import S
FPS=30; out,W,spp,plan=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]; sel=sys.argv[5]; k,mod=map(int,sys.argv[6].split('/'))
OR=dict(metal='or_',index='or_',dial=(.004,.004,.005),texture='laque',band='cuir',bandcolor=(.006,.006,.006),ink=(.95,.66,.30),flange=(.01,.01,.01))
e3=lambda x:1-(1-max(0,min(1,x)))**3
io=lambda x:(lambda y:y*y*(3-2*y))(max(0,min(1,x)))
mix=lambda a,b,x:tuple(p+(q-p)*x for p,q in zip(a,b))
def whirl(t,ts,rate):
    """Minutes au cadran : pleine vitesse, arrêt net sur 610 (10 h 10), petit rebond amorti comme un ressort."""
    u=t-ts
    if u<0: return 610-60*rate*(-u)*(1+.35*min(1,-u))
    return 610+2.6*math.exp(-u*13)*math.sin(u*62)
# plan: montre, début, fin, arrêt, caméra (départ, à l'arrêt, fin) = (pos, cible), focale, rotation montre
P={
 'a':(S['macro-or'][0],0,3.10,2.10,[((-3.2,-6.0,5.6),(.0,.1,.1)),((-1.2,-6.4,9.5),(0,-.25,.1)),((-.2,-5.4,11.2),(0,-.45,.1))],62,(24,8)),
 'b':(S['plongee-bleue'][0],3.10,5.05,4.00,[((4.6,-5.0,6.0),(.1,0,.1)),((2.4,-6.0,9.4),(0,-.3,.1)),((1.4,-5.6,10.6),(0,-.45,.1))],62,(-22,-6)),
 'c':(S['romaine'][0],5.05,7.35,6.40,[((-1.0,-8.0,4.2),(0,.1,.1)),((-.8,-6.4,9.4),(0,-.3,.1)),((0,-5.0,11.2),(0,-.45,.1))],62,(-14,6)),
 's':(OR,8.60,13.25,0,[((0,-2.2,12.0),(0,-.50,.1)),((0,-1.6,10.8),(0,-.45,.1)),((0,-.6,7.4),(0,-.30,.2))],62,(0,0)),
}
STILL=['chronographe','verte','bordeaux','pilote','habillee-or','chrono-noir','saumon','plongee','macro-bleue']
os.makedirs(out,exist_ok=True); s=None
def common(c,bg=(.006,.006,.007),key=.55):
    global s; s=reset(); s.render.threads_mode='FIXED'; s.render.threads=int(os.environ.get('TH','4')); r=build(c); studio(bg,floor=-2.9,rough=.55,key=key,world=.008); s.render.use_persistent_data=True; return r
def cam_at(o,pos,to): o.location=pos; o.rotation_euler=(Vector(to)-Vector(pos)).to_track_quat('-Z','Y').to_euler()
if plan=='fixes':
    for i,n in enumerate(STILL):
        if i%mod!=k: continue
        c=dict(S[n][0]); c['time']=(10,10,35); r=common(c,bg=tuple(x*.6 for x in S[n][2]),key=.8); r.rotation_euler=(0,0,radians(-6 if i%2 else 6)); area((3,3,8),(0,0,0),1,9,300)
        o=camera((0,-5.4,11.4),(0,-.45,.1),62); o.data.sensor_fit='HORIZONTAL'; o.data.sensor_width=28.8; render(f'{out}/{n}.jpg',W,W*16//9,spp); print(n,flush=True)
    sys.exit()
c,t0,t1,ts,cams,lens,rz=P[plan]; c=dict(c); c['time']=(10,10,35); c.pop('date',None); r=common(c); f0,f1=round(t0*FPS),round(t1*FPS)
o=camera(*cams[0],lens,f=9,focus=(0,0,.2)); o.data.sensor_fit='HORIZONTAL'; o.data.sensor_width=28.8; strip=area((0,2.5,7),(0,0,0),.9,9,800); strip.rotation_mode='QUATERNION'
glow=area((0,-3,7),(0,.2,.2),.7,5,0); s.render.use_motion_blur=True; s.render.motion_blur_shutter=.55
lights=[x for x in bpy.data.objects if x.type=='LIGHT' and x is not glow]
for f in range(f0-1,f1+2):
    t=f/FPS
    if plan=='s': # 8 h 20 fait la tête, 10 h 10 sourit
        m=500+110*io((t-9.25)/.72)+(1.6*math.exp(-(t-9.97)*11)*math.sin((t-9.97)*50) if t>9.97 else 0); x=io((t-8.6)/2.2); y=io((t-10.9)/2.2)
        a,b=(mix(cams[0][j],cams[1][j],x) for j in(0,1)); a,b=mix(a,cams[2][0],y),mix(b,cams[2][1],y)
    else:
        m=whirl(t,ts,{'a':3.1,'b':3.6,'c':3.4}[plan]); x=max(0,(t-t0)/(ts-t0)) if t<ts else 1; z=e3((t-ts)/.5)*.7+.3*(t-ts)/(t1-ts) if t>=ts else 0
        a,b=(mix(mix(cams[0][j],cams[1][j],x**1.6*.8),cams[2][j],z) for j in(0,1))
    cam_at(o,a,b); q=(t-t0)/(t1-t0); r.rotation_euler=(0,0,radians(rz[0]+(rz[1]-rz[0])*io(q)))
    sec=(35+math.floor(t*8)/8)*6 if plan!='s' and t>=ts or plan=='s' else 210-(ts-t)*1500
    c['_h'].rotation_euler=(0,0,-radians(m/2)); c['_m'].rotation_euler=(0,0,-radians(m*6)); c['_s'].rotation_euler=(0,0,-radians(sec))
    X=-8+16*((t*.42)%1); strip.location=(X,2.5,7); strip.rotation_quaternion=(-strip.location).to_track_quat('-Z','Y')
    o.data.dof.focus_distance=(Vector((0,0,.2))-Vector(a)).length; o.data.dof.keyframe_insert('focus_distance',frame=f)
    for ob in (o,r,c['_h'],c['_m'],c['_s']): ob.keyframe_insert('rotation_euler',frame=f)
    o.keyframe_insert('location',frame=f); strip.keyframe_insert('location',frame=f); strip.keyframe_insert('rotation_quaternion',frame=f)
if plan=='s': # tout s'éteint sauf les aiguilles et le nom
    for L in lights:
        e=L.data.energy
        for tt,v in((10.9,1),(13.0,.10)): L.data.energy=e*v; L.data.keyframe_insert('energy',frame=round(tt*FPS))
    for tt,v in((10.9,0),(13.0,130)): glow.data.energy=v; glow.data.keyframe_insert('energy',frame=round(tt*FPS))
for f in (range(f0,f1) if sel=='all' else map(int,sel.split(','))):
    p=f'{out}/{f:04d}.jpg'
    if f%mod!=k or (os.path.exists(p) and sel=='all'): continue
    t=time.time(); s.frame_set(f); render(p,W,round(W*16/9),spp); print('IMG',f,round(time.time()-t,1),flush=True)
