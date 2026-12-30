"""Son de la série : python mix.py <vidéo> <musique.wav>. La musique (120 à la minute) tombe sur les coupes, tout le reste est fabriqué ici."""
import numpy as np,wave,sys,subprocess
v,mus=sys.argv[1],sys.argv[2]; R=48000; TAU=2*np.pi; rng=np.random.default_rng(int(v)); D={'1':14.25,'2':14.5,'3':13.75,'4':15,'5':18.5,'6':18.5}[v]; N=int(D*R)
def L(f): w=wave.open(f); return np.frombuffer(w.readframes(w.getnframes()),'<i2').reshape(-1,2).astype(float)/32768
def ton(k): # même vitesse, autre hauteur
    if not k: return L(mus)
    subprocess.run(['ffmpeg','-v','error','-y','-i',mus,'-af',f'asetrate={R*2**(k/12)},aresample={R},atempo={2**(-k/12)}','ton%s.wav'%v],check=True); return L('ton%s.wav'%v)
m=ton({'1':0,'2':3,'3':-3,'4':0,'5':0,'6':0}[v]); X=np.zeros((N,2)); M=np.zeros((N,2)); T=lambda d:np.arange(int(d*R))/R
def put(o,x,at,g=1,fi=.004,fo=.03):
    x=x.copy(); a,b=int(fi*R),int(fo*R); x[:a]*=np.linspace(0,1,a)[:,None]; x[-b:]*=np.linspace(1,0,b)[:,None]; i=int(at*R); n=min(len(x),N-i); o[i:i+n]+=x[:n]*g
sl=lambda a,b:m[int(a*R):int(b*R)]
def fx(x,at,g,p=0):
    if 0<=at<D: put(X,np.stack([x*(1-p),x*(1+p)],1),at,g,.0005,.01)
def tic(f): t=T(.05); return rng.normal(0,1,len(t))*np.exp(-t*420)+.7*np.sin(TAU*f*t)*np.exp(-t*190)+.35*np.sin(TAU*f*2.7*t)*np.exp(-t*260)
met=lambda f,d:sum(np.sin(TAU*f*r*T(d))*np.exp(-T(d)*(6+8*i))/(i+1) for i,r in enumerate((1,2.76,5.4,8.9)))
def boom(d=1.2,f=38,k=3.6): q=T(d); return np.sin(TAU*(f*q+50*(1-np.exp(-q*16))/16))*np.exp(-q*k)
def clack(): t=T(.12); return rng.normal(0,1,len(t))*np.exp(-t*75)
wh=lambda d,at,g=.5,up=1.:fx(np.convolve(rng.normal(0,1,int(d*R)),np.ones(14)/14,'same')*np.sin(np.pi*np.linspace(0,1,int(d*R))**up)**2,at,g)
def slam(at,g=1): fx(boom(),at,1.1*g); fx(clack(),at,.40*g); fx(met(1250,.9),at,.15*g); fx(met(1873,.6),at,.06*g,.4)
def monte(a,b,g=.5): # souffle qui monte vers la coupe
    u=np.linspace(0,1,int((b-a)*R)); w=np.convolve(rng.normal(0,1,len(u)),np.ones(9)/9,'same'); fx(w*u**2.4+.25*np.sin(TAU*np.cumsum(80+320*u**2)/R)*u**1.6,a,g)
def beats(a,b,g):
    for k in range(int(a*4+.999),int(b*4)): fx(tic(4200 if k%2 else 3500),k/4,g,.15 if k%2 else -.15); fx(tic(5200),k/4+.018,g*.45)
if v=='1':
    beats(0,1.2,.6); monte(.35,1.25,.7); slam(1.25,1); put(M,sl(8,16.0),1.25); put(M,sl(12,14.0),9.25); put(M,sl(17,20),11.25,1.15,.004,.3)
    for i in range(9): fx(met(820+170*i,.5),1.30+i*.075,.05,(-.5,.5)[i%2]); fx(tic(2500+260*i),1.30+i*.075,.45,(.5,-.5)[i%2])
    beats(3.0,5.6,.42); monte(6.35,7.25,.75)
    for i in range(6): fx(clack(),6.78+i*.075,.22+.05*i,(-.4,.4)[i%2]); fx(tic(2300-140*i),6.78+i*.075,.6)
    slam(7.25,1); fx(met(880,1.4),7.25,.12); wh(.4,8.05,.7); fx(boom(.4,50,9),8.25,.5); wh(.5,8.95,.22); wh(.5,9.95,.22); monte(10.6,11.25,.4); slam(11.25,.8)
