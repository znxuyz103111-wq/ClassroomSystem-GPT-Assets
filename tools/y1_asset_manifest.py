from pathlib import Path
from PIL import Image
import json,hashlib,subprocess,sys
root=Path(sys.argv[1])
m=sys.argv[2]
assets=[]
for kind in ['cards','audio']:
 for p in sorted((root/kind/m).rglob(m+'-*')):
  if p.suffix not in ['.png','.webp','.ogg','.wav'] or not p.is_file():continue
  if m=='Y1-02' and p.stem[len(m)+1:] not in 'sky far mid near full sky-wide pack pack-top pack-body shell lantern fx-peony fx-willow fx-dragon title'.split() and not p.stem.startswith((m+'-bgm-',m+'-sfx-')):continue
  b=p.read_bytes()
  item=dict(path=p.relative_to(root).as_posix(),bytes=len(b),sha256=hashlib.sha256(b).hexdigest(),blob=hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest())
  if p.suffix in ('.png','.webp'):
   im=Image.open(p)
   im.load()
   item.update(size=im.size,mode=im.mode)
  else:
   meta=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries','stream=sample_rate,channels,duration_ts','-of','json',str(p)]))['streams'][0]
   assert meta['sample_rate']=='48000'
   item.update(meta)
  assets.append(item)
assert len({Path(i['path']).name for i in assets})==len(assets)
if m=='Y1-02':assert len(assets)==27
print(json.dumps(assets,indent=2))
