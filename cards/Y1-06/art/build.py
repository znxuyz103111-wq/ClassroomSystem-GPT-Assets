from PIL import Image
import numpy as np, math, random
random.seed(349)
def fit(src,w,h):
 src.thumbnail((w-12,h-12),Image.Resampling.LANCZOS)
 out=Image.new('RGBA',(w,h))
 out.paste(src,((w-src.width)//2,(h-src.height)//2))
 return out
def save(i,n):
 p='Y1-06-'+n+'.png';i.save(p);assert Image.open(p).tobytes()==i.tobytes()
save(fit(Image.open('title.png'),1600,480),'title')
foil=Image.open('foil.png')
pack=foil.resize((1000,1480),Image.Resampling.LANCZOS)
a=np.array(pack);print(a[0,0],a[0,500]);a[:,:,3]=np.clip((a[:,:,3].astype(float)-160)*2.75,0,255)
pack=Image.fromarray(a)
save(pack,'pack')
save(pack.crop((0,0,1000,192)),'pack-top')
save(pack.crop((0,192,1000,1480)),'pack-body')
assert np.vstack([np.array(Image.open('Y1-06-pack-'+s+'.png')) for s in ['top','body']]).tobytes()==pack.tobytes()
from PIL import ImageDraw
src=Image.open('objects.png')
for n,r in [('compass',(4,0,804,724)),('needle',(960,0,1220,680)),('feather',(1450,0,2172,724))]:
 i=src.crop(r);save(i,n)
feather=i
frames=[];atlas=Image.new('RGBA',(4096,4096))
for k in range(64):
 f=Image.new('RGBA',(512,512));t=k/63;d=ImageDraw.Draw(f)
 for arm in range(3):
  def point(s):
   a=arm*2.094+s*8+t*7
   r=210*s*(1-(1-t)**4)
   return round(256+r*math.cos(a)),round(256+r*math.sin(a)*.65-85*s+42)
  for j in range(115):
   d.line([point(j/115),point((j+1)/115)],(201,250,255,round(245*math.sin(math.pi*t)*j/115)),width=2+j//45)
  for j in range(9):
   s=(j+.5)/9;x,y=point(s);w=round(14+32*s)
   i=feather.resize((w,w)).rotate(-math.degrees(arm*2.094+s*8+t*7)+90,Image.Resampling.BICUBIC,expand=True)
   i.putalpha(i.getchannel(3).point(lambda a:a*min(1,8*t,4*(1-t))))
   f.alpha_composite(i,(x-i.width//2,y-i.height//2))
 atlas.paste(f,(k%8*512,k//8*512))
 bg=Image.new('RGB',f.size,'#115d99');bg.paste(f,(0,0),f);frames.append(bg.resize((256,256)))
save(atlas,'fx-cyclone')
assert len({f.tobytes() for f in frames})==63
frames[0].save('replay.webp',save_all=True,append_images=frames[1:],duration=42,loop=1)
