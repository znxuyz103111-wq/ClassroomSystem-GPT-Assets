from PIL import Image
import numpy as np, math, random
random.seed(349)
def fit(src,w,h):
 src.thumbnail((w-12,h-12),Image.Resampling.LANCZOS)
 out=Image.new('RGBA',(w,h))
 out.paste(src,((w-src.width)//2,(h-src.height)//2))
 return out
def save(i,n):
 p='Y1-07-'+n+'.png';i.save(p);assert Image.open(p).tobytes()==i.tobytes()
save(fit(Image.open('title.png'),1600,480),'title')
foil=Image.open('foil.png')
pack=foil.resize((1000,1480),Image.Resampling.LANCZOS)
a=np.array(pack);print(a[0,0],a[0,500]);a[:,:,3]=np.clip((a[:,:,3].astype(float)-160)*2.75,0,255)
pack=Image.fromarray(a)
save(pack,'pack')
save(pack.crop((0,0,1000,192)),'pack-top')
save(pack.crop((0,192,1000,1480)),'pack-body')
assert np.vstack([np.array(Image.open('Y1-07-pack-'+s+'.png')) for s in ['top','body']]).tobytes()==pack.tobytes()
from pathlib import Path
src=Path('../scene-4k')
if not src.exists():src=Path('../scene52')
bubble,wave=[Image.open(src/('Y1-07-'+n+'.png')) for n in ['bubble','wave']]
frames=[];atlas=Image.new('RGBA',(4096,4096))
drops=[(random.uniform(-197,197),random.uniform(120,360),random.randrange(10,44)) for _ in range(64)]
for k in range(64):
 t=k/63
 f=Image.new('RGBA',(512,512))
 for j in range(6):
  u=j*math.pi/3+.8*t
  w=int(24+152*math.sin(t*math.pi))
  i=wave.resize((w,int(.61*w))).rotate(90-math.degrees(u),Image.Resampling.BICUBIC,expand=True)
  radius=132*(1-(1-t)**4)
  f.alpha_composite(i,(int(256+radius*math.cos(u)-i.width/2),int(238+radius*math.sin(u)-i.height/2)))
 for x,y,w in drops:
  u=t**.65
  f.alpha_composite(bubble.resize((w,w)),(int(256+x*u-w/2),int(272-y*u+162*t*t-w/2)))
 f.putalpha(f.getchannel(3).point(lambda a:a*min(1,10*t,3*(1-t))))
 atlas.paste(f,(k%8*512,k//8*512))
 bg=Image.new('RGB',f.size,'#125577');bg.paste(f,(0,0),f);frames.append(bg.resize((256,256)))
save(atlas,'fx-splash')
assert len({f.tobytes() for f in frames})==63
frames[0].save('replay.webp',save_all=True,append_images=frames[1:],duration=42,loop=1)
