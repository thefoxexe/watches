# n.py <images|all> <largeur> <spp> <reste/modulo> : N° 0??, trois tambours à chiffres d'or dans une plaque noire
import sys,os,time; H='/tmp/claude-0/s/286906521929/scratchpad/'; sys.path.insert(0,H+'r3'); from watch import *
fr,W,SPP,part=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]; N=90
s=reset(); s.render.use_persistent_data=True; s.render.threads_mode='FIXED'; s.render.threads=2; s.cycles.max_bounces=4
gold=mat('dore',(1.0,.70,.36),1,.30); blk=mat('plaque',(.028,.027,.027),1,.36,bump=('brush',(1.2,160,1.2),.10)); drum=mat('tambour',(.010,.010,.011),1,.30,bump=('brush',(90,2,2),.08)); edge=mat('filet',(.95,.66,.30),1,.2)
# plaque percée de trois fenêtres
WX=[-1.86,0,1.86]; ww,hh=.82,1.16; PX,PY=3.2,2.15
def rr(x,y,w,h,r,n=10): return [(x+sx*(w-r)+r*cos(radians(a0+90*k/n)),y+sy*(h-r)+r*sin(radians(a0+90*k/n))) for sx,sy,a0 in((1,1,0),(-1,1,90),(-1,-1,180),(1,-1,270)) for k in range(n+1)]
c=bpy.data.curves.new('p','CURVE'); c.dimensions='2D'; c.fill_mode='BOTH'; c.extrude=.16; c.bevel_depth=.05; c.bevel_resolution=5; c.materials.append(blk)
def ring(pts,cu=c):
    sp=cu.splines.new('POLY'); sp.points.add(len(pts)-1); sp.use_cyclic_u=True
    for q,(x,y) in zip(sp.points,pts): q.co=(x,y,0,1)
ring(rr(0,0,30,30,.1)); [ring(rr(x,-.1,ww,hh,.14)) for x in WX]
o=bpy.data.objects.new('p',c); bpy.context.collection.objects.link(o); o.location=(0,0,1.02)
for x in WX:
    f=bpy.data.curves.new('f','CURVE'); f.dimensions='3D'; f.bevel_depth=.022; f.bevel_resolution=4; f.materials.append(edge); ring(rr(x,-.1,ww+.03,hh+.03,.17),f); q=bpy.data.objects.new('f',f); bpy.context.collection.objects.link(q); q.location=(0,0,1.235)
R=1.75; D=[]
for i,x in enumerate(WX):
    e=bpy.data.objects.new('d',None); bpy.context.collection.objects.link(e); e.location=(x,-.1,-.92); D.append(e)
    m=lathe('t',[(R,-.8),(R,.8)],drum,128,e); m.rotation_euler=(0,pi/2,0)
    for k,ch in enumerate('0123456?'):
        a=2*pi*k/8; t=text(ch,1.95,0,-R*sin(a),R*cos(a),gold,e,ext=.05); t.data.bevel_depth=.012; t.data.bevel_resolution=2; t.rotation_euler=(a,0,0); t.location=(0,-R*sin(a),R*cos(a)+0)
t=text('N°',1.0,0,1.72,1.26,gold,None,ext=.035); t.data.bevel_depth=.012
sun=area((0,-9,7),(0,0,1),7,1.0,420,(1,.93,.84)); top=area((0,8,9),(0,0,1),9,2,500,(1,.95,.88)); sw=area((0,0,7),(0,0,1),1.0,9,260,(1,.97,.92))
s.world=bpy.data.worlds.new('w'); s.world.use_nodes=True; s.world.node_tree.nodes['Background'].inputs[0].default_value=(.012,.012,.013,1)
front=area((0,-4,13),(0,0,1),9,5,620,(1,.94,.86)); cam=camera((0,-3,16),(0,.25,1),60); cam.data.sensor_fit='HORIZONTAL'
goal=[0,7,7]; turns=[2,3,4]; stop=[.42,.70,.96]
def pose(i):
    u=i/(N-1)
    for d,g,n,st in zip(D,goal,turns,stop):
        x=min(1,u/st); e=1-(1-x)**2.6; b=.05*sin(min(1,max(0,(u-st)/.12))*pi) if u>st else 0; d.rotation_euler=(-(2*pi*(g/8+n)*e)-b,0,0)
    e=u*u*(3-2*u); an=radians(-9+13*e); r=13.6-2.0*e; cam.location=(sin(an)*r*.6,-5.2+2.2*e,r*.93); zz=(cam.location-Vector((0,.28,.8))).normalized(); xx=Vector((0,1,0)).cross(zz).normalized(); yy=zz.cross(xx); cam.rotation_euler=Matrix((xx,yy,zz)).transposed().to_euler()
    sw.location=(-7+14*u,1,6.5); sw.rotation_euler=(Vector((0,0,1))-sw.location).to_track_quat('-Z','Y').to_euler()
a,b=map(int,part.split('/')); os.makedirs(H+f'tk/n{W}',exist_ok=True)
for k in ([int(v) for v in fr.split(',')] if fr!='all' else range(N)):
    p=H+f'tk/n{W}/{k:03d}.jpg'
    if fr=='all' and (k%b!=a or os.path.exists(p)): continue
    t0=time.time(); pose(k); render(p,W,int(W*1.1),SPP); print(k,round(time.time()-t0,1),flush=True)
