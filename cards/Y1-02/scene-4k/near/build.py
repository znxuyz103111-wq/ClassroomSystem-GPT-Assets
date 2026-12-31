from PIL import Image,ImageDraw,ImageOps,ImageFilter
import numpy as np, random,hashlib,json
from pathlib import Path
random.seed(2202)
W,H=4096,2048
sky=Image.open('../sky/Y1-02-sky.png')
p=Image.open('props.png')
near=Image.new('RGBA',(W,H))
d=ImageDraw.Draw(near)
for j in range(240):
 b=int(7*np.cos(j*.1)+random.randrange(7))
 d.line((0,1808+j,W,1808+j),(52+b,25+b,37+b))
for j in [1808,1813,1830,1860,1900,1955,2025]:
 d.line((0,j,W,j),(15,9,21),4)
 d.line((0,j+3,W,j+3),(148,76,43),2)
for X in range(-600,4700,240):
 d.line((X,1808,X+(X-2048)*.29,2048),(22,12,25),3)
for post,xy in [(False,(1503,1490)),(True,(3260,964))]:
 i=p.crop((920,0,1536,1024) if post else (0,550,1090,1024))
 A=np.array(i.getchannel(3),float)
 Y,X=np.indices(A.shape)
 A*=np.clip((np.where(Y>530,X-145,X-8) if post else 1088-X)/20,0,1)
 if not post:A*=np.clip(Y/40,0,1)
 i.putalpha(Image.fromarray(np.clip((A-65)*255/189,0,255).astype('uint8')))
 near.alpha_composite(i,xy)
 if post:near.alpha_composite(ImageOps.mirror(i),(W-xy[0]-i.width,xy[1]))
full=sky.convert('RGBA')
for l in ['far','mid']:
 path=Path('../'+l+'/Y1-02-'+l+'.png')
 full.alpha_composite(Image.open(path if path.exists() else '../'+l+'.png'))
full.alpha_composite(near)
full.resize((1024,512)).save('preview.webp',quality=93)
for n,i in [('near',near),('full',full.convert('RGB'))]:
 path='Y1-02-'+n+'.png';i.save(path);assert Image.open(path).tobytes()==i.tobytes()
from PIL import Image
def get(l):
 return Image.open(('' if l not in ['far','mid','sky'] else '../'+l+'/')+'Y1-02-'+l+'.png')
sky=get('sky')
near=get('near')
assert near.getchannel(3).getextrema()==(0,255)
assert near.crop((1229,0,2867,1490)).getbbox() is None
proof=Image.new('RGB',(768,384*3))
for k in [-1,0,1]:
 frame=sky.convert('RGBA')
 for l,dx in [('far',12),('mid',24),('near',64)]:
  frame.alpha_composite(get(l),(k*dx,0))
 if k==0:assert frame.convert('RGB').tobytes()==get('full').tobytes()
 proof.paste(frame.crop((152,76,3944,1972)).resize((768,384)),(0,(k+1)*384))
proof.save('parallax.webp',quality=91)
