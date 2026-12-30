"""Son du film YouTube : python son.py <musique 120 à la minute, 20 s> (à lancer depuis le dossier de travail, avec v1.mp3 à v7.mp3). Tout sauf la musique et la voix est fabriqué ici."""
import numpy as np,wave,sys,subprocess
R=48000;TAU=2*np.pi;D=131;N=D*R;rng=np.random.default_rng(7);X=np.zeros((N,2));M=np.zeros((N,2));T=lambda d:np.arange(int(d*R))/R
def raw(args): return np.frombuffer(subprocess.run(['ffmpeg','-v','error',*args,'-ar',str(R),'-f','f32le','-'],capture_output=True,check=True).stdout,'<f4').astype(float)
def ton(k,lp=0): f=f'asetrate={R*2**(k/12)},aresample={R},atempo={2**(-k/12)}' if k else 'anull'; return raw(['-i',sys.argv[1],'-af',f'aresample={R},{f}'+(f',lowpass=f={lp}' if lp else ''),'-ac','2']).reshape(-1,2)
def put(o,x,at,g=1,fi=.02,fo=.06):
    x=x.copy();a,b=int(fi*R),int(fo*R);x[:a]*=np.linspace(0,1,a)[:,None];x[-b:]*=np.linspace(1,0,b)[:,None];i=int(at*R);n=min(len(x),N-i);o[i:i+n]+=x[:n]*g
def lit(a,b,k=0,s=(8,16),g=1,lp=0): # la boucle, du plan a au plan b
    m=ton(k,lp)[int(s[0]*R):int(s[1]*R)];L=s[1]-s[0];t=a
    while t<b-.05: d=min(L,b-t);put(M,m[:int(d*R)],t,g,.004,.03);t+=L
def fx(x,at,g,p=0):
    if 0<=at<D: put(X,np.stack([x*(1-p),x*(1+p)],1),at,g,.0005,.01)
