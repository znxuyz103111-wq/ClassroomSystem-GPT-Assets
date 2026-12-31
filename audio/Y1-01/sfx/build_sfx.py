import numpy as np, scipy.signal as sig
from scipy.io import wavfile
from fractions import Fraction
import json, os, subprocess, hashlib
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
ROOT=os.path.dirname(os.path.realpath(__file__));SR=48000
OUT=ROOT+'/rendered';os.makedirs(OUT,exist_ok=True)
source_specs={'open':(0.9,-11.5),'gather':(2.,-10.5),'burst':(1.5,-7.5),'reveal-ssr':(2.4,-8.5),'reveal-ur':(2.8,-6.5),'form':(1.,-10.)}
notes=['D5','E5','F#5','A5','B5'];midi=[74,76,78,81,83];rank_targets=[-14,-12.8,-11.7,-10.4,-9.2]
def db(x):return 20*np.log10(max(1e-12,float(x)))
def rms(x):return np.sqrt(np.mean(x*x))
def tpeak(x):return float(np.max(np.abs(sig.resample_poly(x,4,1,axis=0))))
def onset(x,relative=.045):
 n=48;z=x[:len(x)//n*n].reshape(-1,n,2);env=np.sqrt(np.mean(z*z,axis=(1,2)))
 good=np.where(env>=np.max(env)*relative)[0]
 return int(good[0]) if len(good) else 0,int(good[-1]+1) if len(good) else 0,float(np.max(env))
def freq_peak(x):
 m=x.mean(axis=1); n=max(262144,2**int(np.ceil(np.log2(len(m)))))
 s=np.abs(np.fft.rfft(m*np.hanning(len(m)),n=n));freq=np.fft.rfftfreq(n,1/SR)
 ids=np.where((freq>=250)&(freq<=1400))[0];p=ids[np.argmax(s[ids])]
 a,b,c=np.log(np.maximum(1e-15,s[p-1:p+2]));d=.5*(a-c)/(a-2*b+c+1e-15)
 return (p+d)*SR/n
def source(name):
 sr,raw=wavfile.read(ROOT+'/sources/'+name+'.wav');assert sr==SR and raw.shape[1]==2
 return raw.astype(np.float64)/32768
def remove_dc(x):
 # subtract global mean (not a new sound); gentle high-pass to suppress sub-audible rumble
 x=x-x.mean(axis=0)
 return sig.sosfiltfilt(sig.butter(2,22,'highpass',fs=SR,output='sos'),x,axis=0)
def condition(x,length,level,pre=10,tail_ms=45):
 x=remove_dc(x)
 begin,end,env=onset(x);trim_ms=max(0,begin-pre);x=x[trim_ms*48:]
 # start and finish fades to zero, don't truncate audible tail
 fa=min(5*48,len(x)//4);ft=min(round(tail_ms*48),len(x)//4)
 x[:fa]*=(.5-.5*np.cos(np.linspace(0,np.pi,fa)))[:,None]
 x[-ft:]*=(.5-.5*np.cos(np.linspace(0,np.pi,ft)))[::-1,None]
 n=round(length*SR)
 if len(x)>n:x=x[:n];x[-ft:]*=(.5-.5*np.cos(np.linspace(0,np.pi,ft)))[::-1,None]
 if len(x)<n:x=np.pad(x,((0,n-len(x)),(0,0)))
 x*=10**(level/20)/max(1e-9,tpeak(x))
 # exact s16le (no random dither in silent regions)
 q=np.clip(np.rint(x*32768),-32768,32767).astype(np.int16)
 return q,trim_ms
out={};metrics={}
def save(name,q,source_name,target_db,trim,extras=None):
 path=OUT+'/Y1-01-sfx-'+name+'.wav';wavfile.write(path,SR,q)
 sr,check=wavfile.read(path);assert sr==SR and np.array_equal(check,q)
 x=q.astype(np.float64)/32768;first,last,_=onset(x)
 # change in adjacent samples on clip edges
 spec=np.abs(np.fft.rfft(x.mean(axis=1)*np.hanning(len(x))))
 freq=np.fft.rfftfreq(len(x),1/SR);power=spec**2
 centroid=float(np.sum(power*freq)/max(np.sum(power),1e-12))
 m={'source':source_name,'seconds':len(x)/SR,'samples':len(x),'sampleRate':SR,'channels':2,'targetTruePeakDBTP':target_db,'truePeakDBTP':round(db(tpeak(x)),3),'peakDBFS':round(db(np.max(np.abs(x))),3),'rmsDBFS':round(db(rms(x)),3),'trimmedLeadingMs':trim,'estimatedAcousticOnsetMs':first,'estimatedActivityEndMs':last,'last20msRMSDBFS':round(db(rms(x[-960:])),3),'firstSample':[int(i) for i in q[0]],'lastSample':[int(i) for i in q[-1]],'spectralCentroidHz':round(centroid,1),'sha256':hashlib.sha256(open(path,'rb').read()).hexdigest()}
 if extras:m.update(extras)
 if first>20 or m['truePeakDBTP']>-.5 or m['last20msRMSDBFS']>-35:raise RuntimeError('QC failure '+name+' '+str(m))
 metrics[name]=m;out[name]=x;print(name, 'onset',first,'tail',m['last20msRMSDBFS'],'peak',m['truePeakDBTP'],'duration',m['seconds'], 'pitch',m.get('measuredPitchHz'))
for n,(duration,tp) in source_specs.items():
 q,trim=condition(source(n),duration,tp,pre=10,tail_ms=45)
 save(n,q,n,tp,trim)
rank=source('rank-source');root=freq_peak(rank)
for i,(note,mi,tp) in enumerate(zip(notes,midi,rank_targets),1):
 target=440*2**((mi-69)/12);ratio=target/root;frac=Fraction(float(1/ratio)).limit_denominator(5000)
 shifted=sig.resample_poly(rank,frac.numerator,frac.denominator,axis=0,window=('kaiser',9.0))
 # Sculpt increasingly luminous chime partials from the SAME Sound-recorded chime.
 # Play shorter copies at harmonic multiples, preserve the original fundamental.
 harmonic_levels=[[(2,-18),(3,-27)],[(2,-16),(3,-24)],[(2,-14),(3,-21),(4,-29)],[(2,-12),(3,-18),(4,-25)],[(2,-10),(3,-15),(4,-22),(5,-27)]][i-1]
 layers=[]
 for j,(harmonic,relative_db) in enumerate(harmonic_levels):
  frac_h=Fraction(float(1/(ratio*harmonic))).limit_denominator(5000)
  part=sig.resample_poly(rank,frac_h.numerator,frac_h.denominator,axis=0,window=('kaiser',9.0))
  part=part*10**(relative_db/20)
  delay=round((j+1)*SR*.0025)
  # alternate a small L/R emphasis so the glints don't obscure centre pitch.
  part=part*np.array([.98,1.02] if j%2 else [1.02,.98])
  count=min(len(part),len(shifted)-delay)
  if count>0:shifted[delay:delay+count]+=part[:count]
  layers.append({'harmonicMultiple':harmonic,'relativeLinearGainDB':relative_db,'offsetMilliseconds':(j+1)*2.5})
 q,trim=condition(shifted,.8,tp,pre=9,tail_ms=80)
 measured=freq_peak(q.astype(float)/32768);cents=1200*np.log2(measured/target)
 if abs(cents)>12:raise RuntimeError('pitch out of tune')
 save('rank'+str(i),q,'rank-source',tp,trim,{'note':note,'targetPitchHz':round(target,3),'measuredPitchHz':round(measured,3),'pitchDeviationCents':round(float(cents),2),'sourceDominantPitchHz':round(root,3),'resampleRatio':str(frac),'sourceDerivedHarmonicLayers':layers})
# Preserve all 7 source WAVs as exact copies in sources/; no model latent state in repo.
# Sequential audition set with explicit time offsets
order=['open','gather','rank1','rank2','rank3','rank4','rank5','burst','reveal-ssr','reveal-ur','form']
cursor=.3;playlist=[];pieces=[np.zeros((round(.3*SR),2))]
for n in order:
 playlist.append({'effect':n,'startsAt':round(cursor,3),'duration':len(out[n])/SR})
 pieces.extend([out[n],np.zeros((round(.26*SR),2))])
 cursor+=len(out[n])/SR+.26
demo=np.concatenate(pieces)
wavfile.write(OUT+'/QA-review.float.wav',SR,demo.astype(np.float32))
subprocess.run(['ffmpeg','-v','error','-y','-i',OUT+'/QA-review.float.wav','-c:a','libvorbis','-q:a','6',OUT+'/QA-sfx-review.ogg'],check=True)
# synthetic QA timeline only, not project event times: compare SSR and UR alternative mixes.
BGM=ROOT+'/../bgm'
length=15.;L=round(length*SR)
tracks={}
for n in ['base','energy','reveal']:
 raw=subprocess.check_output(['ffmpeg','-v','error','-i',BGM+'/Y1-01-bgm-'+n+'.ogg','-t','15.1','-f','f32le','-acodec','pcm_f32le','-'])
 tracks[n]=np.frombuffer(raw,'<f4').reshape(-1,2)[:L].astype(float)
t=np.arange(L)/SR
ramp=lambda start,end: np.clip((t-start)/(end-start),0,1)**2
# BG bus deliberately reduced for SFX presence; sound bus 0.85.
bgmusic=(tracks['base']+tracks['energy']*ramp(2.4,2.65)[:,None]+tracks['reveal']*ramp(9.9,10.15)[:,None])*.63
events0=[('open',.15),('gather',2.4),('rank1',4.55),('rank2',5.23),('rank3',5.91),('rank4',6.59),('rank5',7.27),('burst',8.2)]
mix_info={}
for variant in ['ssr','ur']:
 events=events0+[('reveal-'+variant,9.9),('form',13.0)]
 y=bgmusic.copy()
 for n,when in events:
  k=round(when*SR);a=out[n]*.85;y[k:min(L,k+len(a))]+=a[:min(len(a),L-k)]
 y[:4800]*=np.linspace(0,1,4800)[:,None];y[-12000:]*=np.linspace(1,0,12000)[:,None]
 wavfile.write(OUT+'/QA-mix-'+variant+'.float.wav',SR,y.astype(np.float32))
 f=OUT+'/QA-mix-'+variant+'.ogg'
 subprocess.run(['ffmpeg','-v','error','-y','-i',OUT+'/QA-mix-'+variant+'.float.wav','-c:a','libvorbis','-q:a','6',f],check=True)
 z=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',f,'-f','f32le','-acodec','pcm_f32le','-']),dtype='<f4').reshape(-1,2)
 mix_info[variant]={'durationSeconds':len(z)/SR,'truePeakDBTP':round(db(tpeak(z)),3),'peakDBFS':round(db(np.max(abs(z))),3),'bgmBusGain':.63,'sfxBusGain':.85,'events':[{'effect':n,'triggerSeconds':s} for n,s in events]}
 if mix_info[variant]['truePeakDBTP']>-1:raise RuntimeError('reference mix headroom')
 print('mix',variant,mix_info[variant]['truePeakDBTP'])
# waveform chart: clearly labelled and compact, not an image edit
fig,axs=plt.subplots(6,2,figsize=(13,10),facecolor='#101c26');axs=axs.ravel()
for ax,n in zip(axs,order):
 x=out[n];w=round(SR*.004);m=np.max(np.abs(x[:len(x)//w*w].reshape(-1,w,2)),axis=(1,2));tt=np.arange(len(m))*w/SR
 ax.fill_between(tt,0,m,color='#f3d27a',alpha=.9);ax.set_xlim(0,len(x)/SR);ax.set_ylim(0,.65)
 ax.set_facecolor('#162d38');ax.tick_params(labelsize=8,colors='#ced9d8')
 for sp in ax.spines.values():sp.set_color('#36515b')
 title=n+('   '+metrics[n]['note'] if 'note' in metrics[n] else '')+f"   {metrics[n]['truePeakDBTP']:.1f} dBTP"
 ax.set_title(title,fontsize=10,color='#f3d27a',loc='left',pad=4); ax.grid(axis='x',alpha=.2)
axs[-1].axis('off')
fig.suptitle('Y1-01 Zodiac audio cues | 48 kHz stereo',fontsize=15,color='#e9f2f0')
fig.tight_layout(rect=[0,0,1,.96]);fig.savefig(OUT+'/QA-waveforms.png',dpi=130,facecolor=fig.get_facecolor());plt.close(fig)
m={'theme':'Y1-01','audioSampleRate':SR,'channels':2,'processing':'Sound-generated audio edited only: lead-in trim, fades, gain; pitch-scaled single jade chime into D major pentatonic; source-derived harmonic layers increase with rank','sourceRankDominantHz':round(root,3),'effects':metrics,'reviewPlaylist':playlist,'syntheticTestMix':mix_info,'subjectiveListen':'pending; numerical QA does not replace playback on the game/actual mix library'}
open(OUT+'/QA-metrics.json','w').write(json.dumps(m,ensure_ascii=False,indent=2))
