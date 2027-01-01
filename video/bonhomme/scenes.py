# Les décors et le jeu. Chaque scène rend (pose(t), durée).
EXPO={'rue':.25,'bureau':.2,'resto':.35,'canape':.35,'club':.45,'fond':.3,'bande':.3}
LOGO=H+'/../../public/marque/10-10-or.png'
def rue():
    world((.45,.62,.95),0,.75); sun((52,8,-32),4.6,(1,.80,.58)); rnd=random.Random(4)
    box((60,80,.2),mat('#8b8f97',.9),None,(0,20,-.1),0); box((4.2,80,.12),mat('#d9d2c6',.9),None,(0,20,.03),.02)
    for i in range(14): box((4.1,.03,.01),mat('#b8b0a2',.9),None,(0,-8+i*2.2,.093),0)
    P=['#e8b08a','#f0d9a8','#9fc4c0','#d98f7a','#c9d3e6','#e9e2d3']
    for sd in(-1,1):
        y=-4
        for i in range(8):
            w=rnd.uniform(3,4.6); h=rnd.uniform(4.5,9); x=sd*(4.0+rnd.uniform(0,.5)); c=P[(i*2+(sd>0))%6]; box((3.2,w,h),mat(c,.85),None,(x+sd*1.2,y+w/2,h/2),.08)
            for z in range(1,int(h/1.5)):
                for q in range(2): box((.08,.8,.9),mat('#3d4f63',.15,0,0,1),None,(x-sd*.42,y+w*(.28+.44*q),.5+z*1.5),.03); box((.14,.95,.07),mat('#fbf7ee',.7),None,(x-sd*.44,y+w*(.28+.44*q),.0+z*1.5),.02)
            box((1.0,w*.8,.08),mat(('#b5372f','#1f5a46','#123a7a')[i%3],.8),None,(x-sd*.75,y+w/2,1.75),.03,(0,rd(sd*16),0)); box((.06,w*.7,1.3),mat('#ffd9a0',.3,0,.7),None,(x-sd*.42,y+w/2,.75),.02); y+=w+.15
        for i in range(5): t=i*4.4+1+(sd>0)*1.6; box((.14,.14,1.1),mat('#6b4a33',.9),None,(sd*1.85,t,.6),.04); [box(z,mat(g,.9),None,(sd*1.85+l[0],t+l[1],l[2]),.16) for z,l,g in(((.95,.95,.8),(0,0,1.45),'#5f8f4e'),((.7,.7,.6),(.05,.05,2.0),'#6fa257'))]
    h=Toon(**HERO); n=[folk(0,wat=False),folk(6,wat=False),folk(2,wat=False),folk(5,wat=False)]; [phone(x) for x in n]; W0=[(-1.05,3.4,0,-.9),(1.15,6.2,0,-.8),(-1.45,-.5,180,1.0),(1.45,.9,180,.95)]
    def pose(t):
        y=1.5-1.55*t; u=back((t-.85)/.5); h.walk(t+.1); place(h,0,y); 
        if u>0: h.show(u,8); h.r(h.head,8*u,0,10*u)
        h.face('joie' if t>1.0 else 'rire',(.2*u,-.75*u),.7*u+.1,0,blink(t,1.9,.4))
        for (x,yy,a,v),q in zip(W0,n): q.walk(t*.9+x,1.8,26); q.phone(); q.r(q.head,20); q.face('plat',(0,-.9)); place(q,x,yy+v*t*1.0,a)
        z=io((t-.7)/1.5); shot((mix(-.75,.30,z),y-mix(3.9,1.75,z),mix(.75,1.42,z)),(mix(0,.06,z),y,mix(1.12,1.36,z)),mix(26,38,z),mix(-3,0,z),2.0)
    return pose,2.75
def piece(mur,sol,lam=True):
    world((1,.94,.86),0,.25); box((9,9,.2),mat(sol,.6),None,(0,0,-.1),0); box((9,.2,5),mat(mur,.9),None,(0,2.6,2.5),0); [box((.2,9,5),mat(mur,.9),None,(x*3.4,0,2.5),0) for x in(-1,1)]; box((9,.06,.14),mat('#f6f1e7',.7),None,(0,2.48,.07),.02)
