from PIL import Image
import numpy as np, math, random
random.seed(349)
def fit(src,w,h):
 src.thumbnail((w-12,h-12),Image.Resampling.LANCZOS)
 out=Image.new('RGBA',(w,h))
 out.paste(src,((w-src.width)//2,(h-src.height)//2))
 return out
def save(i,n):
 p='Y1-09-'+n+'.png';i.save(p);assert Image.open(p).tobytes()==i.tobytes()
save(fit(Image.open('title.png'),1600,480),'title')
foil=Image.open('foil.png')
pack=foil.resize((1000,1480),Image.Resampling.LANCZOS)
a=np.array(pack);print(a[0,0],a[0,500]);a[:,:,3]=np.clip((a[:,:,3].astype(float)-160)*2.75,0,255)
pack=Image.fromarray(a)
save(pack,'pack')
save(pack.crop((0,0,1000,192)),'pack-top')
save(pack.crop((0,192,1000,1480)),'pack-body')
assert np.vstack([np.array(Image.open('Y1-09-pack-'+s+'.png')) for s in ['top','body']]).tobytes()==pack.tobytes()
from pathlib import Path
from PIL import ImageDraw,ImageFilter
src=Path('../scene-4k')
if not src.exists():src=Path('../scene54')
frames=[];atlas=Image.new('RGBA',(4096,4096))
flower=Image.open(src/'Y1-09-flower.png')
flies=[(random.random()*math.tau,random.randrange(60,210),random.random()*8) for _ in range(95)]
for k in range(64):
 t=k/63;f=Image.new('RGBA',(512,512));d=ImageDraw.Draw(f)
 for j,(a,r,p) in enumerate(flies):
  x=256+r*math.cos(a+t)*math.sqrt(t);y=290+r*math.sin(a+t)*math.sqrt(t)*.73-86*t
  b=2+math.sin(p+t*9)
  d.ellipse((x-b,y-b,x+b,y+b),(255,235,123,240))
 glow=f.filter(ImageFilter.GaussianBlur(4));glow.alpha_composite(f);f=glow
 for j in range(14):
  x=256+175*math.sin(j*2.4+t*2)*t;y=300-245*t+80*math.cos(j+3*t)
  i=flower.resize((48,42)).rotate(j*54+t*95,expand=True)
  f.alpha_composite(i,(int(x)-30,int(y)-30))
 f.putalpha(f.getchannel(3).point(lambda a:a*min(1,10*t,3*(1-t))))
 atlas.paste(f,(k%8*512,k//8*512))
 bg=Image.new('RGB',f.size,'#171a35');bg.paste(f,(0,0),f);frames.append(bg.resize((256,256)))
save(atlas,'fx-fireflies')
assert len({f.tobytes() for f in frames})==63
frames[0].save('replay.webp',save_all=True,append_images=frames[1:],duration=42,loop=1)
