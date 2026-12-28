"""Son de la pub « Le nouveau réseau social » : la musique tombe tout de suite, la voix suit l’app."""
import numpy as np,wave
def L(f): w=wave.open(f); return np.frombuffer(w.readframes(w.getnframes()),'<i2').reshape(-1,2).astype(float)/32768
R=48000; D=16.4; N=int(D*R); C,m=L('v1.wav'),L('m.wav'); TAU=2*np.pi; rng=np.random.default_rng(5)
def put(o,x,at,g=1,fi=.008,fo=.02):
    x=x.copy(); a,b=int(fi*R),int(fo*R); x[:a]*=np.linspace(0,1,a)[:,None]; x[-b:]*=np.linspace(1,0,b)[:,None]; i=int(at*R); n=min(len(x),N-i); o[i:i+n]+=x[:n]*g
sl=lambda x,a,b:x[int(a*R):int(b*R)]; T=lambda d:np.arange(int(d*R))/R
V=np.zeros((N,2))
for a,b,at in((8.30,10.70,2.52),(10.78,14.56,5.00),(14.66,16.32,8.88),(16.54,18.4,13.36)): put(V,sl(C,a,b)*.95,at)
X=np.zeros((N,2)); M=np.zeros((N,2))
def fx(x,at,g,p=0):
    if at>=0: put(X,np.stack([x*(1-p),x*(1+p)],1),at,g,.0005,.01)
def tic(f): t=T(.05); return rng.normal(0,1,len(t))*np.exp(-t*420)+.7*np.sin(TAU*f*t)*np.exp(-t*190)
met=lambda f,d:sum(np.sin(TAU*f*r*T(d))*np.exp(-T(d)*(7+8*i))/(i+1) for i,r in enumerate((1,2.76,5.4,8.9)))
def boom(d=1.,f=38,k=4): q=T(d); return np.sin(TAU*(f*q+46*(1-np.exp(-q*16))/16))*np.exp(-q*k)
def clack(): t=T(.12); return rng.normal(0,1,len(t))*np.exp(-t*75)
def whirl(a,b,r0,r1): # cliquetis de plus en plus serré, plus un souffle qui monte
    t=a; i=0
    while t<b:
        x=(t-a)/(b-a); fx(tic(3000+1800*x),t,.10+.13*x,(-.3,.3)[i%2]); t+=1/(r0+(r1-r0)*x); i+=1
    u=np.linspace(0,1,int((b-a)*R)); w=np.convolve(rng.normal(0,1,len(u)),np.ones(10)/10,'same'); fx(w*u**2.2+.25*np.sin(TAU*np.cumsum(90+260*u**2)/R)*u**1.6,a,.55)
def slam(at,g=1): fx(boom(),at,1.0*g); fx(clack(),at,.42*g); fx(met(1250,.9),at,.16*g); fx(met(1873,.6),at,.07*g,.4)
wh=lambda d,at,g=.5:fx(np.convolve(rng.normal(0,1,int(d*R)),np.ones(14)/14,'same')*np.sin(np.pi*np.linspace(0,1,int(d*R)))**2,at,g)
wh(.45,.0,.7); fx(boom(.6,48,7),.10,.7)
for a in(1.0,2.0): wh(.35,a-.45,.35)
for a in(2.5,5.05,8.92): wh(.34,a-.17,.7); fx(boom(.3,52,12),a,.45)
fx(tic(2600),3.38,1.0); fx(clack(),3.56,1.1); fx(tic(3400),3.63,.7) # déclencheur
fx(tic(2600),4.22,.8); fx(met(1318,.6),4.25,.10); fx(met(1976,.5),4.32,.07)
for i,a in enumerate((7.3,7.65,8.05)): fx(tic(3000+350*i),a,.7); fx(met(900+150*i,.2),a,.05)
fx(tic(2600),9.68,1.0); fx(met(1568,.7),9.97,.10); fx(met(2093,.6),10.07,.09)
put(M,sl(m,8.0,16.02),.03); put(M,sl(m,8.0,13.36),8.03,1,.004,.05); put(M,sl(m,17,19.95),13.35,1.1,.004,.6); slam(10.75,.7); slam(13.35,1.0)
env=np.abs(V).max(1); h=int(.12*R); env=np.convolve(env,np.ones(h)/h,'same'); duck=np.convolve(1-.70*np.clip(env/.05,0,1),np.ones(h)/h,'same')
bed=M*.5*duck[:,None]+X*.36*(.45+.55*duck)[:,None]; o=V*1.6+bed; o=np.tanh(o*1.05)/1.05; k=int(.3*R); o[-k:]*=np.linspace(1,0,k)[:,None]
w=wave.open('mix.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(R); w.writeframes((np.clip(o,-1,1)*32767).astype('<i2').tobytes())
g=lambda a,b,x:round(float(20*np.log10(np.sqrt((sl(x,a,b)**2).mean())+1e-9)),1); print('voix/reste',[(g(a,b,V*1.6),g(a,b,bed)) for a,b in((2.7,4.6),(5.1,6),(7,8.6),(9,10.2),(13.5,14.8))])
