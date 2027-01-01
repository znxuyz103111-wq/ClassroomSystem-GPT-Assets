from PIL import Image
import numpy as np, math, random
random.seed(349)
def fit(src,w,h):
 src.thumbnail((w-12,h-12),Image.Resampling.LANCZOS)
 out=Image.new('RGBA',(w,h))
 out.paste(src,((w-src.width)//2,(h-src.height)//2))
 return out
def save(i,n):
 p='Y1-08-'+n+'.png';i.save(p);assert Image.open(p).tobytes()==i.tobytes()
save(fit(Image.open('title.png'),1600,480),'title')
foil=Image.open('foil.png')
pack=foil.resize((1000,1480),Image.Resampling.LANCZOS)
a=np.array(pack);print(a[0,0],a[0,500]);a[:,:,3]=np.clip((a[:,:,3].astype(float)-160)*2.75,0,255)
pack=Image.fromarray(a)
save(pack,'pack')
save(pack.crop((0,0,1000,192)),'pack-top')
save(pack.crop((0,192,1000,1480)),'pack-body')
assert np.vstack([np.array(Image.open('Y1-08-pack-'+s+'.png')) for s in ['top','body']]).tobytes()==pack.tobytes()
from pathlib import Path
from PIL import ImageDraw
src=Path('../scene-4k')
if not src.exists():src=Path('../scene53')
star=Image.open(src/'Y1-08-star.png')
frames=[];atlas=Image.new('RGBA',(4096,4096))
stars=[(random.random()*6.28,random.uniform(40,224),random.randint(6,47)) for _ in range(125)]
for k in range(64):
 t=k/63;f=Image.new('RGBA',(512,512));d=ImageDraw.Draw(f)
 for j,(a,r,w) in enumerate(stars):
  a+=t*.52
  x,y=256+r*math.cos(a)*(1-(1-t)**4),256+r*math.sin(a)*(1-(1-t)**4)
  if j%3:
   s=w*.32
   d.polygon([(x-s,y),(x+s,y-s),(x+s*.6,y+s)],fill=(87,241,255,150),outline='white')
  else:
   i=star.resize((w,w)).rotate(180*t,expand=True,resample=Image.Resampling.BICUBIC)
   f.alpha_composite(i,(round(x-i.width/2),round(y-i.height/2)))
 f.putalpha(f.getchannel(3).point(lambda a:a*min(1,12*t,2*(1-t))))
 atlas.paste(f,(k%8*512,k//8*512))
 bg=Image.new('RGB',f.size,'#151036');bg.paste(f,(0,0),f);frames.append(bg.resize((256,256)))
save(atlas,'fx-stardust')
assert len({f.tobytes() for f in frames})==63
frames[0].save('replay.webp',save_all=True,append_images=frames[1:],duration=42,loop=1)
