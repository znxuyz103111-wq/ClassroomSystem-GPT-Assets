from pathlib import Path
import numpy as np, subprocess as sp, json, hashlib
from scipy.signal import stft,istft,resample_poly
from scipy.ndimage import median_filter
R=48000
N=round(R*60*256/128)
def decode(p,fmt='f32le'):
 return sp.check_output(['ffmpeg','-v','error','-i',str(p),'-f',fmt,'-'])
raw=b''.join(decode(p,'s16le') for p in sorted(Path('source').glob('part*.flac')))
assert len(raw)==124*R*4
print(hashlib.sha256(raw).hexdigest(),flush=True)
x=np.frombuffer(raw,'<i2').reshape(-1,2).astype('f')/32768
x=.65*x.mean(axis=1,keepdims=True)+.35*x
start=round(.47*R)
t=round(.4*R)
x=x[start-t:start+N].copy()
# Energy / sustained split using shared stereo masks on the Sound master
def spec(a):
 return stft(a,R,nperseg=2048,noverlap=1536)[2]
def inverse(z):
 return istft(z,R,nperseg=2048,noverlap=1536)[1][:len(x)]
m=(abs(spec(x[:,0]))+abs(spec(x[:,1])))*.5
h=median_filter(m,(1,17))**2
p=median_filter(m,(17,1))**2
per=p/(p+h+1e-15)
freq=np.linspace(0,R/2,len(m),dtype='f')[:,None]
bright=(1-per)*freq**4/(freq**4+1050**4)
results={}
decoded=[]
for n,mask in [('base',1-per-bright),('energy',per),('reveal',bright)]:
 y=np.stack([inverse(spec(c)*mask) for c in x.T],1)
 w=np.sin(np.linspace(0,np.pi/2,t))[:,None]**2
 y[-t:]=y[-t:]*(1-w)+y[:t]*w
 y=y[t:]*.52
 path='Y1-05-bgm-'+n+'.ogg'
 sp.run(['ffmpeg','-v','error','-y','-f','f32le','-ar','48000','-ac','2','-i','-','-c:a','libvorbis','-q:a','6',path],input=y.astype('<f').tobytes(),check=True)
 a=np.frombuffer(decode(path),'<f').reshape(-1,2)
 assert a.shape==(N,2)
 decoded.append(a)
def check(n,a):
 peak=max(np.max(abs(resample_poly(b,4,1,axis=0))) for b in np.array_split(a,20))
 delta=abs(a[0]-a[-1]).max()
 rms=np.sqrt(np.mean(a*a))
 corr=np.corrcoef(a.T)[0,1]
 assert peak<.95 and rms>.0001 and corr>0
 results[n]=dict(samples=N,peak4xDB=float(20*np.log10(peak)),rmsDB=float(20*np.log10(rms)),stereoCorr=float(corr),wrapDelta=float(delta))
 print(n,results[n],flush=True)
for n,a in zip(['base','energy','reveal','baseEnergy','all'],decoded+[sum(decoded[:2]),sum(decoded)]):check(n,a)
Path('metrics.json').write_text(json.dumps(results,indent=2))
