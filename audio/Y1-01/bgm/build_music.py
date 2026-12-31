import numpy as np, scipy.signal as sig, scipy.ndimage as nd
from scipy.io import wavfile
import itertools, os, json, subprocess
SR=48000; BPM=84; n16=round(SR*60/BPM*4*16); total=round(SR*60/BPM*4*64)
ROOT=os.path.dirname(os.path.realpath(__file__)); OUT=ROOT+'/bgm'; os.makedirs(OUT,exist_ok=True)
spec={'base':{'shift_ms':-47.5,'gain_db':5.2},'energy':{'shift_ms':2.5,'gain_db':24},'reveal':{'shift_ms':36,'gain_db':11.8,'limit_db':-6.0}}
def db(x): return 20*np.log10(max(1e-12,float(x)))
def rms(x): return np.sqrt(np.mean(x*x))
def pstats(x): return {'peak_dBFS':round(db(np.max(np.abs(x))),3),'rms_dBFS':round(db(rms(x)),3),'boundary_step_dBFS':round(db(np.max(np.abs(x[0]-x[-1]))),3),'peak_abs':float(np.max(np.abs(x)))}
def truepeak(x):
 # Fourfold oversample; blocks with overlap account for inter-sample peaks.
 peak=0.0
 for b in range(0,len(x),SR*10):
  lo=max(0,b-128);hi=min(len(x),b+SR*10+128)
  z=sig.resample_poly(x[lo:hi],4,1,axis=0)
  peak=max(peak,float(np.max(np.abs(z[(b-lo)*4:min(len(z),(min(len(x),b+SR*10)-lo)*4)]))))
 return peak
def frms_db(x):return db(rms(x))
def fade(x,n):
 # tame low-level tail/start at the source splice; no hard cut, same duration.
 ramp=.5-.5*np.cos(np.linspace(0,np.pi,n))
 x[:n]*=ramp[:,None];x[-n:]*=ramp[::-1,None]
 return x
loops={};info={}
for name,setting in spec.items():
 sr,data=wavfile.read(ROOT+'/sources/'+name+'.wav');assert sr==SR and data.shape[1]==2
 y=data.astype(np.float64)/32768
 old=len(y); xx=np.linspace(0,old-1,n16); x=np.stack([np.interp(xx,np.arange(old),y[:,c]) for c in range(2)],axis=1)
 x=fade(x,round(SR*.018))
 shift=round(SR*setting['shift_ms']/1000);x=np.roll(x,shift,axis=0)
 x*=10**(setting['gain_db']/20)
 if 'limit_db' in setting:
  # 30 ms lookahead/hold, 4ms Gaussian smoothing; no sample clipping.
  cap=10**(setting['limit_db']/20)
  envelope=nd.maximum_filter1d(np.max(abs(x),axis=1),size=round(SR*.060)+1,mode='wrap')
  gain=np.minimum(1,(cap*.98)/np.maximum(envelope,1e-9))
  gain=nd.gaussian_filter1d(gain,sigma=SR*.004,mode='wrap')
  x*=gain[:,None]
  if np.max(abs(x))>cap: x*=cap/np.max(abs(x))
  setting['max_gain_reduction_dB']=round(db(np.min(gain)),3)
 loops[name]=x;info[name]={'sourceSamples':old,'sourceDuration':old/SR,'processing':setting,'sixteenBarSamples':len(x),'sixteenBarDuration':len(x)/SR,'preMaster':pstats(x)}
# All 7 possible simultaneous full-gain combinations; coherent input never clips.
mixes={}
for k in range(1,4):
 for ns in itertools.combinations(loops,k):
  mix=sum(loops[n] for n in ns);mixes['+'.join(ns)]={**pstats(mix),'true_peak_dBTP':round(db(truepeak(mix)),3)}
