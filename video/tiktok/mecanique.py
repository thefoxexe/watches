"""Mouvement automatique qui fonctionne (architecture d'un grand classique : masse centrale, deux inverseurs rouges, pont de balancier traversant, spiral bleu) : barillet, train de rouages, échappement à ancre suisse, balancier à 2 Hz (4 battements par seconde = tempo 120).
python mecanique.py <sortie> <largeur> <échantillons> <images|all> <reste/modulo>"""
import sys,os,math,time; H=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,H+'/../longs/3d')
from base import *; import base; from appli import aiguilles,groupe; from montres import spirale,rubis
from mathutils import Vector
out,W,SPP,fr,part=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4],sys.argv[5]; N=600; FPS=30
s=reset(); m=M(); rad=math.radians; m_=.22
P=lambda c,r,a:(c[0]+r*math.cos(a),c[1]+r*math.sin(a))
def ang(a,b): return math.atan2(b[1]-a[1],b[0]-a[0])
# --- roues : profil de dent (fraction du pas, hauteur en modules), pied → pointe → pied
PR=((-.5,-1.2),(-.30,-1.2),(-.25,0),(-.17,.62),(-.06,1.0),(.06,1.0),(.17,.62),(.25,0),(.30,-1.2),(.499,-1.2))
def contour(z,mod=m_):
    r=z*mod/2; return [((r+h*mod)*math.cos((i+f)*TAU/z),(r+h*mod)*math.sin((i+f)*TAU/z)) for i in range(z) for f,h in PR]
def roue(z,c,z0,h,mt,bras=5,mod=m_,parent=None,plein=False):
    p=parent or empty('axe',(*c,0)); r=z*mod/2; q=contour(z,mod); n=len(q)
    if plein: prism('pignon',q,z0,z0+h,mt,hole=circ(r*.35,n),parent=p,smooth=30); return p
    ri=r-1.2*mod-max(.55,r*.10); prism('jante',q,z0,z0+h,mt,hole=circ(ri,n),parent=p,smooth=30,bevel=.03,seg=1)
    for b in range(bras):
        a=b*TAU/bras; w0,w1=r*.055+.12,r*.035+.10; cc=lambda x,y:(x*math.cos(a)-y*math.sin(a),x*math.sin(a)+y*math.cos(a)); prism('bras',[cc(r*.12,-w0),cc(ri+.12,-w1),cc(ri+.12,w1),cc(r*.12,w0)],z0+.03,z0+h-.03,mt,parent=p,bevel=.05,seg=2)
    prism('moyeu',circ(r*.17,64),z0-.02,z0+h+.08,mt,hole=circ(.25,64),parent=p,bevel=.05,seg=2); return p
