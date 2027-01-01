from pathlib import Path
from scipy.io import wavfile
from scipy.signal import resample_poly,correlate,find_peaks
import subprocess as sp,numpy as np
paths=sorted(Path('.').glob('Y1-08-bgm-*.ogg'))
assert len(paths)==3
a=sum(np.frombuffer(sp.check_output(['ffmpeg','-v','error','-i',str(p),'-f','f32le','-']),'<f').reshape(-1,2) for p in paths)
y=a.mean(1)[::4]
s=np.abs(np.fft.rfft(np.lib.stride_tricks.sliding_window_view(y,512)[::60]*np.hanning(512)))
flux=np.maximum(0,np.diff(np.log(1+s*160),axis=0)).sum(1)
for f in np.array_split(flux,5):
 f=f-f.mean()
 c=correlate(f,f)[len(f)-1:]
 i=95+c[95:106].argmax()
 print('beat ms',i*5,'correlation',round(c[i]/c[0],3))
 assert abs(i-100)<=3 and c[i]/c[0]>.12
peak=0
for p in Path('../sfx').glob('Y1-08-sfx-*.wav'):
 r,b=wavfile.read(p)
 assert r==48000
 for j in range(0,len(a)-len(b),480000):
  peak=max(peak,abs(resample_poly(a[j:j+len(b)]+b/32768,4,1,axis=0)).max())
if peak:print('music plus individual SFX max dB',20*np.log10(peak))
