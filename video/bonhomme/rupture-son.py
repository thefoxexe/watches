"""Son du film « Je te quitte » : python rupture-son.py, dans le dossier de travail (w.mp3, h.mp3 les voix ; m0.mp3 la rupture ; m.mp3 le groove)."""
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np,wave,subprocess
from voix import poser,P
R=48000;D=36.8;N=int(D*R);TAU=2*np.pi;rng=np.random.default_rng(3);X=np.zeros((N,2));T=lambda d:np.arange(int(d*R))/R
raw=lambda f:np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ar',str(R),'-ac','2','-f','f32le','-'],capture_output=True,check=True).stdout,'<f4').astype(float).reshape(-1,2)
def fx(x,at,g,p=0): i=int(at*R);n=min(len(x),N-i);X[i:i+n]+=np.stack([x[:n]*(1-p),x[:n]*(1+p)],1)*g
def bruit(d,k,lisse=1): t=T(d);return np.convolve(rng.normal(0,1,len(t)),np.ones(lisse)/lisse**.5,'same')*np.exp(-t*k)
def boom(d=.7,f=42,k=6): q=T(d);return np.sin(TAU*(f*q+50*(1-np.exp(-q*16))/16))*np.exp(-q*k)
def pop(f=520): t=T(.13);return np.sin(TAU*(f*t+f*1.6*t*t*3))*np.exp(-t*34)*np.minimum(1,t/.003)
def ding(f,d=1.1): t=T(d);return sum(np.sin(TAU*f*r*t)*np.exp(-t*(5+8*i))/(i+1) for i,r in enumerate((1,2.01,3.98)))*np.minimum(1,t/.002)
def bois(f=300): t=T(.09);return (np.sin(TAU*f*t)+.5*np.sin(TAU*f*2.7*t))*np.exp(-t*70)+bruit(.09,110,6)*.25
def wh(d): n=int(d*R);return np.convolve(rng.normal(0,1,n),np.ones(12)/12,'same')*np.sin(np.pi*np.linspace(0,1,n))**2
def tic(at,g=.10): fx(bruit(.02,420),at,g,-.2);fx(bruit(.02,420),at+.03,g*.5,.2)
def pas(a,b,pas_=.185,f=330):
    i=0
    while a<b: fx(bois(f+(i%2)*60),a,.34,.25*(-1)**i);a+=pas_;i+=1
pas(.02,.70);n=int(.66*R);fx(np.convolve(rng.normal(0,1,n),np.ones(26)/26,'same')*(.6+.4*np.sin(np.arange(n)/R*TAU*9)),.0,.55)   # elle marche, la valise traîne
fx(bois(170),.74,.7);fx(boom(.3,90,16),.74,.3)
for a in np.arange(4.0,7.7,1.0): tic(a)                                        # l'atelier, son tic-tac
for a in(7.75,13.5): fx(wh(.34),a-.2,.5)
n=int(5.75*R);w=np.convolve(rng.normal(0,1,n),np.ones(9)/9,'same')*(.4+1.2*np.convolve(rng.random(n),np.ones(1500)/1500,'same'));e=np.minimum(1,np.arange(n)/R/.15)*np.minimum(1,(5.75-np.arange(n)/R)/.15);fx(w*e,7.75,.055) # le bar
for a,f in((8.6,2600),(9.9,3100),(10.9,2300)): fx(ding(f,.5),a,.035,rng.uniform(-.7,.7))                                             # des verres
fx(pop(700),11.55,.3);fx(boom(.9,40,5),11.8,.55)                              # le téléphone ; l'affront
pas(13.5,14.2,.185);fx(pop(620),14.5,.3)
fx(bruit(.05,90),15.82,.9);fx(bruit(.07,70),15.90,.6);n=int(.9*R);t=np.arange(n)/R;fx(np.sin(TAU*(5200*t+900*t*t))*np.minimum(1,t/.3)*np.exp(-t*2.2),15.92,.018) # clic, et le flash qui se recharge
for i,a in enumerate((17.25,17.62,17.95+1.15,19.35,19.62,20.0,20.3,20.62,20.9,21.15,21.38,21.6,21.78)): fx(ding((1318,1568,1760,1976)[i%4]),a,(.16 if i<2 else .055),(-.3,.3)[i%2])
for a in(20.7,22.72,24.75): fx(pop(540),a,.45)
for a in(22.75,23.10,23.45,23.80): fx(bois(300),a+.02,.45)                    # elle saute de joie
fx(wh(.35),26.68,.5);fx(boom(.7),26.85,.5)
fx(pop(900),32.85,.25);fx(wh(.4),33.05,.7);fx(bois(150),33.47,.5)            # un clin d'œil, et la valise s'envole
fx(wh(.35),33.5,.5);fx(boom(.9,40,4.5),33.75,.7);fx(ding(1568),33.78,.06);fx(ding(2093),33.9,.06);fx(pop(600),35.25,.4)
M=np.zeros((N,2));a0=raw('m0.mp3');a0=a0/np.sqrt(np.mean(a0[:15*R]**2))*.10;k=min(len(a0),int(15.84*R));f=np.ones(k);f[-int(.03*R):]=np.linspace(1,0,int(.03*R));M[:k]+=a0[:k]*f[:,None]   # coupée net par le flash
g=raw('m.mp3');OFF=21.95-8.5;BAR=4*60/112;g_=np.zeros_like(g);j=int(8.44*R);g_[:j]=np.tanh(g[:j]*5.5)*.30;g_[j:]=g[j:]*.95;C=int((26.85-OFF)*R) # une mesure sautée au changement de plan, pour finir sur le bouton
h_=int(.02*R);p1=g_[:C].copy();p1[-h_:]*=np.linspace(1,0,h_)[:,None];p2=g_[C+int(BAR*R):].copy();p2[:h_]*=np.linspace(0,1,h_)[:,None];G2=np.concatenate([p1,p2]);s=int((17.9-OFF)*R);G2=G2[s:];i=int(17.9*R);n=min(len(G2),N-i);M[i:i+n]+=G2[:n]
V=poser();v=V['w'][:N]+V['h'][:N];G=np.zeros(N)
for _,a,b,at in P: G[int(at*R):int((at+b-a)*R)]=1
h=int(.16*R);G=np.convolve(G,np.ones(h)/h,'same');pan=np.stack([V['w'][:N]*1.06+V['h'][:N]*.94,V['w'][:N]*.94+V['h'][:N]*1.06],1)
o=M*.60*(1-.55*G)[:,None]+X*.40+pan*1.35;o=np.tanh(o*1.1)/1.1;k=int(.35*R);o[-k:]*=np.linspace(1,0,k)[:,None]
w=wave.open('mix.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(R);w.writeframes((np.clip(o,-1,1)*32767).astype('<i2').tobytes())
m=o.mean(1);q=R//2;print(' '.join(f'{i/2}:{np.sqrt(np.mean(m[i*q:(i+1)*q]**2)):.2f}' for i in range(len(m)//q)))