def tic(f): t=T(.05);return rng.normal(0,1,len(t))*np.exp(-t*420)+.7*np.sin(TAU*f*t)*np.exp(-t*190)+.35*np.sin(TAU*f*2.7*t)*np.exp(-t*260)
met=lambda f,d:sum(np.sin(TAU*f*r*T(d))*np.exp(-T(d)*(6+8*i))/(i+1) for i,r in enumerate((1,2.76,5.4,8.9)))
def boom(d=1.2,f=38,k=3.6): q=T(d);return np.sin(TAU*(f*q+50*(1-np.exp(-q*16))/16))*np.exp(-q*k)
def clack(): t=T(.12);return rng.normal(0,1,len(t))*np.exp(-t*75)
wh=lambda d,at,g=.5:fx(np.convolve(rng.normal(0,1,int(d*R)),np.ones(14)/14,'same')*np.sin(np.pi*np.linspace(0,1,int(d*R)))**2,at,g)
def slam(at,g=1): fx(boom(),at,1.0*g);fx(clack(),at,.36*g);fx(met(1250,.9),at,.13*g);fx(met(1873,.6),at,.05*g,.4)
def monte(a,b,g=.5): u=np.linspace(0,1,int((b-a)*R));w=np.convolve(rng.normal(0,1,len(u)),np.ones(9)/9,'same');fx(w*u**2.4+.25*np.sin(TAU*np.cumsum(80+320*u**2)/R)*u**1.6,a,g)
def tap(at): fx(tic(2300),at,1.0);fx(boom(.2,70,16),at,.3)
def slide(at): wh(.34,at-.10,.5)
# --- musique, un ton par chapitre
lit(0,9.7,0,(0,8),.8,1400);lit(12.4,23.3,0);lit(23.3,33.6,3,g=.92);lit(33.6,45.3,-2);lit(45.3,49.6,0,(0,8),.8,1600);lit(49.6,62.6,0);lit(62.6,65.6,3);lit(65.6,69,0,(0,8),.8)
lit(69,88.15,-3);lit(88.15,91.3,-3,(0,8),.7,1200);lit(91.3,106.1,0);lit(106.1,117,3);lit(117,122.4,0,(0,8),.9);lit(122.4,128,0);put(M,ton(0)[int(17*R):int(20*R)],128,1.1,.004,.8)
# --- bruitages
for k in range(2,39): fx(tic(4200 if k%2 else 3500),k/4,.34,.15 if k%2 else -.15)
wh(.7,1.55,.6)
for i in range(9): fx(met(820+170*i,.5),1.75+i*.09,.05,(-.5,.5)[i%2]);fx(tic(2500+260*i),1.75+i*.09,.5,(.5,-.5)[i%2]) # la montre s'ouvre
for i in range(6): fx(clack(),9.0+i*.11,.22+.05*i,(-.4,.4)[i%2]);fx(tic(2300-140*i),9.0+i*.11,.6)
monte(8.4,9.7,.6);slam(9.72,.9);monte(11.3,12.4,.6);slam(12.4,1);fx(met(1318,1.6),12.4,.12)
for a,g in ((14.4,.5),(16.45,.4),(23.3,.6),(29.05,.4),(39,.5),(45.3,.6),(49.6,.4),(56.3,.4),(62.6,.8),(65.6,.5),(69,1),(72.6,.5),(76.95,.3),(80.6,.3),(83.9,.3),(91.3,.4),(100.4,.5),(106.1,1),(109.7,.5),(117,.6),(122.4,.9)): wh(.36,a-.22,.6);slam(a,g)
monte(32.9,33.6,.5);slam(33.6,.9);monte(68,69,.6);monte(105.3,106.1,.6);monte(121.4,122.4,.5)
for a in (17,18.6,19.95,25.2,30.35,57.75,79.4,82.1,86.2,93.4): tap(a)
for a in (17.1,18.7,20.05,30.5,74.1,82.35,86.45,87.35,93.6,97.7): slide(a)
for a in (54.45,54.95,55.4,60.35,61.05,61.75): fx(clack(),a,.5);fx(tic(1900),a,.8);wh(.22,a-.08,.35)
for a in (50.0,97.75): [fx(met(f,.8),a+d,.20) for f,d in((1568,0),(2093,.11))]
q=45.8
while q<48.3: fx(tic(3600),q,.45,.2*np.sin(q*9));q+=.25
for k in range(8): fx(tic(3300 if k%2 else 2300),51.6+k*.25,.5)
fx(met(1318,1.2),60.35,.12);fx(boom(.5,55,9),82.42,.8);fx(clack(),82.42,.6);fx(met(620,.6),82.42,.10) # le verrou
for a in (87.35,104.75): [fx(met(f,.9),a+d,.12) for f,d in((1046,0),(1318,.08),(1568,.16))]
n=int(3*R);w=np.convolve(rng.normal(0,1,n),np.ones(60)/60,'same')*(.6+1.6*np.convolve(rng.random(n),np.ones(900)/900,'same'));fx(w*np.linspace(.6,1,n),62.6,1.4);fx(met(1174,1),64.35,.2);fx(boom(.5,55,9),64.35,.9) # le feu
q=0.
while q<2.6: fx(tic(3600),65.7+q,.4,.25*np.sin(q*9));q+=.07+.02*q
n=int(4.0*R);t=np.arange(n)/R;gr=rng.normal(0,1,n);gr-=np.convolve(gr,np.ones(5)/5,'same');am=.55+.9*np.convolve(rng.random(n),np.ones(400)/400,'same');buz=np.sign(np.sin(TAU*118*t))*.10+np.sin(TAU*59*t)*.22;fx((gr*.30*am+buz)*np.minimum(1,t/.03)*np.minimum(1,(4-t)/.1),117.05,.30) # l'arc du laser
for _ in range(90): fx(tic(rng.uniform(5000,9500)),117+rng.uniform(0,2.8),rng.uniform(.04,.2),rng.uniform(-.8,.8))
pk=np.abs(X).max(1);h=int(.09*R);d=np.convolve(np.clip(pk/.9,0,1),np.ones(h)/h,'same');o=M*.60*(1-.35*d)[:,None]+X*.36
# --- la voix devant, la musique s'efface dessous
V=np.zeros(N);G=np.zeros(N)
for f,a,b,at in ((1,0,21.4,1.0),(2,0,9.62,23.5),(5,0,10.9,33.9),(2,9.62,19.8,45.72),(6,0,8.9,56.5),(2,19.8,21.7,65.75),(3,0,30.4,69.2),(7,0,15.5,100.6),(4,0,10.3,117.2)):
    x=raw(['-i',f'v{f}.mp3','-af',f'atrim={a}:{b},asetpts=PTS-STARTPTS,highpass=f=75,acompressor=threshold=-20dB:ratio=3:attack=5:release=90,equalizer=f=3200:t=q:w=1:g=2.5,afade=t=in:d=0.01','-ac','1']);x=x/np.sqrt(np.mean(x[np.abs(x)>.02]**2))*.17;x[-480:]*=np.linspace(1,0,480);i=int(at*R);V[i:i+len(x)]+=x;G[i:i+len(x)]=1
h=int(.15*R);G=np.convolve(G,np.ones(h)/h,'same');o=o*(1-.62*G)[:,None]+V[:,None]*1.35
o=np.tanh(o*1.15)/1.15;k=int(.8*R);o[-k:]*=np.linspace(1,0,k)[:,None]
w=wave.open('mix.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(R);w.writeframes((np.clip(o,-1,1)*32767).astype('<i2').tobytes())
