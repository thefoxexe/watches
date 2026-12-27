import numpy as np,wave
def L(f):
    w=wave.open(f); return np.frombuffer(w.readframes(w.getnframes()),'<i2').reshape(-1,2).astype(float)/32768
R=48000; N=20*R; v=L('v.wav'); m=L('m.wav'); t=np.arange(N)/R
def put(o,x,at,g=1,fi=.006,fo=.012):
    x=x.copy(); a,b=int(fi*R),int(fo*R); x[:a]*=np.linspace(0,1,a)[:,None]; x[-b:]*=np.linspace(1,0,b)[:,None]; i=int(at*R); n=min(len(x),N-i); o[i:i+n]+=x[:n]*g
V=np.zeros((N,2)); 
for a,b,d in((0,3.70,0),(3.72,4.90,.10),(4.90,8.52,.50),(8.52,11.98,.54),(11.98,15.46,.75),(15.46,17.04,1.40)): put(V,v[int(a*R):int(b*R)],a+d)
c=lambda a,b:m[int(a*R):int(b*R)]
# coup exact du morceau autour de 8 s
e=np.abs(m[int(7.9*R):int(8.2*R)]).mean(1); hit=7.9+int(np.argmax(np.convolve(e,np.ones(96)/96,'same')>.35*e.max()))/R; print('coup',round(hit,3)); k=hit-8.0
M=np.zeros((N,2)); put(M,c(0,3.70),0,.55); put(M,c(8+k,14+k+.012),3.75); put(M,c(10+k,17+k+.012),9.75); put(M,c(17+k,20),16.75,1.1)
rng=np.random.default_rng(3); X=np.zeros((N,2))
def fx(x,at,g): put(X,np.stack([x,x],1),at,g,.001,.01)
T=lambda d:np.arange(int(d*R))/R
pop=lambda f:np.sin(2*np.pi*(f*T(.09)+f*2.2*T(.09)**2))*np.exp(-T(.09)*45)
for at,f in((.02,620),(.95,480),(1.7,520),(2.55,450)): fx(pop(f),at,.42)
q=T(.7); boom=np.sin(2*np.pi*(38*q+34*(1-np.exp(-q*14))/14))*np.exp(-q*5); fx(boom,3.75,.75); fx(boom,16.75,.7)
tick=lambda d=.03:rng.normal(0,1,int(d*R))*np.exp(-T(d)*260)
met=lambda f,d:sum(np.sin(2*np.pi*f*r*T(d))*np.exp(-T(d)*(14+9*i))/(i+1) for i,r in enumerate((1,2.76,5.4,8.9)))
fx(met(1500,.3)+tick(.3)[:int(.3*R)]*0,4.20,.13)
for i in range(1,5): fx(tick(.04),5.42+i*.736,.30)
fx(pop(700),9.75,.3)
for i in range(3): fx(pop(560+i*90),10.62+i*.23,.24)
at=12.75
while at<15.7: fx(tick(),at,.16); at+=.045+.13*((at-12.75)/3)**1.6
for st,f in((.42,1100),(.70,1240),(.96,1480)): fx(met(f,.4),12.75+3.15*st,.2)
w=rng.normal(0,1,int(.5*R)); w=np.convolve(w,np.ones(18)/18,'same')*np.linspace(0,1,len(w))**2.5
for z in(3.25,16.25): fx(w,z,.5)
env=np.abs(V).max(1); h=int(.12*R); env=np.convolve(env,np.ones(h)/h,'same'); duck=1-.70*np.clip(env/.05,0,1); duck=np.convolve(duck,np.ones(h)/h,'same')
o=V*1.5+M*.62*duck[:,None]+X*.42; o[-int(.12*R):]*=np.linspace(1,0,int(.12*R))[:,None]; o/=max(1,np.abs(o).max()/.98)
w=wave.open('mix.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(R); w.writeframes((o*32767).astype('<i2').tobytes())
g=lambda a,b,x:round(20*np.log10(np.sqrt((x[int(a*R):int(b*R)]**2).mean())+1e-9),1); print('voix/reste',g(5.5,9,V*1.5),g(5.5,9,M*.62*duck[:,None]+X*.42))
