#!/usr/bin/env python3
"""Y1-04 Sound-source adaptive mix. NumPy/SciPy/FFmpeg; 32-bar sources repeated twice."""
import numpy as np, scipy.signal as sig, scipy.ndimage as nd, itertools, hashlib, subprocess,json
from scipy.io import wavfile
from pathlib import Path
SR=48000;BPM=104;BAR=180/BPM;N32=round(SR*BAR*32);N64=round(SR*BAR*64)
ROOT=Path(__file__).resolve().parent;OUT=ROOT/'out';OUT.mkdir(exist_ok=True);names=('base','energy','reveal')
rmsTargets=dict(base=-23,energy=-31,reveal=-29);caps=dict(base=-4.5,energy=-9.5,reveal=-8.5)
def db(x):return float(20*np.log10(max(1e-12,float(x))))
def rms(x):return np.sqrt(np.mean(x*x,dtype=np.float64))
def sha(x):return hashlib.sha256(x).hexdigest()
def tp(x):
 p=0.
 for i in range(0,len(x),SR*10):
  a=max(0,i-128);b=min(len(x),i+SR*10+128);z=sig.resample_poly(x[a:b],4,1,axis=0)
  p=max(p,float(np.max(abs(z[(i-a)*4:(min(len(x),i+SR*10)-a)*4]))))
 return db(p)
def stats(x):return {'samples':len(x),'duration':len(x)/SR,'peak_dBFS':db(np.max(abs(x))),'rms_dBFS':db(rms(x)),'true_peak_dBTP':tp(x)}
def flux(x):
 f,t,z=sig.stft(x.mean(1),SR,nperseg=2048,noverlap=1568)
 o=nd.gaussian_filter1d(np.maximum(0,np.diff(np.log1p(1000*abs(z)),axis=1)).sum(0),1)
 return t[1:],o
def phase(t,o,bpm=104,lo=0,hi=1000):
 k=(t>=lo)&(t<hi);z=np.dot(o[k],np.exp(2j*np.pi*bpm/60*t[k]))/(o[k].sum()+1e-12)
 return float(np.angle(z)/(2*np.pi)*60/bpm*1000),float(abs(z))
def pulse(x):
 t,o=flux(x);best=max(np.linspace(100,108,321),key=lambda v:phase(t,o,v)[1]);p,strength=phase(t,o)
 return {'estimatedBPM':float(best),'phaseMsAt104':p,'coherence':strength,'eightBarPhaseMs':[phase(t,o,lo=i*BAR*8,hi=(i+1)*BAR*8)[0] for i in range(4)]}
def taper(x,ms):
 n=round(SR*ms/1000);w=(.5-.5*np.cos(np.linspace(0,np.pi,n))).astype(np.float32);x[:n]*=w[:,None];x[-n:]*=w[::-1,None];return x
def peakLimit(x,d):
 cap=10**(d/20);e=nd.maximum_filter1d(np.max(abs(x),axis=1),size=round(SR*.035)+1,mode='wrap');g=nd.gaussian_filter1d(np.minimum(1,cap*.98/np.maximum(e,1e-8)),sigma=SR*.003,mode='wrap')
 x*=g[:,None];pk=np.max(abs(x))
 if pk>cap:x*=cap/pk
 return db(np.min(g))
def chroma(x):
 f,t,z=sig.stft(x.mean(1),SR,nperseg=32768,noverlap=24576);mask=(f>=100)&(f<=5000);m=abs(z[mask]);p=np.rint(69+12*np.log2(f[mask]/440)).astype(int)%12
 peaks=np.zeros_like(m,dtype=bool);peaks[1:-1]=(m[1:-1]>m[:-2])&(m[1:-1]>m[2:]);m=m**1.3*peaks
 a=[]
 for i in range(32):
  k=(t>=i*BAR)&(t<(i+1)*BAR);v=np.array([m[p==j][:,k].sum() for j in range(12)]);a.append(v/(v.sum()+1e-12))
 avg=np.array(a).reshape(8,4,12).mean(0);chord=[[0,4,7],[7,11,2],[9,0,4],[5,9,0]]
 return {'fourBarAverage':avg.round(4).tolist(),'chordToneEnergy':[float(avg[i,j].sum()) for i,j in enumerate(chord)]}
