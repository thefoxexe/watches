"""« Je te quitte » : python rupture.py <sortie> <largeur> <spp> <plan> <all|images> <reste/modulo>. 12 poses par seconde."""
import os,sys,json,time
H=os.path.dirname(os.path.abspath(__file__)); exec(open(H+'/facettes.py',encoding='utf8').read())
out,W,spp,plan,sel,part=sys.argv[1:7]; W,spp=int(W),int(spp); kk,mod=map(int,part.split('/')); FPS=12; os.makedirs(out,exist_ok=True)
VX=json.load(open('bouche.json')); cl=lambda x,a=0,b=1:max(a,min(b,x)); io=lambda x:(lambda y:y*y*(3-2*y))(cl(x)); mix=lambda a,b,u:a+(b-a)*u
def back(x): x=cl(x); return 1+2.7*(x-1)**3+1.7*(x-1)**2
v=lambda k,t:VX[k][int(t*12+.01)] if 0<=int(t*12+.01)<len(VX[k]) else 0
cli=lambda t,p=2.4,o=0:1 if ((t+o)%p)<.09 else 0
def parle(t,base): a=v('w',t); return base+(.55 if base<0 else -.55)*min(1,a*1.3)*(1 if int(t*12)%2 else .45) if a>.12 else base # ses aiguilles battent quand elle parle
def dit(t,repos='plat'): a=v('h',t); return ('rire' if a>.75 else 'parle') if a>.16 and int(t*12)%3 else repos
# position des mains de l'homme, dans son repère (il regarde vers -y)
BAS=lambda s:dict(at=(s*.27,-.04,.86),d=(0,-.1,-1),up=(s,0,0))
UI=lambda f:f if os.path.exists(f) else 1
def deux(z=0): shot((-.20-.03*z,-1.95+.10*z,1.44),(-.34,1,1.36),37+1.5*z,5.6,(-.3,.9,1.3))
def valise_(t): # 0 → 2,1 : elle part, sa valise à la main
    u=cl(t/.72); x=mix(-1.52,-.98,u); tr=io((t-.62)/.25); p=t*17 if u<1 else 0; a=v('w',t)
    montre((x,1.0,1.0),mix(62,14,tr),1,parle(t,-1),(mix(0,.7,tr),mix(0,.6,tr)),0,mix(-4,2*sin(t*9)*a,tr),cli(t,1.7,.35),(-30,mix(30,26+30*a,tr)),p); valise((x-.33,.98,1.0),mix(8,4,tr),mix(-9*abs(sin(t*17)),0,tr)); shot((mix(-.72,-.66,io(t/2)),-.12+.10*t,1.30),(mix(-1.10,-1.0,io(t/1)),1.05,1.27),28,4.0,(-.98,.9,1.25))
def hein(t): # 2,1 → 3,95
    q=t-2.1; a=v('h',t); u=back(q/.3); homme((.34,.78,0),-62,Lh=dict(at=(.22,-.34,mix(.95,1.22,u)),d=(.35,-.9,.35),up=(-.3,.1,1),o=1,pole=(.7,.2,-.9)),Rh=dict(at=(-.22,-.34,mix(.95,1.22,u)),d=(-.35,-.9,.35),up=(.3,.1,1),o=1,pole=(-.7,.2,-.9)),head=(mix(0,7,u)+4*a,0,5*sin(q*6)),bouche=dit(t),look=(-.2,-.6),brow=1.6*u,blink=cli(t,1.5,.9),lean=mix(-2,6,u),montre_=False); montre((-.62,1.02,1.0),70,1,-1); shot((-.66+.05*q,-.32,1.50),(.22,.78,1.53),27,4.5,(.2,.7,1.55))
def trois(t): # 3,95 → 7,75
    q=t-3.95; a=v('w',t); b=io((q-1.75)/.4); montre((-.95,1.0,1.0),mix(20,6,b),1,parle(t,-1),(mix(.8,0,b),mix(.6,-.9,b)),0,mix(3*sin(q*7)*a,-5,b),max(cli(t,2.1,.2),0),(mix(-35-50*a,-16,b),mix(30+20*a,16,b))); valise((-1.30,.99,1.0),6); shot((-.72-.04*q,.02+.045*q,1.27),(-.965,1.05,1.265),30+1.2*q,3.6,(-.95,.9,1.25))