elif v=='2':
    put(M,sl(8,14.0),0); put(M,sl(10,15.5),6.0); put(M,sl(17,20),11.5,1.15,.004,.3); slam(0,.7)
    for i,a in enumerate((1.5,3,4.5)): wh(.36,a-.22,.75); slam(a,.65); fx(met(988+120*i,.7),a,.10)
    monte(5.2,6,.7); slam(6,1)
    for i in range(4): fx(tic(2600+300*i),6+i*.07,.8,(-.5,.5)[i%2]); fx(met(1046*2**(i*3/12),.4),6+i*.07,.06)
    for k in range(9): fx(tic(3300 if k%4 else 2300),6.75+k*.25,.75,(-.5,.5)[k%2])
    wh(.4,8.8,.7); fx(boom(.4,50,9),9,.5); wh(.7,9.95,.22); monte(10.8,11.5,.45); slam(11.5,.8)
elif v=='4':
    put(M,sl(0,1.5),0,.9); put(M,sl(8,15.5),1.5); put(M,sl(12,15),9.0); put(M,sl(17,20),12,1.15,.004,.3); slam(0,.55)
    for a in (.5,1): fx(clack(),a,.5); fx(tic(2600),a,.9); wh(.2,a-.12,.5)
    monte(.7,1.5,.6); slam(1.5,1)
    for a in (3,4.5): wh(.36,a-.22,.75); slam(a,.65); fx(met(1046,.7),a,.10)
    wh(.4,6.3,.7); fx(boom(.4,50,9),6.5,.5); fx(tic(2300),7.62,1.1); fx(met(1318,.8),7.64,.10); monte(8.2,9,.6); slam(9,.9)
    for i,a in enumerate([.75]+[1.25+.125*j for j in range(5)]): fx(met(784*2**(i*2/12),.6),9+a,.12,(-.4,.4)[i%2]); fx(clack(),9+a,.22); fx(tic(2600+200*i),9+a,.7)
    monte(11.2,12,.6); slam(12,.9)
elif v=='5':
    put(M,sl(0,3.5),0,.9); put(M,sl(8,14.5),3.5); put(M,sl(8,13),10); put(M,sl(17,20.5),15,1.15,.004,.3); slam(0,.5)
    for i,a in enumerate((.75,.85,1.0,1.25,1.4,1.6,1.72,1.84,2.05,2.2)): fx(clack(),a,.16+.02*i,(-.4,.4)[i%2]); fx(tic(2300+180*i),a,.8,(.4,-.4)[i%2]) # chaque pièce se pose
    fx(met(1318,1.2),2.22,.14); monte(2.7,3.5,.5); slam(3.5,.9); beats(4,6.2,.22); wh(.4,6.3,.7); fx(boom(.4,50,9),6.5,.5); fx(tic(2300),7.6,1.1); wh(.4,8.15,.6); monte(9.2,10,.5); slam(10,.8)
    for i,a in enumerate((10.5,11.25,12,12.75)): fx(met(784*2**(i*3/12),.9),a,.17,(-.4,.4)[i%2]); fx(clack(),a,.3); fx(boom(.3,60,11),a,.5)
    monte(14.2,15,.6); slam(15,.9)