def bureau():
    piece('#c9d3dc','#a9a296'); area((-2.6,-1.5,4.2),(0,.5,1),2,2,260,(1,.97,.92)); area((2.9,-2.5,3),(0,0,1),1.5,1.5,110,(.75,.86,1))
    for x in(-1.5,1.5): box((1.9,.05,1.5),mat('#eaf4ff',.3,0,1.6),None,(x,2.49,2.2),.02); box((2.05,.08,.07),mat('#f6f1e7'),None,(x,2.46,1.42),.02); box((.06,.08,1.5),mat('#f6f1e7'),None,(x,2.46,2.2),.02)
    box((3.1,1.1,.09),mat('#c98f5a',.45,0,0,.4),None,(0,-.15,.86),.03); [box((.09,.09,.84),mat('#2a2a2c',.4),None,(x,y,.42),.02) for x in(-1.4,1.4) for y in(-.55,.25)]
    h=Toon(**HERO); a=folk(6,wat=False); b=folk(4,wat=False); place(h,0,.72,0); place(a,-1.12,.62,18); place(b,1.12,.62,-18)
    for q,x in((a,-.95),(b,.95)): L=em(None,(x,-.02,.92)); L.rotation_euler=(0,0,rd(-16*x)); box((.52,.36,.03),mat('#b9bcc2',.3,.8),L,(0,0,0),.012); box((.52,.03,.36),mat('#b9bcc2',.3,.8),L,(0,-.20,.19),.012,(rd(16),0,0)); q.hip.location.z=.6
    box((.14,.14,.16),mat('#f4f1ea',.4),None,(.35,-.35,.985),.04); box((.5,.34,.02),mat('#fdfbf6',.8),None,(-.15,-.42,.915),.005,(0,0,.2))
    def pose(t):
        h.rest(); u=back((t-.05)/.42); h.show(u,10); g=cl((t-1.05)/.35); h.r(h.head,mix(4,16,g),0,mix(-16 if t<.6 else 16,0,g)); h.face('joie' if t<.75 else 'plat' if t<1.1 else 'triste',(-.8 if t<.6 else .8*(1-g),-.3*g),.6*(1-g)-.3*g,-14*g,blink(t,1.3,.5)); h.r(h.arm[0],mix(-82,-60,g)*u,0,10*u)
        for i,q in enumerate((a,b)): q.rest(); [(q.r(q.arm[j],-46),q.r(q.elb[j],-40+14*sin(t*38+j*3+i),(1,-1)[j]*12)) for j in(0,1)]; q.r(q.head,14); q.face('plat',(0,-.9),0,0,blink(t,1.7,i))
        shot((.10-.05*t,-3.35+.28*t,1.72),(0,.3,1.26),30,0,3.2,(0,.6,1.4))
    return pose,1.95
def resto():
    piece('#7a3b2e','#5a3a28'); world((.5,.3,.2),0,.15); area((0,-.2,3.4),(0,0,.9),.5,.5,110,(1,.68,.38)); area((-2.4,-2.6,2.6),(0,0,1),1.4,1.4,120,(1,.80,.60)); area((2.6,-1.6,2.2),(0,.3,1.1),1,1,60,(.55,.68,1))
    for x in(-1.9,0,1.9): box((1.1,.05,.8),mat('#2b1a14',.5),None,(x,2.48,2.35),.02); box((.96,.06,.66),mat(('#d9a441','#9fc4c0','#e9dcc3')[int(x)%3],.8),None,(x,2.46,2.35),.02)
    for x in(-1.1,1.1): cyl(.02,1.5,mat('#1a1513'),None,(x,.9,3.2),bev=0); ball((.16,.16,.16),mat('#ffcf8a',.3,0,9),None,(x,.9,2.45))
    cyl(.62,.07,mat('#f4efe4',.6),None,(0,0,.86),n=64); cyl(.07,.84,mat('#222222',.4),None,(0,0,.42)); [cyl(.19,.025,mat('#ffffff',.25,0,0,1),None,(x,-.10,.91)) for x in(-.33,.33)]; [cyl(.05,.18,mat('#c9413a',.08,0,0,1),None,(x,.22,.99)) for x in(-.14,.14)]; cyl(.03,.12,mat('#fff3d6',.5,0,2),None,(0,0,.96)); ball((.014,.014,.035),mat('#ffb545',.3,0,40),None,(0,0,1.05))
    h=Toon(**HERO); a=folk(1,wat=False); place(h,-.84,.30,14); place(a,.84,.30,-30); phone(a); w=mat('#2b1a14',.45)
    for x in(-.84,.84): box((.62,.56,.09),w,None,(x,.30,.47),.04); box((.60,.08,.80),w,None,(x*1.03,.66,.90),.05); [box((.07,.07,.44),w,None,(x+u,.30+v,.22),.02) for u in(-.25,.25) for v in(-.2,.2)]
    def pose(t):
        for q in(h,a): q.rest(); q.sit()
        u=back((t-.05)/.42); g=cl((t-.95)/.35); h.r(h.arm[0],mix(-82,-58,g)*u,0,18*u); h.r(h.elb[0],0,70*u); h.r(h.head,18*g,0,mix(14,-10,g)); h.face('joie' if t<.7 else 'plat' if t<1 else 'triste',(.7*(1-g),-.4*g),.6*(1-g)-.3*g,-14*g,blink(t,1.3,.2))
        a.phone(); a.r(a.elb[1],-74+2*sin(t*20),-14); a.r(a.head,18,0,4); a.face('rire',(0,-.9),.1,0,blink(t,1.5,.9)); shot((-.10+.08*t,-3.0+.24*t,1.62),(0,.05,1.20),29,0,2.8,(-.8,0,1.3))
    return pose,1.8
