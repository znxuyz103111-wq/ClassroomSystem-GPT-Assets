from pathlib import Path
import subprocess as s, numpy as np, json, hashlib,sys
from PIL import Image
for p in map(Path,sys.argv[1:]):
 v=json.loads(s.check_output(['ffprobe','-v','error','-show_streams','-of','json',p]))['streams']
 loop='loop' in p.name
 assert len(v)==1
 a=v[0];assert (a['width'],a['height'],a['r_frame_rate'],a['codec_name'])==(1920,960 if loop else 1080,'24/1','h264')
 b=s.check_output(['ffmpeg','-threads','2','-v','error','-xerror','-i',p,'-vf','scale=320:160' if loop else 'scale=320:180','-f','rawvideo','-pix_fmt','rgb24','-'])
 f=np.frombuffer(b,'u1').reshape(-1,160 if loop else 180,320,3)
 assert len(f)==(192 if loop else 240)
 d=np.abs(f.astype('i2')-np.roll(f,1,axis=0)).mean((1,2,3))
 q=dict(file=p.name,frames=len(f),sha256=hashlib.sha256(p.read_bytes()).hexdigest(),max_change=round(d[1:].max(),4),mean_change=round(d[1:].mean(),4),wrap=round(d[0],4) if loop else None)
 assert d[1:].mean()>0
 if loop:assert d[0]<max(1,d[1:].max()*2)
 else:Image.fromarray(np.hstack([f[i] for i in [22,63,96,110,152,187,229]])).resize((1120,90)).save(p.with_suffix('.jpg'),quality=93)
 print(q,flush=True);p.with_suffix('.json').write_text(json.dumps(q))
