from pathlib import Path
from scipy.io import wavfile
from scipy.signal import resample_poly,butter,sosfilt
import numpy as np,json,hashlib
R=48000
out={}
mix=np.zeros((R*5,2))
for p in sorted(Path('source').glob('*.wav')):
 n=p.stem
 sr,a=wavfile.read(p)
 assert sr==R and a.dtype==np.int16 and a.shape[1]==2
 x=sosfilt(butter(2,28,'highpass',fs=R,output='sos'),a/32768.,axis=0)
 onset=np.flatnonzero(np.abs(x).max(axis=1)>abs(x).max()*.03)[0]
 start=max(0,onset-240)
 x=x[start:]
 x[:96]*=np.linspace(0,1,96)[:,None]
 x[-2880:]*=np.linspace(1,0,2880)[:,None]
 if np.corrcoef(x.T)[0,1]<0:
  x=x.mean(axis=1,keepdims=True)*.65+x*.35
 db={'small':-16,'medium':-12,'large':-9,'reveal':-11,'fuse':-17}.get(n,-14)
 x*=10**(db/20)/abs(resample_poly(x,4,1,axis=0)).max()
 path='Y1-05-sfx-'+n+'.wav'
 wavfile.write(path,R,np.rint(x*32767).astype('int16'))
 rate,y=wavfile.read(path)
 y=y/32768.
 peak=abs(resample_poly(y,4,1,axis=0)).max()
 phase=np.corrcoef(y.T)[0,1]
 print(n,rate,peak,phase,y[[0,-1]])
 assert rate==R and peak<.5 and phase>-.1 and not y[[0,-1]].any()
 out[n]=dict(file=path,samples=len(y),trim=int(start),truePeak4x=round(20*np.log10(peak),3),correlation=round(phase,4),rmsDB=round(10*np.log10(np.mean(y*y)),2))
 mix[:len(y)]+=y
out['all_at_once_peak_db']=float(20*np.log10(abs(resample_poly(mix,4,1,axis=0)).max()))
print(out)
Path('metrics.json').write_text(json.dumps(out,indent=2))