# --- implantation : distances d'axes exactes
zB,z1,z2,z3,p1,p2,p3,pe=112,72,64,60,16,16,16,15; d=lambda a,b:(a+b)*m_/2
C1=(0,0); CB=P(C1,d(zB,p1),rad(218)); C2=P(C1,d(z1,p2),rad(62)); C3=P(C2,d(z2,p3),rad(-2)); CE=P(C3,d(z3,pe),rad(-86)); Re=4.; DP=Re/math.cos(rad(30)); vb=rad(-112); CP=P(CE,DP,vb); Ll,rp=5.6,1.05; CQ=P(CP,Ll+rp,vb)
L0,L1,LB=0,1.5,-1.7; ax=lambda c,z0,z1,r=.22:lathe('arbre',[(0,z1),(r*.7,z1),(r,z1-.1),(r,z0)],m['acier'],24)
def arbre(par,z0,z1): o=ax((0,0),z0,z1); o.parent=par
B=roue(zB,CB,LB,.7,m['orb'],6); lathe('tambour',[(0,LB+1.25),(8.6,LB+1.25),(9,LB+1.1),(9,LB+.6)],brushed('tamb',srgb('#c9a25a'),.24,radial=True,amt=.08),128,parent=B); prism('rochet',contour(40,.36),LB+1.3,LB+1.75,m['acierb'],hole=circ(1.2,400),parent=B,smooth=30); lathe('visb',[(0,LB+2.5),(1.5,LB+2.5),(1.7,LB+2.3),(1.7,LB+1.7)],m['bleui'],48,parent=B); box('fb',0,0,3.0,.34,LB+2.5,LB+2.51,m['noir'],parent=B)
A1=roue(z1,C1,L0,.5,m['orb'],5); roue(p1,C1,LB,1.5,m['acier'],plein=True,parent=A1); arbre(A1,LB,3.4)
A2=roue(z2,C2,L1,.5,m['orb'],5); roue(p2,C2,L0-.1,1.2,m['acier'],plein=True,parent=A2); arbre(A2,-1.6,3.2)
A3=roue(z3,C3,L0,.5,m['orb'],5); roue(p3,C3,L1-.4,1.2,m['acier'],plein=True,parent=A3); arbre(A3,-1.6,3.2)
AE=empty('echap',(*CE,0)); roue(pe,CE,L0-.1,1.2,m['acier'],plein=True,parent=AE); arbre(AE,-1.6,3.2)
# --- roue d'ancre : 15 dents en talon ; tourne dans le sens horaire (sg=-1)
def ancre_roue():
    q=[]; dd=((.0,.76),(.16,.74),(.34,.76),(.52,.80),(.66,.90),(.72,.985),(.90,1.0),(.96,.955),(.90,.86),(.93,.78))   # fraction du pas, rayon ; la pointe est à .90
    for i in range(15):
        for f,r in dd: a=-(i+f-.90)*TAU/15; q.append((Re*r*math.cos(a),Re*r*math.sin(a)))
    n=len(q); ho=[(Re*.66*math.cos(-(i/10-.9)*TAU/15),Re*.66*math.sin(-(i/10-.9)*TAU/15)) for i in range(n)]
    prism('jante',q,L1,L1+.42,m['acierb'],hole=ho,parent=AE,smooth=30,bevel=.03,seg=1)
    for b in range(5): box('bras',*pol2(Re*.40,b*TAU/5),Re*.62,.36,L1+.03,L1+.39,m['acierb'],rot=b*TAU/5,parent=AE,bevel=.05)
    prism('moy',circ(.8,48),L1-.02,L1+.55,m['acier'],hole=circ(.2,48),parent=AE,bevel=.06)
pol2=lambda r,a:(r*math.cos(a),r*math.sin(a)); ancre_roue()
# --- ancre : repère local, +x vers le balancier
F=empty('ancre',(*CP,0)); ro=mat('rubisp',srgb('#c4103a'),0,.05,**{'Transmission Weight':.35,'Coat Weight':1.})
z0,z1_=L1-.02,L1+.44; q=Re*math.tan(rad(30))
prism('baguette',[(-.5,-.62),(.5,-.62),(1.4,-.30),(Ll-1.6,-.24),(Ll-.9,-.62),(Ll+.35,-.80),(Ll+.42,-.46),(Ll-.25,-.30),(Ll-.25,.30),(Ll+.42,.46),(Ll+.35,.80),(Ll-.9,.62),(Ll-1.6,.24),(1.4,.30),(.5,.62),(-.5,.62)],z0,z1_,m['acier'],parent=F,bevel=.05,seg=2)
for sg in(1,-1):
    e=(-DP+Re*math.cos(rad(30)),sg*Re*math.sin(rad(30))); u=(math.cos(sg*rad(30)),math.sin(sg*rad(30))); v=(-u[1],u[0])   # contact, axe radial de la roue, travers
    Q=lambda a,b:(e[0]+u[0]*a+v[0]*b,e[1]+u[1]*a+v[1]*b)
    prism('levee',[Q(-.02,-.24),Q(-.02,.24),Q(1.5,.24),Q(1.5,-.24)],z0-.12,z1_+.12,ro,parent=F,bevel=.03,seg=2)
    k=Q(.62,0); g=Q(1.62,0); o=[(g[0]+u[0]*.0+v[0]*.62*sg,g[1]+v[1]*.62*sg),(k[0]+v[0]*.62*sg,k[1]+v[1]*.62*sg),(k[0]-v[0]*.46*sg,k[1]-v[1]*.46*sg),(-.45,sg*.35),(.55,sg*.55),(.3,sg*1.0)]; prism('bras',o if sg>0 else o[::-1],z0,z1_,m['acier'],parent=F,bevel=.05,seg=2)