COP=dict(top='#b0452c',bas='#20222e',peau='#9a5f3c',chev='#17100d')
def bar1(t): # 7,75 → 11,3 : au bar
    q=t-7.75; u=back((q-.55)/.45); g=.5+.5*sin(q*5); homme((-.44,.02,0),38,Lh=dict(at=mix(Vector((.27,-.10,.92)),Vector((.05,-.34,1.26)),u),d=mix(Vector((0,-.3,-1)),Vector((-.95,-.05,.30)),u),up=(.05,-1,.1),pole=(.7,0,-1)),head=(0,0,9),bouche='rire' if u>.5 else 'plat',look=(.4,0),brow=1,wat=(.1,-1,.2),blink=cli(t,2,.3)); c=q<2.55
    homme((.46,.05,0),-40,Rh=dict(at=(-.20,-.30,1.08+.03*g),d=(-.3,-.9,.3),up=(.2,.1,1),o=.8,pole=(-.6,.2,-.9)),head=(0,0,-8),bouche='parle' if q<1.9 and int(t*12)%3 else 'plat',look=(-.5,0),brow=.6,blink=cli(t,1.8),montre_=False,**COP); cyl(.045,.14,mat('#f0c060',.3,0,.3),None,(.02,.62,1.15),n=8); shot((.0,-2.05+.12*q,1.50),(0,.1,1.44),33,5.6,(0,0,1.4))
def bar2(t): # 11,3 → 13,5 : il sort son téléphone, elle a tout vu
    q=t-11.3; u=back((q-.12)/.35); mw=[]; homme((-.44,.02,0),38,Lh=dict(at=(.05,-.34,1.26),d=(-.95,-.05,.30),up=(.05,-1,.1),pole=(.7,0,-1)),head=(6,0,4),bouche='plat',look=(.4,-.4),montre_=False,mw=mw,wat=(-.15,-1,.25)); bpy.context.view_layer.update()
    z=mix(1.02,1.34,u); homme((.46,.05,0),-32,Rh=dict(at=(-.10,-.33,z-.02),d=(-.25,-.25,1),up=(-.2,1,.2),o=.3,pole=(-.7,.1,-.9)),head=(13*u,0,-4),bouche='plat',look=(-.3,-1),blink=0,montre_=False,**COP); tel((.24,-.22,z+.12),(-14,0,-36+180),1); M_=Matrix.Translation(mw[0].translation+Vector((0,-.05,.02)))@Matrix.Rotation(rd(8),4,'Z'); montre((0,0,0),0,.56,mix(-.2,-1,io((q-.5)/.3)),(mix(1,-.1,io((q-1.0)/.2)),.3),corps=False,mat_=M_,blink=cli(t,1.3,.5)); p=M_.translation; shot((.03-.05*q,-1.66+.14*q,1.42),(.02-.05*q,.0,1.42),31+2*q,4.0,p)
def attends(t): # 13,5 → 15,1
    q=t-13.5; u=back((q-.05)/.35); w=back((q-.85)/.4); x=-.80-.34*q*(1-io((q-.7)/.3))-.0; montre((max(x,-1.12),1.0,1.0),mix(-58,32,io((q-.62)/.25)),1,-1,(mix(0,.9,io((q-.6)/.2)),.6),pas=t*17 if q<.72 else 0,bras=(-30,34)); valise((max(x,-1.12)+.30,.98,1.0),-6,6*abs(sin(t*17)) if q<.72 else 0)
    homme((.34-.10*u,.78,0),-72,Rh=dict(at=(-.16,mix(-.20,-.40,u),1.20),d=(0,-1,mix(.1,1.2,u*(1-w))),up=(.25,mix(0,1,u*(1-w)),1),o=1-w*.7,pole=(-.4,.3,-.9)),Lh=dict(at=Vector((.24,-.06,.90)).lerp(Vector((.10,-.40,1.34)),w),d=(0,-.25,1) if w>.5 else (0,-.3,-1),up=(0,1,.2),pole=(.6,.2,-.9)),head=(8,0,0),bouche=dit(t),look=(0,-.5),brow=1.3,lean=5*u,blink=cli(t,2,.4),montre_=False); w>.4 and tel((-.14,.57,1.45),(-8,0,68),1); deux(z=q*.5)
def souris(t): # 15,1 → 16,6 : clic
    q=t-15.1; s_=back((q-.72)/.16); montre((-.95,1.0,1.0),4,1,mix(-1,1,cl(s_,0,1.15)),(mix(-.9,0,s_),mix(-.6,.2,s_)),0,mix(-3,5,s_),0,(mix(-20,-128,s_),mix(20,128,s_)),oeil=mix(1,1.08,s_)); valise((-1.30,1.02,1.0),6); w_=.004*sin(q*7); shot((-.93+w_,-.10,1.28+w_),(-.95+w_,1.0,1.255),31,3.4,(-.95,.9,1.25))