def canape():
    piece('#2f3a4a','#4a3a30'); world((.3,.36,.6),0,.16); tv=area((0,-3.4,1.2),(0,.6,1),2.2,1.2,150,(.50,.66,1)); area((2.7,1.2,2.6),(.4,.4,.9),.7,.7,120,(1,.62,.32)); area((-2.4,-2,3),(0,.4,1),1.2,1.2,40,(1,.85,.7))
    c=mat('#8a5a3c',.7); box((3.5,.95,.42),c,None,(0,.72,.30),.10); box((3.5,.34,.85),c,None,(0,1.20,.72),.13); [box((.34,1.0,.66),c,None,(x*1.72,.72,.42),.12) for x in(-1,1)]; [box((1.02,.80,.18),mat('#9a6848',.75),None,(x*1.03,.66,.55),.08) for x in(-1,0,1)]
    cyl(.03,1.7,mat('#1a1513'),None,(2.35,1.5,.85),bev=0); cyl(.26,.34,mat('#ffd9a0',.6,0,3.5),None,(2.35,1.5,1.85)); box((1.2,.05,.9),mat('#e9dcc3',.8),None,(-1.2,2.47,2.4),.02); box((1.2,.05,.9),mat('#c98f5a',.8),None,(.6,2.47,2.4),.02)
    h=Toon(**HERO); F=[(folk(2,wat=False),-1.16),(folk(0,wat=False),.06),(folk(5,wat=False),1.20)]; [place(q,x,.52,0,.06) for q,x in F]; place(h,-.56,-.55,-150)
    def pose(t):
        h.rest(); u=back((t-.02)/.42); g=cl((t-.95)/.4); place(h,mix(-.56,-.50,g),-.62,mix(28,0,eo((t-.75)/.35))); h.show(u*(1-.75*g),8); h.r(h.tor,10*g); h.r(h.head,26*g); h.face('joie' if t<.6 else 'plat' if t<.95 else 'triste',(.6*(1-g),-.8*g),.5*(1-g)-.4*g,-18*g,blink(t,1.6,.3)); tv.data.energy=150+60*sin(t*17)*sin(t*7)
        for i,(q,x) in enumerate(F): q.rest(); q.sit(); q.hip.location.z=.66; [(q.r(q.arm[j],-30),q.r(q.elb[j],-52,(1,-1)[j]*14)) for j in(0,1)]; q.r(q.head,2,0,(-6,0,6)[i]*-1+3*sin(t*2+i)); q.face(('rire','oh','rire')[i],((.25,0,-.25)[i],-.1),.1,0,blink(t,1.9,i*.6))
        shot((.18-.04*t,-3.5+.30*t,1.55),(-.05,.2,1.12),30,0,3.0,(-.5,-.5,1.3))
    return pose,2.1
def salle(): # le club : chaud, doré
    world((1,.72,.45),0,.22); box((14,14,.2),mat('#3a2417',.35,0,0,.5),None,(0,2,-.1),0); box((16,.2,14),mat('#1c1512',.7),None,(0,5.2,7),0)
    for i in range(15): box((.08,.10,14),mat('#2c201a',.6),None,(-7+i,5.08,7),.02)
    area((-3.5,-3.5,5),(0,1,1),2.4,2.4,620,(1,.84,.62)); area((3.8,-1,4.2),(0,1.5,1),1.8,1.8,360,(1,.70,.40)); area((0,4.6,5.2),(0,1,1),5,.6,300,(1,.66,.34)); 
    return img(LOGO,3.5,3.5*bpy.data.images.load(LOGO).size[1]/bpy.data.images.load(LOGO).size[0],None,(0,5.05,3.30),(pi/2,0,0),1.3)
