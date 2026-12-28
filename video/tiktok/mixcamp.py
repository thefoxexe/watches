"""Son de la pub « T’es de quel côté ? » : mailles qui claquent, tic-tac, silence gêné, puis la musique tombe sur la foule."""
import numpy as np,wave
def L(f): w=wave.open(f); return np.frombuffer(w.readframes(w.getnframes()),'<i2').reshape(-1,2).astype(float)/32768
R=48000; D=20.4; N=int(D*R); C,m=L('C.wav'),L('m.wav'); TAU=2*np.pi; rng=np.random.default_rng(5)
def put(o,x,at,g=1,fi=.008,fo=.02):
    x=x.copy(); a,b=int(fi*R),int(fo*R); x[:a]*=np.linspace(0,1,a)[:,None]; x[-b:]*=np.linspace(1,0,b)[:,None]; i=int(at*R); n=min(len(x),N-i); o[i:i+n]+=x[:n]*g
sl=lambda x,a,b:x[int(a*R):int(b*R)]; T=lambda d:np.arange(int(d*R))/R
V=np.zeros((N,2))
for a,b,at in((0,1.5,.05),(1.70,3.65,1.95),(3.78,6.20,4.10),(6.34,8.92,6.78),(8.98,11.40,9.44),(11.60,15.25,12.05),(18.34,19.75,15.95),(19.84,21.85,17.50)): put(V,sl(C,a,b)*.95,at)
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
fx(clack(),.02,.25); wh(.3,.60,.8)
for i in range(13): fx(met(2100+130*(i%4),.12),.78+i*.036,.10,(-.4,.4)[i%2]); fx(tic(2800),.78+i*.036,.35)
fx(clack(),1.27,.5); fx(boom(.4,55,9),1.27,.7)
for i in range(8): fx(tic(4300 if i%2 else 3500),1.97+i*.115,.55,(-.2,.2)[i%2])
for a in(3.0,4.0): fx(tic(1500),a,1.3); fx(boom(.2,90,18),a,.6)
wh(.55,5.22,1.0); fx(boom(.3,50,12),5.78,.4)
for i in range(15): fx(tic(4300 if i%2 else 3500),6.80+i*.125,.30)
u=np.linspace(0,1,int(.85*R)); fx(np.convolve(rng.normal(0,1,len(u)),np.ones(12)/12,'same')*u**3,8.60,.9)
put(M,sl(m,8.0,16.02),9.45); put(M,sl(m,17,19.95),17.45,1.1,.004,.6); slam(9.45,1.15); slam(17.45,.8)
for i,a in enumerate((13.25,13.52,13.80)): fx(tic(3300+300*i),a,.6)
wh(.4,14.30,.7); fx(met(1318,.9),14.75,.12); wh(.3,15.85,.5); slam(15.95,.45)
env=np.abs(V).max(1); h=int(.12*R); env=np.convolve(env,np.ones(h)/h,'same'); duck=np.convolve(1-.70*np.clip(env/.05,0,1),np.ones(h)/h,'same')
bed=M*.5*duck[:,None]+X*.36*(.45+.55*duck)[:,None]; o=V*1.6+bed; o=np.tanh(o*1.05)/1.05; k=int(.3*R); o[-k:]*=np.linspace(1,0,k)[:,None]
w=wave.open('mix.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(R); w.writeframes((np.clip(o,-1,1)*32767).astype('<i2').tobytes())
g=lambda a,b,x:round(float(20*np.log10(np.sqrt((sl(x,a,b)**2).mean())+1e-9)),1); print('voix/reste',[(g(a,b,V*1.6),g(a,b,bed)) for a,b in((.1,1.4),(2,3.7),(4.2,6.3),(6.9,9.1),(9.6,11.7),(12.1,15.4),(16,17.2),(17.6,19.3))])