def coeurs(t,t0,n,c0=(-.66,.90,1.18),seed=3,pas_=.16):
    r_=random.Random(seed)
    for i in range(n):
        a=t-t0-i*pas_; dx,ph,sz=r_.uniform(-.22,.22),r_.uniform(0,6),r_.uniform(.045,.085)
        if 0<a<2.6: coeur((c0[0]+dx*min(1,a*1.4)+.02*sin(a*5+ph),c0[1]-.10*a,c0[2]+.36*a-.02*a*a),sz*min(1,a*6)*(1-io((a-2.1)/.5)),18*sin(a*4+ph))
POSE=((-.635,1.16,1.155),(-12,0,-8)) # le téléphone, appuyé au mur
def ding(t): # 16,6 → 19,25, puis 20,6 → 21,95
    q=t-16.6; on=q>.62; tr=io((q-1.0)/.28); d=.014*sin(q*60)*(1 if .62<q%.42+.62<.72 and .6<q<2 else 0); montre((-.99,1.0,1.0),mix(-28,42,tr),1,parle(t,mix(-.9,-.3,tr) if q<2.6 else 1),(mix(0,1,tr),mix(0,-.1,tr)),0,mix(-2,5,tr),cli(t,1.6,.2),(mix(-16,-48,tr),mix(14,40,tr))); valise((-1.34,.99,1.0),6); (tel((POSE[0][0]+d,*POSE[0][1:]),POSE[1],UI('ui/tel.jpg') if on else 0)); coeurs(t,17.25,26,pas_=.20); z=io(q/2.5)
    shot((-.66,-.20+.10*z,1.33),(mix(-.86,-.82,z),1.05,1.285),28+1.5*z,4.5,(-.9,.95,1.25))
def passion(t): # 19,25 → 20,6 : il se penche, ravi
    q=t-19.25; homme((.30,.80,0),-58,Rh=dict(at=(-.20,-.36,1.16),d=(-.3,-.9,.4),up=(.3,.1,1),o=1,pole=(-.7,.2,-.9)),head=(9,0,5*sin(q*4)),bouche=dit(t,'rire'),look=(-.2,-.6),brow=1,blink=cli(t,1.6,.3),lean=9,montre_=False); montre((-.62,1.02,1.0),70,1,1); coeurs(t,17.25,26,(-.50,.62,1.08),pas_=.3); shot((-.70+.04*q,-.34,1.50),(.17,.78,1.50),27,4.5,(.15,.7,1.5))
def meme(t): # 21,95 → 26,85
    q=t-21.95; k2=io((t-24.3)/.3); j=max(0,sin((q-.75)*9))*.10*(1 if .75<q<1.8 else 0); a=v('w',t); sq=1-.10*max(0,-sin((q-.75)*9))*(1 if .75<q<1.8 else 0); montre((-.93,.98,1.0),mix(26,10,k2),1,parle(t,1),(mix(.9,.3,k2),mix(.5,.9,k2)),j,mix(4*sin(q*10)*a,-7,k2),cli(t,1.9,.6) if k2<1 else max(0,min(1,(sin(q*3)-.9)*9)),(mix(-120-20*sin(q*12),-62,k2),mix(118+20*sin(q*12),150,k2)),oeil=mix(1.18,1.06,k2),sq=sq); valise((-1.36,1.0,1.0),6); tel(*POSE,UI('ui/tel.jpg')); coeurs(t,21.2,34,pas_=.17,seed=8); shot((-.70,-.20+.05*q,1.42),(-.87,1.05,1.43),28,4.5,(-.9,.95,1.25))
def dix(t): # 26,85 → 30,05 : la ville s'allume
    q=t-26.85; u=back((q-.1)/.45); montre((-.66,.98,1.0),30,1,1,(.9,.9),max(0,sin(q*8))*.04,3*sin(q*8),cli(t,2,.1),(-120-15*sin(q*16),120+15*sin(q*16))); homme((.20,.62,0),-14,Rh=dict(at=mix(Vector((-.24,-.10,.92)),Vector((-.15,-.40,1.27)),u),d=(.15,-.1,1) if u>.4 else (0,-.3,-1),up=(0,1,0),o=.35,pole=(-.7,0,-1)),head=(1,0,3*sin(q*3)),bouche=dit(t,'rire'),look=(0,0),brow=1,blink=cli(t,1.8,.5),montre_=False); u>.4 and tel((-.03,.17,mix(1.0,1.41,u)),(-4,0,-4),UI('ui/logo.jpg')); coeurs(t,25.4,40,(-.1,1.25,1.0),5,.12); shot((-.20,-1.45+.10*q,1.45),(-.07,.7,1.40),32+.8*q,5.6,(.1,.35,1.4))