def club():
    salle(); h=Toon(**HERO); G=[(-.95,1.2,10),(.95,1.25,-10),(-1.75,2.1,14),(1.8,2.0,-14),(-.55,2.5,4),(.62,2.6,-4),(-2.5,3.2,16),(2.5,3.1,-16)]; Q=[folk(i,big=1.05) for i in range(8)]; 
    def pose(t):
        h.rest(); u=back((t-.05)/.35); place(h,0,0,mix(150,0,eo(t/.35))); h.show(u,6); j=abs(sin((t-1.0)*pi*2.1)) if t>1.0 else 0; h.root.location.z=.10*j; h.face('oh' if t<.55 else 'joie',(-.5 if t<.45 else 0,.1),.9,0,blink(t,2.4,.2),1.08)
        for i,(q,(x,y,a)) in enumerate(zip(Q,G)):
            q.rest(); d=.10+.07*(i%5); s=eo((t-d)/.25); place(q,x,y,mix(a*6+70*(-1)**i,a*.8,s)); up=back((t-.75-.09*(i%6))/.35); w=sin(t*9+i*1.7); q.show(up*1.0,26+5*w*up); jj=abs(sin(t*pi*1.9+i)) if t>1.3 else 0; q.root.location.z=.09*jj
            q.face('oh' if t<.8+.05*i else 'joie',(-x*.35,-.15*(t<1)),1.1*s,0,blink(t,2.1,i*.37),1+.16*s*(t<1.1))
            if up>.9: q.r(q.arm[1],-150-16*w if i%2 else 0,0,0)
        z=io((t-1.2)/2.4); shot((mix(.32,0,z),mix(-2.5,-4.6,z),mix(1.35,1.60,z)),(0,mix(.6,1.6,z),mix(1.35,1.95,z)),mix(30,27,z),0,3.2,(0,.3,1.3))
    return pose,5.6
def fond(): # devant un fond uni, pour les écrans de l'appli : il se prend en photo, lit, tape, est ravi
    world((1,.80,.58),0,.35); box((20,.2,14),mat('#221812',.8),None,(0,4,4),0); box((20,12,.2),mat('#221812',.5),None,(0,0,-.1),0); area((-2.6,-3,4),(0,0,1.2),1.8,1.8,330,(1,.88,.70)); area((2.8,.8,3),(0,0,1.2),1,2.4,260,(1,.62,.30)); area((-2.2,2,2.6),(0,0,1.2),.8,2,120,(.6,.75,1))
    h=Toon(**HERO); ph=phone(h,1,2.5)
    def pose(t): # 0-1,2 photo ; 1,2-2,6 réactions ; 2,6-5,2 il tape et apprend ; 5,2-7,4 il écrit
        h.rest(); h.phone(); w=sin(t*26)
        if t<1.2: u=back(t/.3); h.show(u,2); h.r(h.arm[1],-66*u,0,-14*u); h.r(h.elb[1],-20*u,-44*u); h.r(h.head,14*u,0,6); h.face('rire' if t<.7 else 'joie',(.2,-.7),.4,0,1 if .55<t<.66 else 0)
        elif t<2.6: v=eo((t-1.2)/.3); h.r(h.head,8,0,-4+3*sin(t*5)); h.face('oh' if t<1.5 else 'joie',(-.2,-.5 if t<1.45 else .1),1*v,0,blink(t,1.7),1.12); h.r(h.arm[0],-26*v,-8*v); h.r(h.elb[0],-60*v)
        elif t<5.2:
            v=t-2.6
            if v<1.1: h.r(h.arm[0],-34); h.r(h.elb[0],-78+3*w,16); h.r(h.head,18); h.face('plat',(0,-.9),.3,10,blink(t,1.5))
            else: b=back((v-1.1)/.3); h.r(h.head,-4,0,5); h.face('oh' if v<1.45 else 'rire',(.1,.4),1.1*b,0,0,1.1); h.r(h.arm[0],-60*b,0,-10); h.r(h.elb[0],-95*b,10)
        else: h.r(h.arm[0],-34); h.r(h.elb[0],-76+4*w,16); h.r(h.head,15,0,4*sin(t*3)); h.face('rire' if int(t*2)%3 else 'joie',(0,-.8),.3,0,blink(t,1.9))
        h.root.location.z=.02*abs(sin(t*3)); shot((.05*sin(t),-3.55,1.42),(0,0,2.20),31,0,3.5,(0,-.2,1.4))
    return pose,7.5
def bande(): # la bande avance vers nous
    salle(); h=Toon(**HERO); G=[(0,0),(-.86,.35),(.86,.35),(-1.62,1.0),(1.62,1.0),(-.45,1.5),(.50,1.55)]; Q=[h]+[folk(i,big=1.05) for i in(1,0,3,2,7,4)]
    def pose(t):
        for i,(q,(x,y)) in enumerate(zip(Q,G)):
            q.rest(); q.walk(t+i*.13,1.9,26); yy=2.6-.95*t+y; place(q,x,yy,-x*4); u=back((t-.7-.11*i)/.4); 
            if u>0: q.show(u,12)
            q.face('joie' if (t+i*.3)%2.2>.6 else 'rire',(-x*.15,0),.5,0,blink(t,2.2,i*.31))
        y=2.6-.95*t; shot((.25*sin(t*.5),y-3.3+.10*t,.95),(0,y+.3,1.38),28,0,2.6,(0,y,1.3))
    return pose,4.25
SC=dict(rue=rue,bureau=bureau,resto=resto,canape=canape,club=club,fond=fond,bande=bande)
