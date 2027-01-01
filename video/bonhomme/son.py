"""Son de la pub : python son.py (dans le dossier de travail, avec v.mp3 la voix et m.mp3 la musique, 112 à la minute, départ à 8,5 s)."""
import numpy as np,wave,subprocess
R=48000;D=27.9;N=int(D*R);TAU=2*np.pi;rng=np.random.default_rng(3);X=np.zeros((N,2));T=lambda d:np.arange(int(d*R))/R
raw=lambda a,c:np.frombuffer(subprocess.run(['ffmpeg','-v','error',*a,'-ar',str(R),'-ac',str(c),'-f','f32le','-'],capture_output=True,check=True).stdout,'<f4').astype(float)
def fx(x,at,g,p=0): i=int(at*R);n=min(len(x),N-i);X[i:i+n]+=np.stack([x[:n]*(1-p),x[:n]*(1+p)],1)*g
def clack(k=75): t=T(.12);return rng.normal(0,1,len(t))*np.exp(-t*k)
def boom(d=.7,f=42,k=6): q=T(d);return np.sin(TAU*(f*q+50*(1-np.exp(-q*16))/16))*np.exp(-q*k)
def pop(f=520): t=T(.13);return np.sin(TAU*(f*t+f*1.6*t*t*3))*np.exp(-t*34)*np.minimum(1,t/.003)
def ding(f): t=T(.9);return sum(np.sin(TAU*f*r*t)*np.exp(-t*(6+8*i))/(i+1) for i,r in enumerate((1,2.76,5.4)))
def pas(): t=T(.09);return np.convolve(rng.normal(0,1,len(t)),np.ones(22)/22,'same')*np.exp(-t*50)
def wh(d): n=int(d*R);return np.convolve(rng.normal(0,1,n),np.ones(12)/12,'same')*np.sin(np.pi*np.linspace(0,1,n))**2
for k in range(5): fx(pas(),.15+k*.526,1.5,.15*(-1)**k)                      # ses pas dans la rue
for a in(.95,2.85,4.75,6.5,8.6): fx(pop(430),a,.16)                           # le poignet se lève
fx(ding(2350),1.5,.05)
for a in(2.75,4.65,6.4): fx(wh(.22),a-.12,.5)
for k in range(44): fx(clack(260),2.8+k*.042+rng.uniform(-.01,.01),.05,rng.uniform(-.6,.6)) if k%7 else None # les claviers
for a in(4.05,6.0,7.45): fx(boom(.9,40,5),a,.9);fx(clack(60),a,.18)            # « rien » tombe
for a in(8.5,13.95,21.4): fx(wh(.3),a-.2,.55);fx(boom(.6),a,.55)
n=int(4.4*R);w=np.convolve(rng.normal(0,1,n),np.ones(5)/5,'same')*(.35+1.3*np.convolve(rng.random(n),np.ones(700)/700,'same'));fx(w*np.minimum(1,np.arange(n)/R/.3)*np.minimum(1,(4.4-np.arange(n)/R)/2.2),9.2,.05) # la salle
fx(clack(120),14.5,.6);fx(clack(90),14.58,.45)                                  # l'appareil photo
for i,a in enumerate((14.25,15.25,15.6,15.95,16.85,18.45,19.45)): fx(pop(560+70*(i%4)),a+.02,.42,(-.3,.3)[i%2])
for f,d in((1568,0),(2093,.10)): fx(ding(f),18.47+d,.07)
for a in(20.1,20.7): fx(pop(760),a,.4)
fx(boom(.9,40,4.5),25.0,.8)
m=raw(['-i','m.mp3'],2).reshape(-1,2);M=np.zeros((N,2));k=min(N,len(m));M[:k]=m[:k];a=int(8.44*R);M[:a]=np.tanh(M[:a]*5.5)*.42
for s,e in((4.05,4.62),(6.0,6.38),(7.45,8.40)): i,j=int(s*R),int(e*R);M[i:j]*=.12   # et la musique s'arrête
V=np.zeros(N);G=np.zeros(N);P=[(.10,2.50,.20),(3.08,4.30,2.76),(4.36,4.98,4.05),(5.20,6.50,4.65),(6.53,6.95,6.0),(7.22,8.15,6.44),(8.20,8.80,7.45),(9.80,11.5,8.58),(11.95,15.3,10.45),(15.52,16.62,13.93),(16.80,18.25,15.15),(18.40,20.84,16.70),(20.90,22.91,19.37),(22.93,26.28,21.52),(26.29,27.87,25.02)]
x=raw(['-i','v.mp3','-af','highpass=f=75,acompressor=threshold=-20dB:ratio=3:attack=5:release=90,equalizer=f=3200:t=q:w=1:g=2.5'],1);x=x/np.sqrt(np.mean(x[np.abs(x)>.02]**2))*.18
for s,e,at in P: y=x[int(s*R):int(e*R)].copy();q=int(.012*R);y[:q]*=np.linspace(0,1,q);y[-q:]*=np.linspace(1,0,q);i=int(at*R);y=y[:N-i];V[i:i+len(y)]+=y;G[i:i+len(y)]=1
h=int(.16*R);G=np.convolve(G,np.ones(h)/h,'same');o=M*.62*(1-.58*G)[:,None]+X*.42+V[:,None]*1.35
o=np.tanh(o*1.1)/1.1;k=int(.5*R);o[-k:]*=np.linspace(1,0,k)[:,None]
w=wave.open('mix.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(R);w.writeframes((np.clip(o,-1,1)*32767).astype('<i2').tobytes())
