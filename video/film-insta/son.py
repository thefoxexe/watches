"""Son du film « Tes potes s'en fichent » : python son.py, dans le dossier de travail (v2.mp3, v3.mp3 la voix ; mus.mp3)."""
import numpy as np,wave,subprocess
R=48000;D=21.5;N=int(D*R);TAU=2*np.pi;rng=np.random.default_rng(3);X=np.zeros((N,2));V=np.zeros(N);G=np.zeros(N);M=np.zeros((N,2));T=lambda d:np.arange(int(d*R))/R
raw=lambda f,c:np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ar',str(R),'-ac',str(c),'-f','f32le','-'],capture_output=True,check=True).stdout,'<f4').astype(float).reshape(-1,c)
def fx(x,at,g,p=0): i=int(at*R);n=min(len(x),N-i);X[i:i+n]+=np.stack([x[:n]*(1-p),x[:n]*(1+p)],1)*g
def bruit(d,k,l=1): t=T(d);return np.convolve(rng.normal(0,1,len(t)),np.ones(l)/l**.5,'same')*np.exp(-t*k)
def bulle(f): t=T(.16);return np.sin(TAU*(f*t+f*.9*t*t))*np.exp(-t*30)*np.minimum(1,t/.003)
def ding(f,d=1.2): t=T(d);return sum(np.sin(TAU*f*r*t)*np.exp(-t*(5+8*i))/(i+1) for i,r in enumerate((1,2.01,3.98)))*np.minimum(1,t/.002)
n=int(4.95*R);w=np.convolve(rng.normal(0,1,n),np.ones(22)/22,'same');q=np.arange(n)/R;fx(w*(.7+.3*np.sin(q*2.3))*np.minimum(1,q/.2)*np.minimum(1,(4.95-q)/.25),0,.05) # le bar
for a,f in((.9,2600),(2.2,3100),(3.9,2300)): fx(ding(f,.5),a,.02,rng.uniform(-.7,.7))
for a in np.arange(5.0,10.3,.2): fx(bruit(.012,500),a,.05+.03*(a>8),-.2 if int(a*5+.5)%2 else .2)  # le mouvement de la montre
fx(bruit(.04,110),10.38,.55);fx(bruit(.06,80),10.45,.35)                                             # la photo
fx(bulle(900),10.86,.14);fx(ding(1760),10.88,.07)
for a in(12.0,12.6,13.2): fx(bulle(620),a,.30);fx(ding(1568,.6),a,.03)
raws={k:raw(k+'.mp3',1)[:,0] for k in('v2','v3')}
for k,a,b,at in(('v2',.14,2.56,.12),('v2',2.903,4.16,2.983),('v3',.20,2.4,5.2),('v2',4.247,6.44,14.447),('v2',6.427,9.84,17.447)):
    x=raws[k][int(a*R):int(b*R)].copy();h=int(.012*R);x[:h]*=np.linspace(0,1,h);x[-h:]*=np.linspace(1,0,h);x*=.13/np.sqrt(np.mean(x[np.abs(x)>.01]**2));i=int(at*R);V[i:i+len(x)]+=x[:N-i];G[i:i+len(x)]=1
m=raw('mus.mp3',2);h=int(.012*R);OFF=1.2;c=int(16.8*R);r=int(14.4*R);p1=m[int(OFF*R):c+h].copy();p2=m[r:].copy();f=np.linspace(0,1,h)[:,None]   # une mesure répétée, pour finir sur l'accord
p1[-h:]*=1-f;p2[:h]*=f;u=np.zeros((len(p1)+len(p2)-h,2));u[:len(p1)]+=p1;u[len(p1)-h:]+=p2;n=min(N,len(u));M[:n]=u[:n]
q=np.arange(N)/R;M*=np.where(q<10.5,1.5,1)[:,None]
h=int(.18*R);G=np.convolve(G,np.ones(h)/h,'same')
o=M*.62*(1-.58*G)[:,None]+X*.5+V[:,None]*1.5;o=np.tanh(o*1.1)/1.1;k=int(.35*R);o[-k:]*=np.linspace(1,0,k)[:,None]
w=wave.open('mix.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(R);w.writeframes((np.clip(o,-1,1)*32767).astype('<i2').tobytes())