arbre(F,-1.6,3.2)
# --- balancier, plateau, cheville, spiral
BL=empty('bal',(*CQ,0)); zb=3.3; Rb=7.9
prism('serge',circ(Rb),zb,zb+.75,m['or_'],hole=circ(Rb*.88),parent=BL,bevel=.1); [box('bb',0,0,Rb*1.80,.62,zb+.14,zb+.58,m['or_'],rot=a,parent=BL,bevel=.1) for a in(0,math.pi/2)]
for i in range(4):   # écrous de réglage, à l'intérieur de la serge
    a=(i+.5)*TAU/4; k=.62 if i%2 else .82; x,y=pol2(Rb*.80,a); q=[(x+k*(1 if j%2 else .72)*math.cos(j*TAU/16),y+k*(1 if j%2 else .72)*math.sin(j*TAU/16)) for j in range(16)]; prism('ecrou',q,zb+.05,zb+.72,m['or_'],parent=BL,bevel=.06); box('tige',*pol2(Rb*.86,a),1.2,.2,zb+.28,zb+.48,m['or_'],rot=a,parent=BL)
lathe('plateau',[(0,L1+1.0),(rp+.45,L1+1.0),(rp+.5,L1+.92),(rp+.5,L1+.7),(0,L1+.7)],m['acier'],64,parent=BL); prism('cheville',circ(.24,24,rp*math.cos(vb+math.pi),rp*math.sin(vb+math.pi)),L1-.05,L1+.8,ro,parent=BL); arbre(BL,-1.6,5.6)
SP=[]
def spiral(par,k):   # le spiral respire : trois états mélangés par clés de forme
    n=11*60; V=[];Fc=[]
    def pts(k):
        r=[]
        for i in range(n+1):
            u=i/n; a=u*11*TAU+k*(1-u); rr=.75+(4.3-.75)*u*(1+.0*k); b=(1+.035*k*u*(1-u)*4)
            r+=[((rr*b+dd)*math.cos(a),(rr*b+dd)*math.sin(a),zz) for dd,zz in((0,0),(.07,0),(.07,.34),(0,.34))]
        return r
    for i in range(n): Fc+=[(4*i+a,4*i+(a+1)%4,4*i+4+(a+1)%4,4*i+4+a) for a in range(4)]
    o=add('spiral',pts(0),Fc,m['bleui'],par,smooth=40); o.shape_key_add(name='b'); return o,pts
