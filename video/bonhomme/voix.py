"""Où tombe chaque réplique (w : la montre, h : l'homme), et le volume de la voix, image par image, pour faire bouger les bouches."""
import numpy as np,subprocess,json
P=[('w',.12,1.22,.85),('h',.56,2.30,2.20),('w',2.50,6.30,4.00),('w',7.22,12.80,7.85),('h',3.44,4.66,13.75),('h',5.66,6.36,15.25),('w',13.30,14.60,17.75),('h',7.30,10.06,19.25),('w',15.28,17.60,22.05),('w',18.25,20.80,24.40),('h',10.90,14.15,26.95),('w',21.52,22.62,30.20),('h',14.74,15.62,31.25),('w',23.55,24.32,32.15),('h',16.34,19.12,33.30)]
R=48000;D=36.8
def raw(f): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-af','highpass=f=75,acompressor=threshold=-20dB:ratio=3:attack=5:release=90,equalizer=f=3200:t=q:w=1:g=2','-ar',str(R),'-ac','1','-f','f32le','-'],capture_output=True,check=True).stdout,'<f4').astype(float)
def poser():
    out={}
    src={k:raw(k+'.mp3') for k in 'wh'}
    for k in src: src[k]=src[k]/np.sqrt(np.mean(src[k][np.abs(src[k])>.02]**2))*.18
    for k in 'wh':
        V=np.zeros(int(D*R))
        for q,a,b,at in P:
            if q==k: y=src[k][int(a*R):int(b*R)].copy();e=int(.012*R);y[:e]*=np.linspace(0,1,e);y[-e:]*=np.linspace(1,0,e);i=int(at*R);V[i:i+len(y)]+=y[:len(V)-i]
        out[k]=V
    return out
if __name__=='__main__':
    V=poser();h=R//12;json.dump({k:[round(float(min(1,np.sqrt(np.mean(v[i*h:(i+1)*h]**2))/.2)),2) for i in range(len(v)//h)] for k,v in V.items()},open('bouche.json','w'))
    for q,a,b,at in P: print(q,at,round(at+b-a,2))