def encode(wp,op,q=6):subprocess.run(['ffmpeg','-v','error','-y','-i',str(wp),'-c:a','libvorbis','-q:a',str(q),'-ar',str(SR),'-ac','2',str(op)],check=True)
def decode(p):return np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(p),'-f','f32le','-acodec','pcm_f32le','-']),dtype='<f4').reshape(-1,2)
loops={};info={}
for n in names:
 src=ROOT/'sources'/(n+'.wav')
 if not src.exists():src=ROOT/'sources'/('source-'+n+'.flac')
 if src.suffix=='.wav':sr,z=wavfile.read(src);assert sr==SR and z.dtype==np.int16 and z.shape[1]==2
 else:z=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(src),'-f','s16le','-']),dtype='<i2').reshape(-1,2)
 s=sha(z.astype('<i2').tobytes());flac=OUT/('source-'+n+'.flac')
 subprocess.run(['ffmpeg','-v','error','-y','-i',str(src),'-c:a','flac','-compression_level','8',str(flac)],check=True)
 assert sha(subprocess.check_output(['ffmpeg','-v','error','-i',str(flac),'-f','s16le','-']))==s
 x=z.astype(np.float32)/32768;y=np.stack([np.interp(np.linspace(0,len(x)-1,N32),np.arange(len(x)),x[:,c]) for c in range(2)],axis=1).astype(np.float32)
 pre=pulse(y);harm=chroma(y);shift=-round(SR*pre['phaseMsAt104']/1000);assert abs(shift)<SR*.075
 y=np.roll(taper(y,12),shift,axis=0);post=pulse(y);gain=rmsTargets[n]-db(rms(y));y*=10**(gain/20);limit=peakLimit(y,caps[n]);loops[n]=y
 info[n]={'sourceSamples':len(x),'originalPCM16Sha256':s,'sourceFLACPCM16Match':True,'sourceStats':stats(x),'beforeAlign':pre,'afterAlign':post,'shiftMs':shift/SR*1000,'normalizationGainDb':gain,'limiterMinGainDb':limit,'harmonicEstimate':harm}
 print(n,info[n]['afterAlign'],flush=True)
pre={}
for k in range(1,4):
 for ns in itertools.combinations(names,k):pre['+'.join(ns)]=stats(sum(loops[n] for n in ns))
master=min(0,-2.5-max(v['true_peak_dBTP'] for v in pre.values()));final={}
for n,v in loops.items():
 z=np.tile(v,(2,1))[:N64];z*=10**(master/20);t=np.arange(N64,dtype=np.float32)/N64
 if n=='energy':z*=(.94+.06*np.cos(2*np.pi*t))[:,None]
 if n=='reveal':z*=(.96+.04*np.cos(2*np.pi*t))[:,None]
 wp=OUT/('Y1-04-bgm-'+n+'.float.wav');wavfile.write(wp,SR,z.astype(np.float32));op=OUT/('Y1-04-bgm-'+n+'.ogg');encode(wp,op)
 f=decode(op);assert len(f)==N64,(n,len(f),N64);final[n]=f;info[n]['decodedOGG']=stats(f);print(n,info[n]['decodedOGG'],flush=True)
mixes={}
for k in range(1,4):
 for ns in itertools.combinations(names,k):
  st=stats(sum(final[n] for n in ns));assert st['true_peak_dBTP']<-.5;mixes['+'.join(ns)]=st;print('+'.join(ns),st,flush=True)
mix=sum(final.values());boundary={}
for n,z in list(final.items())+[('all',mix)]:
 ref=float(np.percentile(np.max(abs(np.diff(z[:SR*2],axis=0)),axis=1),95));a=float(np.max(abs(z[0]-z[-1])));b=float(np.max(abs(z[N32]-z[N32-1])));boundary[n]={'loopStep_dBFS':db(a),'loopStepAsPctP95':100*a/(ref+1e-12),'mid32Step_dBFS':db(b),'mid32StepAsPctP95':100*b/(ref+1e-12)}
L=24*SR;t=np.arange(L)/SR;ramp=lambda a,b:np.clip((t-a)/(b-a),0,1)**2
qa=taper((final['base'][:L]+final['energy'][:L]*ramp(8,8.5)[:,None]+final['reveal'][:L]*ramp(16,16.5)[:,None]).astype(np.float32),70)
for n,z in [('QA-progressive-mix',qa),('QA-loop-joint',np.concatenate([mix[-4*SR:],mix[:4*SR]])),('QA-mid32-joint',mix[N32-4*SR:N32+4*SR])]:
 wp=OUT/(n+'.wav');wavfile.write(wp,SR,z.astype(np.float32));encode(wp,OUT/(n+'.ogg'),5)
ph=[info[n]['afterAlign']['phaseMsAt104'] for n in names]
metrics={'sampleRate':SR,'channels':2,'bpm':104,'meter':'3/4','bars':64,'sectionBars':32,'sectionSamples':N32,'exactSamples':N64,'durationSeconds':N64/SR,'wholeTrackMasterGainDb':master,'globalPhaseSpreadMs':max(ph)-min(ph),'sourceArrangement':'two repeats of three independent original 32-bar Sound takes; mild periodic gain arcs; not 64 unique composed bars','layers':info,'mixCombinations':mixes,'loopBoundary':boundary,'audition':'numerical QA; subjective listening and game sync pending'}
(OUT/'QA-metrics.json').write_text(json.dumps(metrics,indent=2,ensure_ascii=False));print('FINISHED',metrics['globalPhaseSpreadMs'],boundary,flush=True)
