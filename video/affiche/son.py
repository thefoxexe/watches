"""Son de la vidéo « affiche » : python son.py, dans le dossier de travail (v.mp3 la voix, m.mp3 la musique, 120 à la minute)."""
import numpy as np,wave,subprocess
R=48000;D=16.5;N=int(D*R);TAU=2*np.pi;rng=np.random.default_rng(2);X=np.zeros((N,2));T=lambda d:np.arange(int(d*R))/R
raw=lambda f:np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ar',str(R),'-ac','2','-f','f32le','-'],capture_output=True,check=True).stdout,'<f4').astype(float).reshape(-1,2)
def fx(x,at,g,p=0): i=int(at*R);n=min(len(x),N-i);X[i:i+n]+=np.stack([x[:n]*(1-p),x[:n]*(1+p)],1)*g
def bruit(d,k): t=T(d);return rng.normal(0,1,len(t))*np.exp(-t*k)
def boom(d=.6,f=44,k=7): q=T(d);return np.sin(TAU*(f*q+60*(1-np.exp(-q*18))/18))*np.exp(-q*k)
def wh(d): n=int(d*R);return np.convolve(rng.normal(0,1,n),np.ones(10)/10,'same')*np.linspace(0,1,n)**2
def claque(): n=int(.09*R);return np.convolve(rng.normal(0,1,n),np.ones(5)/5,'same')*np.exp(-T(.09)*60)
for a,g in((0,.8),(.5,.8),(2,.35),(2.5,.35),(4,.9),(5.9,.6),(7,.55),(7.5,.55),(8,.55),(8.5,.55),(9,.55),(11.25,.9),(12,.6),(14,.8)): fx(boom(),a,g);fx(claque(),a,g*.45)
for a in(4,7,7.5,8,8.5,9,12): fx(wh(.22),a-.2,.28,.4*(-1)**int(a*2))
fx(bruit(.05,90),5.48,.55);fx(bruit(.07,70),5.57,.4)
for i in range(7): t=T(.14);fx(np.sin(TAU*(420*1.12**i)*t)*np.exp(-t*30),9.5+i*.25,.3)
M=np.zeros((N,2));m=raw('m.mp3');m=m/np.sqrt(np.mean(m[:14*R]**2))*.20;o=int(.04*R);n=min(len(m),N-o);M[o:o+n]=m[:n]
v=raw('v.mp3').mean(1);v=v/np.sqrt(np.mean(v[np.abs(v)>.02]**2))*.19;V=np.zeros(N);G=np.zeros(N)
for a,b,at in((.12,1.30,.55),(1.88,3.42,2.05),(3.50,5.20,4.45),(5.26,7.44,7.05),(7.50,9.70,9.55),(9.82,12.88,12.05)):
    s=v[int(a*R):int(b*R)].copy();h=int(.02*R);s[:h]*=np.linspace(0,1,h);s[-h:]*=np.linspace(1,0,h);i=int(at*R);V[i:i+len(s)]+=s;G[i:i+len(s)]=1
h=int(.12*R);G=np.convolve(G,np.ones(h)/h,'same');o=M*(1-.50*G)[:,None]+X*.34+V[:,None]*1.3;o=np.tanh(o*1.1)/1.1;k=int(.3*R);o[-k:]*=np.linspace(1,0,k)[:,None]
w=wave.open('mix.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(R);w.writeframes((np.clip(o,-1,1)*32767).astype('<i2').tobytes())