def cher(t): # 30,05 → 32,05
    q=t-30.05; a=v('w',t); b=v('h',t); montre((-.62,1.0,1.0),42,1,parle(t,.35),(1,.7),0,mix(0,-8,io(q/.3)),(0,.55) if q<1.1 else 0,(-34,44+40*a)); homme((.34,.78,0),-72,Rh=dict(at=(-.16,-.33-.06*b,1.16),d=(0,-1,.18),up=(.25,0,1),o=1,pole=(-.4,.3,-.9)),head=(7,0,3*sin(q*5)),bouche=dit(t,'rire'),look=(0,-.5),brow=1,lean=4,blink=cli(t,1.7,.7),montre_=False); coeurs(t,28.6,14,pas_=.22); deux(z=q*.5)
def moi(t): # 32,05 → 33,6 : pas comme moi
    q=t-32.05; w=io((q-.78)/.1)*(1-io((q-1.15)/.1)); f=cl((q-1.0)/.4); montre((-.95,1.0,1.0),mix(24,2,io((q-.3)/.3)),1,parle(t,1),(0,.1),max(0,sin((q-.95)*9))*.05*(1 if .95<q<1.3 else 0),mix(0,-7,io(q/.4)),(w,0),(mix(-40,-118,io((q-.9)/.2)),mix(70,118,io((q-.9)/.2)))); valise((-1.32-.9*f,.99,1.0+.35*sin(pi*f)*1.0-.9*f*f),6,-160*f); shot((-.74-.02*q,-.06+.04*q,1.29),(-.96,1.05,1.285),29,3.8,(-.95,.9,1.25))
def fin(t): # 33,65 → 36,8 : elle est revenue à son poignet
    q=t-33.65; u=back((q+.25)/.4); mw=[]; homme((.02,.55,0),-10,Lh=dict(at=mix(Vector((.24,-.10,.92)),Vector((.05,-.38,1.22)),u),d=(-.97,-.05,.25) if u>.4 else (0,-.3,-1),up=(.05,-1,.1),pole=(.75,0,-.8)),head=(mix(0,8,io((q-.5)/.3)),0,-2),bouche=dit(t,'rire'),look=(0,-.5),brow=1,montre_=False,mw=mw,wat=(0,-1,.12),blink=cli(t,1.7,.9)); bpy.context.view_layer.update(); montre((0,0,0),0,.52,1,(.1,.3),corps=False,mat_=mw[0],blink=(io((q-1.3)/.1)*(1-io((q-1.65)/.1)),0)); coeurs(t,32.6,30,(.3,1.2,.7),6,.16); shot((-.05,-1.12-.04*q,1.60),(-.02,.5,1.56),32,4,(0,.2,1.3))
PL={'fin':(fin,33.65,36.8),'valise':(valise_,0,2.1),'hein':(hein,2.1,3.95),'trois':(trois,3.95,7.75),'bar1':(bar1,7.75,11.3),'bar2':(bar2,11.3,13.5),'attends':(attends,13.5,15.1),'souris':(souris,15.1,16.6),'ding':(ding,16.6,21.95),'passion':(passion,19.25,20.6),'meme':(meme,21.95,26.85),'dix':(dix,26.85,30.05),'cher':(cher,30.05,32.05),'moi':(moi,32.05,33.65)}
fn,A,B_=PL[plan]; (bar if plan.startswith('bar') else atelier)(); FIX=set(bpy.data.objects.keys())
for k_,m_ in M.items():
    if not isinstance(k_,str) and k_[3]: m_.cycles.emission_sampling='NONE'
r=S.render; r.engine='CYCLES'; c=S.cycles; c.device='CPU'; c.samples=spp; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.use_adaptive_sampling=True; c.adaptive_threshold=.08; c.max_bounces=3; c.diffuse_bounces=2; c.caustics_reflective=c.caustics_refractive=False; c.sample_clamp_indirect=3; c.seed=5
r.resolution_x=W; r.resolution_y=W*16//9; r.image_settings.file_format='JPEG'; r.image_settings.quality=96; S.view_settings.view_transform='Standard'; r.threads_mode='FIXED'; r.threads=int(os.environ.get('TH','1'))
i0,i1=round(A*12),round(B_*12); L=range(i0,i1) if sel=='all' else [round(float(x)*12) for x in sel.split(',')]
for i in L:
    p=f'{out}/{i:04d}.jpg'; t=i/12+.0005
    if sel=='all' and (i%mod!=kk or os.path.exists(p) or (plan=='ding' and 19.25<=t<20.58)): continue
    a=time.time(); [bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o.name not in FIX]; [bpy.data.meshes.remove(d) for d in list(bpy.data.meshes) if not d.users]
    fn(t); bpy.context.view_layer.update(); r.filepath=os.path.abspath(p); bpy.ops.render.render(write_still=True); print('IMG',i,round(time.time()-a,1),flush=True)
