from PIL import Image
import numpy as np, math, random
random.seed(349)
def fit(src,w,h):
 src.thumbnail((w-12,h-12),Image.Resampling.LANCZOS)
 out=Image.new('RGBA',(w,h))
 out.paste(src,((w-src.width)//2,(h-src.height)//2))
 return out
def save(i,n):
 p='Y1-05-'+n+'.png';i.save(p);assert Image.open(p).tobytes()==i.tobytes()
save(fit(Image.open('title.png'),1600,480),'title')
foil=Image.open('foil.png')
pack=foil.resize((1000,1480),Image.Resampling.LANCZOS)
a=np.array(pack);print(a[0,0],a[0,500]);a[:,:,3]=np.clip((a[:,:,3].astype(float)-160)*2.75,0,255)
pack=Image.fromarray(a)
save(pack,'pack')
save(pack.crop((0,0,1000,192)),'pack-top')
save(pack.crop((0,192,1000,1480)),'pack-body')
assert np.vstack([np.array(Image.open('Y1-05-pack-'+s+'.png')) for s in ['top','body']]).tobytes()==pack.tobytes()
from PIL import ImageDraw
src=Image.open('../scene-4k/Y1-05-shards.png' if __import__('os').path.exists('../scene-4k') else '../scene50/Y1-05-shards.png')
shard=src.crop((166,0,540,217))
particles=[(random.uniform(0,6.28),random.uniform(.48,1),random.uniform(-5,5),random.randint(12,56)) for _ in range(48)]
atlas=Image.new('RGBA',(4096,4096));frames=[]
for k in range(64):
 t=k/63;f=Image.new('RGBA',(512,512));d=ImageDraw.Draw(f)
 v=1-(1-t)**3
 for j in range(6):
  r=round((225-5*j)*v)
  d.ellipse((256-r,256-r,256+r,256+r),outline=(60,240,255,round(230*(1-t)**2/(1+j))),width=4)
 for a,r,s,w in particles:
  angle=a+.14*t*s
  x,y=math.cos(angle)*r*v*211,math.sin(angle)*r*v*211
  d.line((256+x*.72,256+y*.72,256+x,256+y),fill=(255,166,49,int(220*(1-t)**2)),width=2)
  i=shard.resize((w,w//2)).rotate(math.degrees(angle+s*t),Image.Resampling.BICUBIC,expand=True)
  i.putalpha(i.getchannel(3).point(lambda x:x*min(1,(1-t)*2.2)))
  f.alpha_composite(i,(round(256+x-i.width/2),round(256+y-i.height/2)))
 atlas.paste(f,(512*(k%8),512*(k//8)))
 bg=Image.new('RGB',(512,512),'#101e35');bg.paste(f,(0,0),f);frames.append(bg.resize((256,256)))
save(atlas,'fx-shock')
assert len({f.tobytes() for f in frames})==64
frames[0].save('replay.webp',save_all=True,append_images=frames[1:],duration=42,loop=1)
