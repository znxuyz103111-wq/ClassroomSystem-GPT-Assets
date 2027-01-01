from PIL import Image,ImageOps,ImageDraw
import numpy as np,random
random.seed(7)
def blank():return Image.new('RGBA',(4096,2048))
sky=blank();d=ImageDraw.Draw(sky,'RGBA')
for y in range(2048):
 c=[int(np.interp(y,[0,662,663,1300,1925,2048],v)) for v in [[50,240,20,29,110,254],[158,250,148,201,241,219],[245,255,199,214,221,154]]]
 d.line((0,y,4096,y),tuple(c))
for _ in range(10500):
 y=random.randrange(665,2010);x=random.randrange(4096)
 w=random.randrange(1,12+int((y-660)*.07))
 d.line((x,y,x+w,y+random.randint(-3,3)),(175,250,255),random.choice([1,1,2]))
for _ in range(48):
 x=random.randrange(4096);y=random.randrange(180,550)
 d.line((x,y,x+150,y),(229,253,255),2)
park,reef,parts=[Image.open(n+'.png') for n in ('park','reef','pearls')]
far,mid,near=blank(),blank(),blank()
far.alpha_composite(park.crop((0,0,1189,887)),(0,20))
far.alpha_composite(reef.resize((880,587)),(1608,204))
mid.alpha_composite(park.crop((1190,0,1774,887)),(3020,300))
for m in [0,1]:
 edge=reef if not m else ImageOps.mirror(reef)
 mid.alpha_composite(edge,(3500 if m else -940,1170))
for i in range(240):
 x=random.choice([1768,2328,2048]);y=775 if x!=2048 else 1705
 w=143 if y==775 else 597
 a=random.uniform(0,6.28)
 r=random.uniform(.95,1.18)
 u,v=x+np.cos(a)*r*w,y+np.sin(a)*r*w*.12
 ImageDraw.Draw(far if y==775 else near).line((u,v,u+random.randrange(2,48),v),(240,255,255,150),3)
near.alpha_composite(parts.crop((0,0,1774,460)).resize((1490,386)),(1303,1335))
for n,l,r in [('pearl',0,500),('wave',510,1250),('bubble',1270,1774)]:
 parts.crop((l,474,r,887)).save('Y1-07-'+n+'.png')
full=sky.copy()
for i in [far,mid,near]:full.alpha_composite(i)
y,x=np.ogrid[:1440,:2560]
v=np.exp(-((x-1280)/550)**2-((y-690)/500)**2)
hole=Image.fromarray(np.uint8([2,29,80]+v[:,:,None]*[193,225,175])).convert('RGBA')
hole.alpha_composite(reef,(512,150))
for m in [0,1]:
 hole.alpha_composite(ImageOps.mirror(reef) if m else reef,(1970 if m else -946,420))
full.convert('RGB').resize((900,450)).save('preview.jpg',quality=94)
for n,i in [('sky',sky.convert('RGB')),('far',far),('mid',mid),('near',near),('full',full.convert('RGB')),('cave',hole.convert('RGB'))]:
 p='Y1-07-'+n+'.webp'
 if n=='full':i.save(p,quality=98);continue
 i.save(p,lossless=True,method=3,exact=True)
 assert Image.open(p).tobytes()==i.tobytes()
