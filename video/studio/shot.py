import sys,time,copy; sys.path.insert(0,sys.argv[1]); from watch import *; from set import S
E=lambda x:x*x*(3-2*x)
L=lambda a,b,x:tuple(p+(q-p)*x for p,q in zip(a,b))
# plan: montre, nb images, caméra début/fin (pos, cible), focale, rotation début/fin, passage de lumière (x début, fin), profondeur
SH={
 'bleue':('macro-bleue',60,((3.2,-5.6,4.4),(.5,.4,.2)),((-.6,-5.2,7.4),(-.05,.05,.2)),70,(30,16),(-9,9),4.),
 'or':('macro-or',60,((-4.6,-6.4,3.6),(0,-.2,.1)),((.8,-6.2,8.6),(0,0,.1)),62,(40,6),(9,-9),8.),
 'chrono':('macro-chrono',60,((4.6,-3.2,2.2),(1.2,-.2,.1)),((2.2,-5.0,6.6),(.05,-.1,.2)),66,(-48,-22),(-8,10),5.),
}
out,name,pct,spp=sys.argv[2],sys.argv[3],int(sys.argv[4]),int(sys.argv[5]); fr=[int(x) for x in sys.argv[6].split(',')] if len(sys.argv)>6 else None
w,n,A,B,lens,rz,lx,f=SH[name]; c,_,_,bg=S[w]; c=dict(c); s=reset(); r=build(c); studio(bg,floor=-2.9,rough=.62,key=.42,world=.010)
strip=area((0,2,7),(0,0,0),.9,9,900); s.render.use_persistent_data=True; os.makedirs(out,exist_ok=True)
for i in (fr or range(n)):
    p=f'{out}/{i:03d}.jpg'
    if os.path.exists(p) and not fr: continue
    t=time.time(); x=i/(n-1); e=E(x)*.75+x*.25
    if s.camera: bpy.data.objects.remove(s.camera)
    a,b=L(A[0],B[0],e),L(A[1],B[1],e); o=camera(a,b,lens,f=f,focus=(0,0,.2)); o.data.sensor_fit='HORIZONTAL'; o.data.sensor_width=28.8
    r.rotation_euler=(0,0,radians(rz[0]+(rz[1]-rz[0])*e)); X=lx[0]+(lx[1]-lx[0])*x; strip.location=(X,2.5,7); strip.rotation_euler=(Vector((0,0,0))-strip.location).to_track_quat('-Z','Y').to_euler()
    c['_s'].rotation_euler=(0,0,-radians(204+(i//3)*.75+ (0 if name!='chrono' else 0)))
    render(p,720,1280,spp,pct); print(i,round(time.time()-t,1),flush=True)
