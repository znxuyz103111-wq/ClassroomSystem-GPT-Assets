from PIL import Image
import numpy as np, math, random
random.seed(349)
def fit(src,w,h):
 src.thumbnail((w-12,h-12),Image.Resampling.LANCZOS)
 out=Image.new('RGBA',(w,h))
 out.paste(src,((w-src.width)//2,(h-src.height)//2))
 return out
def save(i,n):
 p='Y1-12-'+n+'.png';i.save(p);assert Image.open(p).tobytes()==i.tobytes()
save(fit(Image.open('title.png'),1600,480),'title')
foil=Image.open('foil.png')
pack=foil.resize((1000,1480),Image.Resampling.LANCZOS)
a=np.array(pack);print(a[0,0],a[0,500]);a[:,:,3]=np.clip((a[:,:,3].astype(float)-160)*2.75,0,255)
pack=Image.fromarray(a)
save(pack,'pack')
save(pack.crop((0,0,1000,192)),'pack-top')
save(pack.crop((0,192,1000,1480)),'pack-body')
assert np.vstack([np.array(Image.open('Y1-12-pack-'+s+'.png')) for s in ['top','body']]).tobytes()==pack.tobytes()
from pathlib import Path
from PIL import ImageDraw,ImageFilter
src=Path('../scene-4k')
if not src.exists():src=Path('../scene57')
frames=[];atlas=Image.new('RGBA',(4096,4096))
for k in range(64):
 t=k/63;f=Image.new('RGBA',(512,512));d=ImageDraw.Draw(f)
 for j in range(55):
  a=j*2.4+t*1.5;r=(110+j*2)*(2*t-t*t)
  x=256+r*math.cos(a);y=256+r*math.sin(a)+40*(t*t-t)
  d.ellipse((x-3,y-3,x+3,y+3),'#9affe4')
 f=f.filter(ImageFilter.GaussianBlur(5));d=ImageDraw.Draw(f)
 for j in range(55):
  a=j*2.4+t*1.5;r=(110+j*2)*(2*t-t*t)
  x=256+r*math.cos(a);y=256+r*math.sin(a)+40*(t*t-t)
  d.ellipse((x-2,y-2,x+2,y+2),'#ffffff')
  if j%3:continue
  if j%2:
   path=[(x+8*math.sin(i*.23+10*t),y+i-22) for i in range(44)]
   d.line(path,'#ffdb86',8);d.line(path,'#de1334',5)
  else:
   for b in range(6):
    c=a+b*math.pi/3
    d.line((x,y,x+17*math.cos(c),y+17*math.sin(c)),'white',2)
    for z in [-1,1]:
     u=x+9*math.cos(c);v=y+9*math.sin(c)
     d.line((u,v,u+6*math.cos(c+z),v+6*math.sin(c+z)),'#bdfaff',2)
 f.putalpha(f.getchannel(3).point(lambda a:a*min(1,10*t,3*(1-t))))
 atlas.paste(f,(k%8*512,k//8*512))
 bg=Image.new('RGB',f.size,'#171a35');bg.paste(f,(0,0),f);frames.append(bg.resize((256,256)))
save(atlas,'fx-snow')
assert len({f.tobytes() for f in frames})==63
frames[0].save('replay.webp',save_all=True,append_images=frames[1:],duration=42,loop=1)
