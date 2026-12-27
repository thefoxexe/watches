import numpy as np,wave
def L(f): w=wave.open(f); return np.frombuffer(w.readframes(w.getnframes()),'<i2').reshape(-1,2).astype(float)/32768
R=48000; N=20*R; A,Bv,m=L('v2.wav'),L('v1.wav'),L('../tk/m.wav')
def put(o,x,at,g=1,fi=.006,fo=.012):
    x=x.copy(); a,b=int(fi*R),int(fo*R); x[:a]*=np.linspace(0,1,a)[:,None]; x[-b:]*=np.linspace(1,0,b)[:,None]; i=int(at*R); n=min(len(x),N-i); o[i:i+n]+=x[:n]*g
sl=lambda x,a,b:x[int(a*R):int(b*R)]
V=np.zeros((N,2)); put(V,A,0,(np.abs(Bv).mean()/np.abs(A).mean())**.5)
for a,b,d in((8.29,10.77,-1.88),(10.77,14.63,-1.63),(14.63,16.53,-1.36),(16.53,17.63,-.03),(17.63,18.4,.02)): put(V,sl(Bv,a,b),a+d)
M=np.zeros((N,2)); put(M,sl(m,0,3.5),0,.45); put(M,sl(m,8,15.012),3.5); put(M,sl(m,11,17.012),10.5); put(M,sl(m,17,20),16.5,1.15)
rng=np.random.default_rng(3); X=np.zeros((N,2)); T=lambda d:np.arange(int(d*R))/R
def fx(x,at,g,p=0):
    if at<0: return
    put(X,np.stack([x*(1-p),x*(1+p)],1),at,g,.0005,.01)
def tic(f): t=T(.05); return (rng.normal(0,1,len(t))*np.exp(-t*420)+.7*np.sin(TAU*f*t)*np.exp(-t*190)+.35*np.sin(TAU*f*2.7*t)*np.exp(-t*260))
TAU=2*np.pi
for k in range(80):   # l'échappement : un battement toutes les 0,25 s, exactement comme à l'image
    at=k*.25; g=.34 if at<3.4 else .13 if at<16.4 else .24; fx(tic(4200 if k%2 else 3500),at,g,.15 if k%2 else -.15); fx(tic(5200),at+.018,g*.45)
def wh(d,up): w=rng.normal(0,1,int(d*R)); w=np.convolve(w,np.ones(14)/14,'same'); u=np.linspace(0,1,len(w)); return w*np.sin(np.pi*u**(1.6 if up else .6))**2
met=lambda f,d:sum(np.sin(TAU*f*r*T(d))*np.exp(-T(d)*(10+9*i))/(i+1) for i,r in enumerate((1,2.76,5.4,8.9)))
for i in range(4): fx(wh(.7,0),3.0+i*.16,.5,(-.4,.4)[i%2]); fx(met(900+240*i,.35),3.02+i*.16,.06)
for i,a in enumerate((15.95,16.12,16.28,16.44)): fx(met(620-70*i,.4),a,.10); t=T(.08); fx(rng.normal(0,1,len(t))*np.exp(-t*120),a,.22)
q=T(.8); boom=np.sin(TAU*(40*q+36*(1-np.exp(-q*14))/14))*np.exp(-q*4.5); fx(boom,3.5,.8); fx(boom,16.5,.85)
for a in(7.25,9.1,10.3,11.65,12.1,12.6,13.35,13.55): fx(wh(.3,1),a-.03,.28)
fx(met(1400,.5),14.35,.12)
env=np.abs(V).max(1); h=int(.12*R); env=np.convolve(env,np.ones(h)/h,'same'); duck=np.convolve(1-.72*np.clip(env/.05,0,1),np.ones(h)/h,'same')
o=V*1.5+M*.46*duck[:,None]+X*.34; o[-int(.15*R):]*=np.linspace(1,0,int(.15*R))[:,None]; o/=max(1,np.abs(o).max()/.98)
w=wave.open('mix.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(R); w.writeframes((o*32767).astype('<i2').tobytes())
g=lambda a,b,x:round(20*np.log10(np.sqrt((sl(x,a,b)**2).mean())+1e-9),1); print('voix/reste',[(g(a,b,V*1.5),g(a,b,M*.46*duck[:,None]+X*.34)) for a,b in((0,3),(3.4,6.3),(7.4,8.9),(11.5,13.1))])