elif v=='6': # le 10-10 quotidien
    put(M,sl(0,1.5),0,.8); put(M,sl(8,15.6),1.5); put(M,sl(8,13.6),9.0); put(M,sl(17,20.8),14,1.15,.004,.3); slam(0,.35)
    q=0. # les aiguilles filent : un tic de plus en plus serré, puis l'arrêt net
    while q<1.42: fx(tic(3600+900*q),q,.55,.25*np.sin(q*9)); q+=.075-.030*q
    monte(.5,1.5,.6); slam(1.5,1); fx(met(1318,1.3),1.5,.13); wh(.3,2.85,.6)
    q=3.0
    while q<3.95: fx(tic(rng.uniform(2800,5200)),q,.30,rng.uniform(-.8,.8)); q+=.028
    monte(3.2,4,.45); slam(4,.95)
    for i in range(9): fx(met(784*2**(i*2/12),.7),4+i*.03,.045,(i%3-1)*.6)
    wh(.4,5.35,.7); [fx(met(f,.8),5.95+d,.22) for f,d in((1568,0),(2093,.11))]; fx(boom(.25,60,14),5.95,.4); fx(tic(2300),6.6,1.1)
    for k in range(3): fx(tic(3300 if k%2 else 2300),6.9+k*.45,.6)
    fx(clack(),7.95,.8); fx(tic(1900),7.95,1.2); fx(clack(),8.02,.45); wh(.4,8.35,.5); wh(.4,9.0,.6); fx(boom(.5,55,9),9.35,.6); monte(9.4,10,.5); slam(10,.9)
    for i in range(6): fx(met(1046*2**(i*2/12),.6),10+i*.035,.06,(-.5,.5)[i%2])
    n=int(2.5*R); w=np.convolve(rng.normal(0,1,n),np.ones(60)/60,'same')*(.6+1.6*np.convolve(rng.random(n),np.ones(900)/900,'same')); fx(w*np.linspace(.4,1,n),11.5,1.5) # le feu
    for _ in range(90): fx(clack()*rng.uniform(.2,1),11.5+rng.uniform(0,2.4),.10,rng.uniform(-.7,.7))
    for i in range(7): a=11.5+.25*i; fx(met(784*2**([0,2,4,5,7,9,12][i]/12),.8),a,.15,(-.3,.3)[i%2]); fx(boom(.35,60,11),a,.55); fx(tic(2600),a,.6)
    monte(13.2,14,.6); slam(14,.95)
else:
    n=int(4.0*R); t=np.arange(n)/R; gr=rng.normal(0,1,n); gr=gr-np.convolve(gr,np.ones(5)/5,'same'); am=.55+.9*np.convolve(rng.random(n),np.ones(400)/400,'same'); buz=np.sign(np.sin(TAU*118*t))*.10+np.sin(TAU*59*t)*.22 # l'arc du laser
    fx((gr*.30*am+buz)*np.minimum(1,t/.03),0,.42)
    for _ in range(150): fx(tic(rng.uniform(5000,9500)),rng.uniform(0,3.95),rng.uniform(.04,.22),rng.uniform(-.8,.8))
    put(M,sl(0,4.0),0,.9); slam(0,.5); fx(boom(1.4,42,2.5),2.0,.8); monte(3.0,4.0,.55); slam(4.0,1.05); fx(met(1174,1.6),4.0,.12); put(M,sl(8,14.78),4.0); put(M,sl(17,20),10.75,1.15,.004,.3)
    wh(.4,5.8,.7); fx(boom(.4,50,9),6,.5); wh(.8,6.5,.3); fx(met(1568,.9),7.27,.12); fx(tic(2600),7.25,.9); monte(8.3,9,.45); slam(9,.75); monte(10.1,10.75,.45); slam(10.75,.85)
pk=np.abs(X).max(1); h=int(.09*R); d=np.convolve(np.clip(pk/.9,0,1),np.ones(h)/h,'same'); o=M*.62*(1-.35*d)[:,None]+X*.40
if v in'56': # la voix, devant ; la musique s'efface dessous
    import hashlib,re; V=np.zeros(N); C=[l.split('~')[1].strip() for l in open(sys.argv[3],encoding='utf8') if '~' in l]; G=np.zeros(N)
    for c,at in zip(C,{'5':(.35,3.75,6.58,10.2,12.0,15.45),'6':(1.56,3.12,5.72,8.62,11.65,14.45)}[v]):
        raw=subprocess.run(['ffmpeg','-v','error','-i','vx/'+hashlib.md5(c.encode()).hexdigest()[:12]+'.wav','-af','silenceremove=start_periods=1:start_threshold=-45dB,highpass=f=75,acompressor=threshold=-20dB:ratio=3:attack=5:release=90,equalizer=f=3200:t=q:w=1:g=2.5','-ac','1','-ar',str(R),'-f','f32le','-'],capture_output=True,check=True).stdout; x=np.frombuffer(raw,'<f4').astype(float); x=x/np.sqrt(np.mean(x[np.abs(x)>.02]**2))*.17; i=int(at*R); x=x[:N-i]; V[i:i+len(x)]+=x; G[i:i+len(x)]=1; print(round(at+len(x)/R,2),c)
    h=int(.12*R); G=np.convolve(G,np.ones(h)/h,'same'); o=o*(1-.62*G)[:,None]+V[:,None]*1.35
o=np.tanh(o*1.15)/1.15; k=int(.25*R); o[-k:]*=np.linspace(1,0,k)[:,None]
w=wave.open(f'mix{v}.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(R); w.writeframes((np.clip(o,-1,1)*32767).astype('<i2').tobytes())