worst=max(v['true_peak_dBTP'] for v in mixes.values()); master=min(0,-2.2-worst)
gain=10**(master/20)
# source is 16-bar musical motif. Four 16-bar synchronized repetitions.
# All samples share 64-bar musical grid; final 1 sample is trimmed from 4*N16.
# Slight gain arcs over repeated 16-bar phrases are arrangement dynamics, not new melodies.
# Keep base consistent, energy/reveal vary slightly to avoid exact repeated full-gain feel.
# Start and end gain match: at 0 and 64-bar boundary, same gain.
for name,x in loops.items():
 x=x*gain
 y=np.tile(x,(4,1))[:total]
 # slow periodic phrase-level dynamics with unity near boundaries, small enough to preserve mix safety
 t=np.arange(total)/total
 if name=='energy': y*= (0.94+0.04*np.cos(2*np.pi*t)+0.02*np.cos(4*np.pi*t))[:,None]
 if name=='reveal': y*= (0.96+0.025*np.cos(2*np.pi*t)+0.015*np.cos(4*np.pi*t))[:,None]
 # no dither here, preserve exact near-zero seam; OGG float input
 wavfile.write(OUT+'/Y1-01-bgm-'+name+'.float.wav',SR,y.astype(np.float32))
 info[name]['master']=pstats(y)
 info[name]['master']['true_peak_dBTP']=round(db(truepeak(y)),3)
 print(name,'samples',len(y),'stats',info[name]['master'])
 # OGG Vorbis 48k stereo
 subprocess.run(['ffmpeg','-v','error','-y','-i',OUT+'/Y1-01-bgm-'+name+'.float.wav','-c:a','libvorbis','-q:a','6','-ar','48000','-ac','2','-metadata','title=Y1-01 '+name,OUT+'/Y1-01-bgm-'+name+'.ogg'],check=True)
 # preserve original sound rendering losslessly with FLAC
 subprocess.run(['ffmpeg','-v','error','-y','-i',ROOT+'/sources/'+name+'.wav','-c:a','flac', '-compression_level','8',OUT+'/source-'+name+'.flac'],check=True)
# decode final OGGs before approving, exact length check and all subset mix peaks
final={}
for name in loops:
 f=OUT+'/Y1-01-bgm-'+name+'.ogg'
 raw=subprocess.check_output(['ffmpeg','-v','error','-i',f,'-f','f32le','-acodec','pcm_f32le','-'])
 z=np.frombuffer(raw,dtype='<f4').reshape(-1,2)
 if len(z)!=total: raise RuntimeError(f'{name} decoded {len(z)} samples, expected {total}')
 final[name]=z
 info[name]['decodedOGG']={**pstats(z),'true_peak_dBTP':round(db(truepeak(z)),3),'samples':len(z)}
 print('decoded',name,info[name]['decodedOGG'])
mixed={}
for k in range(1,4):
 for ns in itertools.combinations(final,k):
  z=sum(final[n] for n in ns);mixed['+'.join(ns)]={**pstats(z),'true_peak_dBTP':round(db(truepeak(z)),3)}
  print('mix', '+'.join(ns),mixed['+'.join(ns)])
  if np.max(np.abs(z))>=1 or mixed['+'.join(ns)]['true_peak_dBTP']>-.5: raise RuntimeError('final clipping or too little headroom')
# progressive preview 0–8s base, 8–16s energy, 16–24s reveal (fade 0.5 s)
L=24*SR;t=np.arange(L)/SR; ramp=lambda a,b: np.clip((t-a)/(b-a),0,1)**2
qa=final['base'][:L]+final['energy'][:L]*ramp(8,8.5)[:,None]+final['reveal'][:L]*ramp(16,16.5)[:,None]
qa=fade(qa,round(SR*.1));wavfile.write(OUT+'/qa-progressive.wav',SR,qa.astype(np.float32))
subprocess.run(['ffmpeg','-v','error','-y','-i',OUT+'/qa-progressive.wav','-c:a','libvorbis','-q:a','5',OUT+'/QA-progressive-mix.ogg'],check=True)
# loop joint preview (last 4 s + first 4 s)
mix=sum(final.values());joint=np.concatenate([mix[-4*SR:],mix[:4*SR]])
wavfile.write(OUT+'/qa-joint.wav',SR,joint.astype(np.float32))
subprocess.run(['ffmpeg','-v','error','-y','-i',OUT+'/qa-joint.wav','-c:a','libvorbis','-q:a','5',OUT+'/QA-loop-joint.ogg'],check=True)
# boundary sample step is measured relative to typical within-track changes
edge_stats={}
for name,z in list(final.items())+[('all',mix)]:
 diff=np.max(np.abs(np.diff(z[:SR*2],axis=0)),axis=1)
 edge=np.max(np.abs(z[0]-z[-1]));edge_stats[name]={'joinStep_dBFS':round(db(edge),3),'withinFirst2s_p95Step_dBFS':round(db(np.percentile(diff,95)),3),'joinStepVs95th_percent':round(float(100*edge/(np.percentile(diff,95)+1e-12)),3)}
 print('boundary',name,edge_stats[name])
metrics={'sampleRate':SR,'channels':2,'bpm':BPM,'meter':'4/4','bars':64,'durationSeconds':total/SR,'exactSamples':total,'sourceMotifBars':16,'sectionSamples':n16,'wholeTrackMasterGainDb':round(master,3),'preMasterCombinations':mixes,'layers':info,'decodedMixCombinations':mixed,'loopBoundary':edge_stats,'arrangement':'four synchronized copies of generated 16-bar motif; subtle periodic energy/reveal gain variation only','auditionStatus':'numerical analysis and exported listening previews; subjective listening/real game sync pending'}
open(OUT+'/QA-metrics.json','w').write(json.dumps(metrics,indent=2,ensure_ascii=False))
