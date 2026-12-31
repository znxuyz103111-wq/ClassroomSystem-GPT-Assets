#!/usr/bin/env python3
"""Original Sound one-shots; edit timing, level, pitch of the single rank cue only.
No procedural source substitution. Existing game integration left untouched."""
import numpy as np, scipy.signal as sig, scipy.ndimage as nd, hashlib,json,subprocess
from pathlib import Path
from scipy.io import wavfile
ROOT=Path(__file__).resolve().parent;OUT=ROOT/'out';OUT.mkdir(exist_ok=True);SR=48000
names=['enter','dive','open','gather','rank','burst','reveal-ssr','reveal-ur','form']
targetRMS=dict(enter=-25,dive=-29,open=-33,gather=-29,rank=-25,burst=-23,reveal_ssr=-25,reveal_ur=-23,form=-29)
peakCaps={'enter':-8.5,'dive':-9,'open':-9,'gather':-10,'rank':-11,'burst':-6,'reveal-ssr':-7.5,'reveal-ur':-6.5,'form':-9}
def db(v):return float(20*np.log10(max(float(v),1e-12)))
def rms(x):return np.sqrt(np.mean(x*x,dtype=np.float64))
def sha(x):return hashlib.sha256(x).hexdigest()
def truepeak(x):return db(np.max(abs(sig.resample_poly(x,4,1,axis=0))))
def onset(x):
 n=240;z=x[:len(x)//n*n].reshape(-1,n,2);a=np.sqrt(np.mean(z*z,axis=(1,2)));threshold=max(float(a.max()*.045),.0004);idx=np.flatnonzero(a>threshold)
 return {'thresholdRMS':threshold,'startMs':float(idx[0]*5) if len(idx) else None,'endMs':float((idx[-1]+1)*5) if len(idx) else None}
def pitch(x):
 y=x.mean(1);f,p=sig.periodogram(y,SR,nfft=max(SR,len(y)));k=np.argmax(np.where((f>400)&(f<2200),p,0));return float(f[k])
def stats(x):
 return {'samples':len(x),'durationSeconds':len(x)/SR,'peak_dBFS':db(np.max(abs(x))),'truePeak_dBTP':truepeak(x),'rms_dBFS':db(rms(x)),'onset':onset(x),'tail20msRmsDbFS':db(rms(x[-960:])),'firstSamplePeak':float(np.max(abs(x[0]))),'lastSamplePeak':float(np.max(abs(x[-1])))}
def fade(x,ms1=3,ms2=15):
 n=round(SR*ms1/1000);m=round(SR*ms2/1000);x[:n]*=(.5-.5*np.cos(np.linspace(0,np.pi,n)))[:,None];x[-m:]*=(.5-.5*np.cos(np.linspace(np.pi,0,m)))[:,None];return x
def fit(x,L):
 if len(x)<L:return np.pad(x,((0,L-len(x)),(0,0)))
 return x[:L].copy()
def encode_ogg(p,n):
 subprocess.run(['ffmpeg','-v','error','-y','-i',str(p),'-c:a','libvorbis','-q:a','5',str(OUT/(n+'.ogg'))],check=True)
def read_bgm(n):
 p=ROOT.parent/'y104-audio'/'out'/('Y1-04-bgm-'+n+'.ogg')
 if not p.exists():p=ROOT.parent/'bgm'/('Y1-04-bgm-'+n+'.ogg')
 b=subprocess.check_output(['ffmpeg','-v','error','-i',str(p),'-f','f32le','-acodec','pcm_f32le','-'])
 return np.frombuffer(b,dtype='<f4').reshape(-1,2)
final={};metrics={}
for n in names:
 src=ROOT/'sources'/(n+'.wav')
 if not src.exists():src=ROOT/'sources'/('source-'+n+'.wav')
 sr,z=wavfile.read(src);assert sr==SR and z.dtype==np.int16 and z.shape[1]==2
 x=z.astype(np.float32)/32768;L=len(x);original=stats(x);cut=max(0,round(SR*(original['onset']['startMs']-10)/1000))
 y=fit(x[cut:].copy(),L);tune=None
 if n=='rank':
  before=pitch(y);target=1046.502261;ratio=target/before;idx=np.linspace(0,len(y)-1,round(len(y)/ratio));y=fit(np.stack([np.interp(idx,np.arange(len(y)),y[:,c]) for c in range(2)],axis=1).astype(np.float32),L);tune={'beforeHz':before,'targetHz':target,'ratio':ratio,'afterHz':pitch(y)}
 y=fade(y);goal=targetRMS[n.replace('-','_')];g=min(goal-db(rms(y)),peakCaps[n]-truepeak(y));y*=10**(g/20)
 # Quantize only final PCM. Keep source exact separately.
 q=np.round(np.clip(y,-1,32767/32768)*32768).astype('<i2');p=OUT/('Y1-04-sfx-'+n+'.wav');wavfile.write(p,SR,q);sr2,z2=wavfile.read(p);assert sr2==SR and z2.shape==z.shape and np.array_equal(z2,q)
 a=z2.astype(np.float32)/32768;final[n]=a;post=stats(a)
 assert post['onset']['startMs']<=25 and post['lastSamplePeak']==0 and post['truePeak_dBTP']<-.5
 if tune:tune['quantizedHz']=pitch(a)
 metrics[n]={'original':original,'editLeadingTrimMs':cut/SR*1000,'gainDb':g,'fadeInMs':3,'fadeOutMs':15,'pitchCorrection':tune,'final':post,'sourcePCM16Sha256':sha(z.astype('<i2').tobytes()),'finalPCM16Sha256':sha(q.tobytes())}
 print(n,'source onset',original['onset']['startMs'],'final onset',post['onset']['startMs'],'peak',post['truePeak_dBTP'],'pitch',tune,flush=True)
# Sequential audition at final file levels with 250ms space, no artificial loudness matching.
seq=np.concatenate([np.concatenate([final[n],np.zeros((SR//4,2),np.float32)]) for n in names]);w=OUT/'QA-sequence.wav';wavfile.write(w,SR,seq.astype(np.float32));encode_ogg(w,'QA-sequence')
# Example non-binding 10s storyboard cue timing. Both rarities independently tested.
# Conservative separate buses, no game code edits. rank pitch variants are optional playback-rate offsets,
# not additional delivered SFX or changes to rarity probabilities.
schedule=[(0,'enter',1.),(1.3,'dive',1.),(3.88,'open',1.),(4.18,'gather',1.),(5.45,'rank',1.),(5.87,'rank',2**(2/12)),(6.29,'rank',2**(4/12)),(6.65,'burst',1.)]
BGM_GAIN=.70;SFX_GAIN=.65;L=SR*10;music=sum(read_bgm(n) for n in ['base','energy','reveal'])
def eventmix(kind):
 z=np.zeros((L,2),np.float32)
 for t,n,rate in schedule+[(7.5,kind,1.)]:
  q=final[n]
  if rate!=1:
   x=np.linspace(0,len(q)-1,round(len(q)/rate));q=np.stack([np.interp(x,np.arange(len(q)),q[:,c]) for c in range(2)],axis=1).astype(np.float32)
  i=round(SR*t);end=min(L,i+len(q));z[i:end]+=q[:end-i]*SFX_GAIN
 # form cue not in storyboard: included in sequence, user can test independent.
 return z
mixQA={}
for kind in ['reveal-ssr','reveal-ur']:
 events=eventmix(kind);peaks=[];worst=-999;worstOffset=0
 for bar in range(64):
  offset=round(bar*SR*180/104);idx=(np.arange(L)+offset)%len(music);x=music[idx]*BGM_GAIN+events;pk=db(np.max(abs(x)));peaks.append(pk)
  if pk>worst:worst=pk;worstOffset=offset
 idx=(np.arange(L)+worstOffset)%len(music);q=music[idx]*BGM_GAIN+events;tp=truepeak(q);assert tp<-.5
 w=OUT/('QA-mix-'+kind+'.wav');wavfile.write(w,SR,q.astype(np.float32));encode_ogg(w,'QA-mix-'+kind)
 mixQA[kind]={'64BarStartWorstSamplePeakDbFS':worst,'selectedWorstStartSample':worstOffset,'selectedWorstTruePeakDbTP':tp,'sfxTimelineTruePeakDbTP':truepeak(events),'peakAcross64StartsDbFS':peaks}
 print(kind,mixQA[kind]['selectedWorstTruePeakDbTP'],flush=True)
meta={'sampleRate':SR,'channels':2,'bitDepth':16,'sfxAssets':9,'layers':metrics,'rankSuggestedRates':{'C6':1,'D6':2**(2/12),'E6':2**(4/12),'G6':2**(7/12),'A6':2**(9/12)},'testCueTimes':schedule,'revealCueTime':7.5,'recommendedBGMGain':BGM_GAIN,'recommendedSFXGain':SFX_GAIN,'mixQA':mixQA,'subjectiveStatus':'audio input unavailable to model; numerical and source verification complete; human audition & actual game event timing pending'}
meta['decodedPreviewOGG']={}
for p in sorted(OUT.glob('QA-*.ogg')):
 b=subprocess.check_output(['ffmpeg','-v','error','-i',str(p),'-f','f32le','-acodec','pcm_f32le','-'])
 x=np.frombuffer(b,dtype='<f4').reshape(-1,2)
 meta['decodedPreviewOGG'][p.name]={'samples':len(x),'seconds':len(x)/SR,'truePeakDbTP':truepeak(x)}
(OUT/'QA-metrics.json').write_text(json.dumps(meta,indent=2,ensure_ascii=False))