S0,SPT=spiral(empty('sp',(*CQ,4.45)),0)
KS=[S0.shape_key_add(name=f'k{i}') for i in range(8)]; AMP=rad(150); KA=[-AMP+i*2*AMP/7 for i in range(8)]
for kb,a in zip(KS,KA): kb.data.foreach_set('co',[c for p in SPT(a) for c in p])
# --- platine perlée, ponts, inverseurs, masse
R=25.5; rh=srgb('#c6c4c0')
def decor(nom,col,rough,genre):
    k=mat(nom,col,1,rough); t=k.node_tree; N_=t.nodes.new; L=t.links.new; b=t.nodes['Principled BSDF']; tc=N_('ShaderNodeTexCoord'); bp=N_('ShaderNodeBump'); bp.inputs['Distance'].default_value=.02
    if genre=='perle':
        v=N_('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value=.85; v.inputs['Randomness'].default_value=.12; L(tc.outputs['Object'],v.inputs['Vector']); mu=N_('ShaderNodeMath'); mu.operation='MULTIPLY'; mu.inputs[1].default_value=48; L(v.outputs['Distance'],mu.inputs[0]); si=N_('ShaderNodeMath'); si.operation='SINE'; L(mu.outputs[0],si.inputs[0]); L(si.outputs[0],bp.inputs['Height']); bp.inputs['Strength'].default_value=.32
        mr=N_('ShaderNodeMapRange'); mr.inputs['From Max'].default_value=.6; mr.inputs['To Min'].default_value=rough-.10; mr.inputs['To Max'].default_value=rough+.12; L(v.outputs['Distance'],mr.inputs[0]); L(mr.outputs[0],b.inputs['Roughness'])
    else:   # côtes circulaires : bandes concentriques, chacune brossée dans l'autre sens
        sx=N_('ShaderNodeVectorMath'); sx.operation='LENGTH'; mp=N_('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1,1,0); L(tc.outputs['Object'],mp.inputs[0]); L(mp.outputs[0],sx.inputs[0]); mu=N_('ShaderNodeMath'); mu.operation='MULTIPLY'; mu.inputs[1].default_value=genre; L(sx.outputs['Value'],mu.inputs[0]); fr=N_('ShaderNodeMath'); fr.operation='FRACT'; L(mu.outputs[0],fr.inputs[0]); L(fr.outputs[0],bp.inputs['Height']); bp.inputs['Strength'].default_value=.5; bp.inputs['Distance'].default_value=.10
        no=N_('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=26; L(sx.outputs['Value'],no.inputs['Vector']) ; mr=N_('ShaderNodeMapRange'); mr.inputs['To Min'].default_value=rough-.10; mr.inputs['To Max'].default_value=rough+.14; L(no.outputs[0],mr.inputs[0]); L(mr.outputs[0],b.inputs['Roughness'])
    L(bp.outputs[0],b.inputs['Normal']); return k
perle=decor('perle',srgb('#a9a7a3'),.30,'perle'); cotes=decor('cotes',rh,.24,.42); cotes2=decor('cotes2',rh,.22,.30)
rouge=mat('rouge',srgb('#a3122c'),1,.24,**{'Coat Weight':.4})
prism('platine',circ(R),-4.2,-3.4,perle,hole=circ(.01),smooth=30); prism('bordp',circ(R+.02),-3.4,-1.2,m['acierb'],hole=circ(R-1.1),smooth=30,bevel=.1)
prism('boite',circ(R+4.6),-6,6.0,m['acierb'],hole=circ(R+.7),bevel=.5); prism('boite2',circ(R+.75),-6,-1.6,m['acier'],hole=circ(R+.05))
PONTS=[]
def niveau(n,dz): g=empty(n,(0,0,0)); PONTS.append((g,dz)); return g
def forme(pts,z0,z1,mt,par,trous=(),bev=.14):
    """Pont découpé : courbe 2D remplie, percée, à bords anglés polis."""
    cu=D.curves.new('pont','CURVE'); cu.dimensions='2D'; cu.fill_mode='BOTH'; cu.extrude=(z1-z0)/2-bev; cu.bevel_depth=bev; cu.bevel_resolution=2; cu.offset=-bev
    for q in [pts,*trous]:
        sp=cu.splines.new('POLY'); sp.points.add(len(q)-1); sp.use_cyclic_u=True
        for p_,(x,y) in zip(sp.points,q): p_.co=(x,y,0,1)
    o=D.objects.new('pont',cu); bpy.context.collection.objects.link(o); o.location=(0,0,(z0+z1)/2); o.parent=par; cu.materials.append(mt); return o
def chaton(c,z,par,r=.62,or_=True):
    a=lathe('bague',[(0,z+.02),(r*1.75,z+.02),(r*1.9,z+.08),(r*2.0,z)],m['or_'] if or_ else m['acier'],64,parent=par); a.location=(*c,0); b=lathe('rubis',[(r*.28,z-.05),(r*.9,z+.20),(r*1.35,z+.10),(r*1.45,z+.02)],m['rubis'],64,parent=par); b.location=(*c,0); d_=lathe('piv',[(0,z+.12),(r*.24,z+.10),(r*.24,z-.4)],m['acier'],24,parent=par); d_.location=(*c,0)
def visp(c,z,par,rt=0,r=1.0):
    a=lathe('v',[(0,z+.30),(r*.9,z+.30),(r,z+.20),(r,z-.1)],m['acier'],48,parent=par); a.location=(*c,0); box('vf',*c,r*1.7,.2,z+.30,z+.306,m['noir'],rot=rt,parent=par); q=lathe('noyure',[(r*1.0,z+.01),(r*1.32,z+.012)],m['noir'],48,parent=par); q.location=(*c,0)
import itertools
def bord(a0,a1,r,n=70): return [pol2(r,rad(a0+(a1-a0)*i/n)) for i in range(n+1)]
def creux(c,r,a0,a1,n=50): return [P(c,r,rad(a0+(a1-a0)*i/n)) for i in range(n+1)]
aq=math.degrees(math.atan2(CQ[1],CQ[0])); 
# pont de rouage + barillet : tout le mouvement, sauf la fenêtre du balancier et de l'échappement
G1=niveau('g1',1.)
def coupe_cercle(R0,c,r):   # angles où le bord du mouvement croise la fenêtre
    d_=math.hypot(*c); x=math.degrees(math.acos((d_*d_+R0*R0-r*r)/(2*d_*R0))); y=math.degrees(math.acos((d_*d_+r*r-R0*R0)/(2*d_*r))); return x,y
def plaque(R0,c,r):
    b_=math.degrees(math.atan2(c[1],c[0])); x,y=coupe_cercle(R0,c,r); return bord(b_+x,b_+360-x,R0,150)+creux(c,r,b_+180+y,b_+180-y,90)   # bord extérieur puis creux intérieur
fen=mid=None
mid=lambda a,b,u=.5:(a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u)
f1=mid(CQ,CE,.22); zg=3.0
forme(plaque(R-1.3,f1,11.3),zg-.55,zg+.45,cotes,G1,[circ(1.0,48,*C2),circ(1.0,48,*C3)],.12)
for c in(C2,C3): chaton(c,zg+.42,G1,.62)
barreE=[P(CE,1.7,a) for a in [rad(95+x*170/20) for x in range(21)]]; w=pol2(R-1.5,rad(5)); A_=ang(CE,w)
forme([P(CE,1.75,A_+math.pi/2+math.pi*i/20) for i in range(21)]+[P(w,1.75,A_-math.pi/2),P(w,1.75,A_+math.pi/2)],zg-.5,zg+.3,cotes,G1); chaton(CE,zg+.28,G1,.5); visp(P(w,-2.2,A_),zg+.28,G1,.8)
chaton(CB,zg+.42,G1,.95); 
for a in(60,118,165,250): visp(pol2(R-3.4,rad(a)),zg+.42,G1,rad(a)*1.7)
# pont de balancier traversant, deux grosses vis et leurs écrous de hauteur
G2=niveau('g2',1.9); per=rad(aq)+math.pi/2; La=11.6; zq=5.25
E1,E2=P(CQ,La,per),P(CQ,-La,per)
def os_(a,b,w0,w1):
    A=ang(a,b); L=math.dist(a,b); f=lambda x,y:(a[0]+x*math.cos(A)-y*math.sin(A),a[1]+x*math.sin(A)+y*math.cos(A)); n=24; up=[(L*i/n, w1+(w0-w1)*abs(2*i/n-1)**2.6 + .75*math.exp(-((i/n-.5)/.09)**2)) for i in range(n+1)]
    return [f(x,-y) for x,y in up]+[f(L+w0*math.cos(t_),w0*math.sin(t_)) for t_ in [-math.pi/2+math.pi*i/14 for i in range(1,14)]]+[f(x,y) for x,y in up[::-1]]+[f(-w0*math.cos(t_),w0*math.sin(t_)) for t_ in [math.pi/2-math.pi*i/14 for i in range(1,14)]]
forme(os_(E1,E2,2.0,1.35),zq,zq+.9,cotes2,G2,bev=.16); chaton(CQ,zq+.88,G2,.95)
for e_ in(E1,E2): visp(e_,zq+.88,G2,.5,1.25); lathe('ecrouh',[(1.9,-3.4),(1.9,zq)],m['acierb'],40,parent=G2).location=(*e_,0)
# pont d'automatique : les deux inverseurs rouges, bien visibles
G3=niveau('g3',3.); za=4.7; I1,I2=pol2(9.6,rad(128)),pol2(9.6,rad(182)); rI=4.35
au=[P((0,0),4.6,rad(a)) for a in range(215,215+180,6)]
q=[]
for a in range(0,360,3):
    x=max([0]+[c0*math.cos(rad(a)-an)+math.sqrt(max(0,rr*rr-(c0*math.sin(rad(a)-an))**2)) if rr*rr>(c0*math.sin(rad(a)-an))**2 and (math.cos(rad(a)-an)>0 or c0<rr) else 0 for c0,an,rr in((0,0,5.2),(9.6,rad(128),6.1),(9.6,rad(182),6.1),(16.2,rad(155),4.4),(12,rad(75),3.2),(8,rad(100),5.5),(8,rad(155),7.6),(9,rad(232),3.2))]); q.append(pol2(x,rad(a)))
q=[tuple(sum(q[(i+j)%120][k] for j in(-2,-1,0,1,2))/5 for k in(0,1)) for i in range(120)]
forme(q,za-.5,za+.55,cotes2,G3,[circ(rI+.28,72,*I1),circ(rI+.28,72,*I2)],.15)
INV=[]
for c in(I1,I2):
    p=empty('inv',(*c,0),G3); mo=.30; roue(int(2*rI/mo),(0,0),za-.35,.62,rouge,5,mo,parent=p); lathe('cv',[(0,za+.75),(1.2,za+.75),(1.35,za+.62),(1.35,za+.2)],m['acier'],48,parent=p); INV.append(p); chaton(c,za+.76,G3,.5,False)
for a,rr in((75,12.9),(155,17.6),(232,9.6)): visp(pol2(rr,rad(a)),za+.52,G3,a)
# masse oscillante : demi-lune, jante lourde, sur roulement central
G4=niveau('g4',5.2); MA=empty('masse',(0,0,0),G4); zm=6.6; Rm=R-.5
def arc(r,a0,a1,n=90): return [pol2(r,rad(a0+(a1-a0)*i/n)) for i in range(n+1)]
forme(arc(Rm-3.8,-86,86)+arc(3.0,120,240,30),zm,zm+.7,cotes2,MA,[arc(15.6,-52,52,50)+arc(9.4,44,-44,40)],.12)
forme(arc(Rm,-90,90)+arc(Rm-4.2,90,-90),zm-.9,zm+1.15,decor('jante',rh,.20,1.6),MA,bev=.2)
forme(arc(Rm-4.15,-88,88)+arc(Rm-4.75,88,-88),zm-.2,zm+.95,m['or_'],MA,bev=.08)
lathe('moy',[(0,zm+1.3),(1.5,zm+1.3),(1.7,zm+1.15),(1.7,zm+1.0),(2.7,zm+1.0),(3.0,zm+.8),(3.0,zm-.6)],m['acier'],96,parent=MA); lathe('moyr',[(1.7,zm+1.02),(1.95,zm+1.08),(2.3,zm+1.02)],m['rubis'],64,parent=MA); box('mf',0,0,2.5,.3,zm+1.3,zm+1.31,m['noir'],parent=MA)
gr=mat('grave',srgb('#050505'),0,.9,**{'Specular IOR Level':.05})
def cercle(txt,r_,a0,sz,z):
    st=sz*.80/r_
    for i,ch in enumerate(txt): a=a0+(i-(len(txt)-1)/2)*st; text(ch,*pol2(r_,a),z,sz,gr,'jost',rot=a+math.pi/2,parent=MA)
cercle('10-10',Rm-2.0,0,2.5,zm+1.185); cercle('31 RUBIS',Rm-2.0,-.62,1.7,zm+1.185); cercle('AUTOMATIQUE',Rm-2.0,.68,1.7,zm+1.185)
base.ROOT=None
# --- marche : tout est calculé à partir du balancier
def etat(t):
    th=AMP*math.sin(TAU*2*t); lim=rad(5.2); f=max(-lim,min(lim,-th*rp/Ll))
    k=math.floor(t*4+.5); x=(t*4+.5-k)-.5; u=max(0,min(1,(x+.05)/.11)); e=(k-1+u*u*(3-2*u))*rad(12)   # une demi-dent par battement
    return th,f,e
g1=ang(CE,CP)
# à l'arrêt, une pointe repose sur le flanc de la levée d'entrée (côté +30° dans le sens horaire)
half=.24/Re; phase=g1+rad(30)+half
def meche(aA,zA,cA,cB,zB_): al=ang(cA,cB); return al+math.pi+math.pi/zB_-(aA-al)*zA/zB_
def pose(t):
    th,f,e=etat(t); r={}; aE=phase-e
    a3p=ang(CE,C3); a3=(a3p+math.pi+math.pi/z3-(aE-a3p)*pe/z3); a2=meche(a3,p3,C3,C2,z2); a1=meche(a2,p2,C2,C1,z1); aB=meche(a1,p1,C1,CB,zB)
    return th,vb+f,aE,a3,a2,a1,aB
for o,_ in((AE,0),(F,0),(BL,0)): pass
fine=[i/4 for i in range(0,(N+2)*4+1)]
def anime(o,vals):
    o.rotation_euler=(0,0,0); o.keyframe_insert('rotation_euler',index=2,frame=0); fc=[c for c in curves(o)][0]; n=len(vals)-1; fc.keyframe_points.add(n); fc.keyframe_points.foreach_set('co',[v for i,x in zip(fine,vals) for v in(i,x)]); fc.keyframe_points.foreach_set('interpolation',[1]*(n+1)); fc.update()
T=[pose(i/FPS) for i in fine]
# chaque pignon est solidaire de sa roue : on décale le pignon pour que les deux engrènements soient justes en même temps
def cale(par,zp_,cote_roue,cp,cw):   # dent du pignon en face d'un creux de la roue menante
    pass
for j,o in enumerate((BL,F,AE,A3,A2,A1,B)): anime(o,[x[j] for x in T])
for i,kb in enumerate(KS):
    vals=[]
    for x in T: p=(x[0]+AMP)/(2*AMP)*7; vals.append(max(0,1-abs(p-i)))
    kb.value=0; kb.keyframe_insert('value',frame=0); ad=S0.data.shape_keys.animation_data.action; fc=[c for l in ad.layers for st in l.strips for bb in st.channelbags for c in bb.fcurves if f'"k{i}"' in c.data_path][0]; fc.keyframe_points.add(len(vals)-1); fc.keyframe_points.foreach_set('co',[v for q,y in zip(fine,vals) for v in(q,y)]); fc.keyframe_points.foreach_set('interpolation',[1]*len(vals)); fc.update()
def S_(x): x=max(0,min(1,x)); return x*x*x*(x*(6*x-15)+10)
T0,T1=float(os.environ.get('OUVRE','3.0')),float(os.environ.get('FERME','15.2'))
def ouvert(t,j):   # la masse part la première et revient la dernière
    d_=(3-j)*.16; return S_((t-T0-d_)/1.15)-S_((t-T1-(j*.16))/1.0)
def masse(t): return rad(-62)+rad(112)*math.exp(-t*.24)*math.cos(TAU*.36*t+.2)
for j,(g,dz) in enumerate(PONTS):
    for i in range(N+2):
        o_=ouvert(i/FPS,j); dx,dy,dh=((-16,74,30),(62,-22,30),(-64,30,34),(10,84,44))[j]; g.location=(o_**1.6*dx,o_**1.6*dy,o_**.8*dh); g.keyframe_insert('location',frame=i)
for i in range(N+2):
    t_=i/FPS; a=masse(t_)+(rad(332)*S_((t_-T1-.2)/2.2)); MA.rotation_euler=(0,0,a); MA.keyframe_insert('rotation_euler',frame=i)
    for k,p in enumerate(INV): p.rotation_euler=(0,0,(-1 if k else 1)*a*1.9); p.keyframe_insert('rotation_euler',frame=i)
# --- lumière, caméra
studio(s); c,t=camera(s,85); c.data.sensor_fit='HORIZONTAL'; c.data.dof.aperture_fstop=.35
# (seconde, azimut, élévation, distance, cible, ouverture)
KEYS=[(0,16,56,84,(2,-3,5),.45),(1.9,4,64,70,(3,-4,5),.42),(3.3,-6,62,76,(5,-4,4),.4),(5.0,-14,56,60,(*mid(C2,CE,.6),1.6),.22),(8.3,-20,54,50,(*mid(C3,CE,.5),1.4),.17),(11.5,-4,56,54,(*mid(CE,CQ,.45),1.8),.18),(14.9,10,60,68,(*mid(C1,CQ,.5),2.),.25),(17.1,2,78,150,(0,-13,4),1.2),(20.1,0,83,146,(0,-13,4),1.2)]
if os.environ.get('GROS'): KEYS=[(0,0,80,44,(*mid(CE,CQ,.38),2),6.),(20.1,0,80,44,(*mid(CE,CQ,.38),2),6.)]
if os.environ.get('GROS'): [setattr(o,'hide_render',True) for o in D.objects if o.name.split('.')[0] in('barre','bague','chaton','rubis','v','vf')]
def cam(tt):
    ks=KEYS; i=max(0,min(len(ks)-2,sum(k[0]<=tt for k in ks)-1)); a,b=ks[i],ks[i+1]; u=(tt-a[0])/(b[0]-a[0]); fl=lambda k:[k[1],k[2],math.log(k[3]),*k[4],math.log(k[5])]
    def tan(j):
        if j in(0,len(ks)-1): return [0]*7
        p,q=ks[j-1],ks[j+1]; return [(y-x)/(q[0]-p[0]) for x,y in zip(fl(p),fl(q))]
    h=b[0]-a[0]; ta,tb=tan(i),tan(i+1); return [ (2*u**3-3*u*u+1)*x+(u**3-2*u*u+u)*h*p+(-2*u**3+3*u*u)*y+(u**3-u*u)*h*q for x,y,p,q in zip(fl(a),fl(b),ta,tb)]
for i in range(N+2):
    az,el,ld,x,y,z,lf=cam(i/FPS); dd=math.exp(ld); a,e=rad(az),rad(el); c.location=(x+dd*math.cos(e)*math.sin(a),y-dd*math.cos(e)*math.cos(a),z+dd*math.sin(e)); t.location=(x,y,z); c.data.dof.aperture_fstop=math.exp(lf); c.keyframe_insert('location',frame=i); t.keyframe_insert('location',frame=i); c.data.dof.keyframe_insert('aperture_fstop',frame=i)
s.render.use_motion_blur=True; s.render.motion_blur_shutter=.5; s.cycles.samples=SPP; s.render.threads_mode='FIXED'; s.render.threads=int(os.environ.get('TH',2))
s.render.resolution_x,s.render.resolution_y=W,W*16//9; os.makedirs(out,exist_ok=True); i0,k0=map(int,part.split('/'))
L=[int(x) for x in fr.split(',')] if fr!='all' else [f for f in range(i0,N,k0) if (216<=f<456)==(W<600)]
for f in L:
    p=f'{out}/{f:04d}.jpg'
    if fr=='all' and os.path.exists(p): continue
    t0=time.time(); s.frame_set(f); s.render.filepath=p; bpy.ops.render.render(write_still=True); print('IMG',f,round(time.time()-t0,1),flush=True)
