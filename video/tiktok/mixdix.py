"""Son de la pub « 10 h 10 » : une voix, aiguilles qui filent, arrêts nets, puis la musique tombe sur le nom."""
import numpy as np,wave
def L(f): w=wave.open(f); return np.frombuffer(w.readframes(w.getnframes()),'<i2').reshape(-1,2).astype(float)/32768
R=48000; D=21.8; N=int(D*R); A,C,m=L('A.wav'),L('C.wav'),L('m.wav'); TAU=2*np.pi; rng=np.random.default_rng(5)
def put(o,x,at,g=1,fi=.008,fo=.02):
    x=x.copy(); a,b=int(fi*R),int(fo*R); x[:a]*=np.linspace(0,1,a)[:,None]; x[-b:]*=np.linspace(1,0,b)[:,None]; i=int(at*R); n=min(len(x),N-i); o[i:i+n]+=x[:n]*g
sl=lambda x,a,b:x[int(a*R):int(b*R)]; T=lambda d:np.arange(int(d*R))/R
V=np.zeros((N,2))
for a,b,at in((0,1.46,.10),(1.56,2.90,1.70),(3.12,3.86,3.07),(3.99,5.05,3.93),(5.25,5.90,5.03),(6.05,7.50,5.81),(10.92,12.08,7.34),(16.98,17.75,8.75),(17.90,18.80,9.85),(30.26,30.76,11.05),(30.78,32.30,11.55)): put(V,sl(A,a,b),at)
put(V,sl(A,32.36,33.34),13.22)
for a,b,at in((11.62,12.60,14.28),(12.70,13.66,15.30),(15.28,18.18,16.32),(19.84,21.85,19.30)): put(V,sl(C,a,b)*.95,at)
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
for a,b in((.0,2.07),(3.12,3.97),(5.07,6.37)): whirl(a,b,14,34)
for a in(2.09,4.0,6.39): slam(a)
for i in range(7): fx(clack(),7.35+i*.1786,.30); fx(boom(.3,60,11),7.35+i*.1786,.55); fx(tic(3600),7.35+i*.1786,.3)
for t in np.arange(2.6,13.1,.25):
    if not any(a<=t<=b for a,b in((3.05,4.4),(5,6.8),(7.2,8.7))): fx(tic(4200 if round(t*4)%2 else 3500),t,.16)
u=np.linspace(0,1,int(.72*R)); fx(np.sin(TAU*np.cumsum(180+500*u)/R)*np.sin(np.pi*u)*.5,9.25,.16); fx(met(1046,1.4),9.95,.12); fx(met(1318,1.4),10.05,.10)
u=np.linspace(0,1,int(2.0*R)); fx(np.convolve(rng.normal(0,1,len(u)),np.ones(16)/16,'same')*u**3+.4*np.sin(TAU*np.cumsum(50+70*u)/R)*u**2,11.2,.65)
put(M,sl(m,0,2.0),8.6,.35,.3,.5); put(M,sl(m,8.0,14.03),13.22); put(M,sl(m,17,19.4),19.24,1.1,.004,.5)
slam(13.20,1.15); slam(19.24,.8)
for a in(14.22,15.22,16.22,16.97,17.72): u=np.linspace(0,1,int(.32*R)); fx(np.convolve(rng.normal(0,1,len(u)),np.ones(14)/14,'same')*np.sin(np.pi*u)**2,a-.05,.4)
for i in range(3): fx(tic(3300+300*i),15.30+i*.27,.5)
env=np.abs(V).max(1); h=int(.12*R); env=np.convolve(env,np.ones(h)/h,'same'); duck=np.convolve(1-.70*np.clip(env/.05,0,1),np.ones(h)/h,'same')
bed=M*.5*duck[:,None]+X*.36*(.45+.55*duck)[:,None]; o=V*1.6+bed; o=np.tanh(o*1.05)/1.05; k=int(.3*R); o[-k:]*=np.linspace(1,0,k)[:,None]
w=wave.open('mix.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(R); w.writeframes((np.clip(o,-1,1)*32767).astype('<i2').tobytes())
g=lambda a,b,x:round(float(20*np.log10(np.sqrt((sl(x,a,b)**2).mean())+1e-9)),1); print('voix/reste',[(g(a,b,V*1.6),g(a,b,bed)) for a,b in((.1,1.5),(2.1,2.9),(4,4.9),(6.4,7.1),(7.4,8.4),(9.9,10.7),(11.6,13),(13.3,14.1),(14.3,15.2),(15.4,16.2),(16.4,19.1),(19.4,21.2))])
