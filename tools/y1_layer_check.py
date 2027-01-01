"""Run with repository root as working directory. Pillow and numpy required."""
from PIL import Image
from pathlib import Path
import numpy as np
for month in (3,*range(5,13)):
 m=f'Y1-{month:02d}'
 p=Path('cards')/m
 def read(name):
  im=Image.open(p/'scene-4k'/f'{m}-{name}.webp')
  assert im.size==(4096,2048)
  return im
 full=read('sky').convert('RGBA')
 assert full.getchannel(3).getextrema()==(255,255)
 for layer in ['far','mid','near']:
  im=read(layer)
  lo,hi=im.getchannel(3).getextrema();assert lo==0 and hi>=200;print(layer,hi)
  full.alpha_composite(im)
 diff=np.array(full.convert('RGB'),dtype='f')-np.array(read('full').convert('RGB'))
 err=float((diff**2).mean())
 print(m,'exact' if not err else round(10*np.log10(255**2/err),2))
 assert err<65
 def art(name):
  return Image.open(p/'art'/f'{m}-{name}.png')
 a=art('pack')
 assert a.size==(1000,1480) and art('title').size==(1600,480)
 for suffix,start,end in [('top',0,192),('body',192,1480)]:
  assert a.crop((0,start,1000,end)).tobytes()==art('pack-'+suffix).tobytes()
 atlas=Image.open(next((p/'art').glob(m+'-fx-*.png')))
 assert atlas.size==(4096,4096) and atlas.mode=='RGBA'
