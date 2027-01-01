from PIL import Image
import numpy as np, math, random
random.seed(349)
def fit(src,w,h):
 src.thumbnail((w-12,h-12),Image.Resampling.LANCZOS)
 out=Image.new('RGBA',(w,h))
 out.paste(src,((w-src.width)//2,(h-src.height)//2))
 return out
def save(i,n):
 p='Y1-03-'+n+'.png';i.save(p);assert Image.open(p).tobytes()==i.tobytes()
save(fit(Image.open('title.png'),1600,480),'title')
foil=Image.open('foil.png')
pack=Image.new('RGBA',(1000,1480))
for a,b,c,d in [(0,313,0,220),(1210,1536,1260,1480)]:
 pack.paste(foil.crop((0,a,1024,b)).resize((1000,d-c),Image.Resampling.LANCZOS),(0,c))
# repeat narrow matching satin stripe in the middle, no enlargement
for a,b,c in [(313,810,220),(810,881,717),(881,810,788),(810,1210,859),(1210,1209,1259)]:
 i=foil.crop((0,min(a,b),1024,max(a,b))).resize((1000,abs(b-a)))
 if b<a:i=i.transpose(Image.Transpose.FLIP_TOP_BOTTOM)
 pack.paste(i,(0,c))
save(pack,'pack')
top,body=pack.crop((0,0,1000,192)),pack.crop((0,192,1000,1480))
save(top,'pack-top');save(body,'pack-body')
assert np.vstack([np.array(top),np.array(body)]).tobytes()==pack.tobytes()
src=Image.open('flowers.png')
for n,l,r,size in [('bud',0,652,640),('bloom',652,1550,768),('petal',1550,2172,512)]:
 obj=fit(src.crop((l,0,r,724)),size,size)
 save(obj,n)
atlas=Image.new('RGBA',(4096,4096));frames=[]
particles=[(random.uniform(0,6.28),random.uniform(.5,1),random.uniform(.6,1.3),random.randint(15,46)) for i in range(86)]
for k in range(64):
 t=k/63;f=Image.new('RGBA',(512,512))
 for a,r,s,w in particles:
  angle=a+7*t*s
  radius=r*(12+206*(1-(1-t)**2))
  size=max(2,round(w*min(1,.12+t*6)))
  i=obj.resize((size,size)).rotate(math.degrees(angle*2),Image.Resampling.BICUBIC,expand=True)
  i.putalpha(i.getchannel(3).point(lambda x:x*min(1,(1-t)*3)))
  f.alpha_composite(i,(round(256+radius*math.cos(angle)-i.width/2),round(248+radius*math.sin(angle)*.86+30*t*t-i.height/2)))
 atlas.paste(f,(512*(k%8),512*(k//8)))
 bg=Image.new('RGB',(512,512),'#234144');bg.paste(f,(0,0),f);frames.append(bg.resize((256,256)))
save(atlas,'fx-vortex')
assert len({f.tobytes() for f in frames})==64
frames[0].save('replay.webp',save_all=True,append_images=frames[1:],duration=42,loop=1)
