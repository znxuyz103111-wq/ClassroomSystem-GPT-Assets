from PIL import Image,ImageDraw,ImageOps,ImageFilter
import numpy as np,random
random.seed(31)
W,H=4096,2048
sky=Image.new('RGB',(W,H))
d=ImageDraw.Draw(sky)
for y in range(H):
 stops=[0,620,790,1050,2048]
 colors=[(103,182,212),(255,246,207),(207,228,152),(137,188,104),(49,112,83)]
 d.line((0,y,W,y),tuple(int(np.interp(y,stops,c)) for c in zip(*colors)))
for y in range(760,H):
 w=int(26+(y-760)*.72)
 d.line((2048-w,y,2048+w,y),(251,222,183))
for _ in range(13000):
 y=random.randrange(800,H);x=random.randrange(W)
 if abs(x-2048)<(y-760)*.7:continue
 d.ellipse((x,y,x+random.randrange(5,34),y+7),random.choice(['#efdb78','#ffffdc','#679f6b','#aae196']))
sky=sky.filter(ImageFilter.GaussianBlur(4))
d=ImageDraw.Draw(sky,'RGBA')
for _ in range(8500):
 y=random.randrange(760,H);x=random.randrange(W)
 r=int(1+(y-760)*random.random()/100)
 d.ellipse((x,y,x+r*2,y+r),random.choice([(255,251,227,135),(246,159,177,156),(198,112,111,49)]))
for k in range(80):
 x=random.randint(900,3000);y=random.randrange(970,H)
 d.ellipse((x-200,y,x+200,y+8),(255,255,235,60))
sky=sky.filter(ImageFilter.GaussianBlur(1.5))
arch,tree,grass=[Image.open(f+'.png') for f in ['arch','tree','grass']]
def blank():return Image.new('RGBA',(W,H))
def put(bg,i,x,y,w,mirror=False,opacity=1):
 assert w<=i.width
 if mirror:i=ImageOps.mirror(i)
 i=i.resize((w,round(w*i.height/i.width)),Image.Resampling.LANCZOS)
 if opacity<1:i.putalpha(i.getchannel(3).point(lambda a:a*opacity))
 bg.alpha_composite(i,(x,y))
a=np.array(tree);yy,xx=np.indices(a.shape[:2]);a[:,:,3]=(a[:,:,3]*np.clip(xx/125,0,1)*np.clip((1535-yy)/125,0,1)).astype("uint8");soft=Image.fromarray(a)
far=blank()
for x,y,w,m in [(510,17,625,0),(2960,23,630,1),(980,96,550,0),(2550,70,555,1),(115,33,710,0),(3290,15,754,1)]:
 put(far,soft,x,y,w,m,.58)
for w,alpha in [(360,.25),(630,.58),(960,1)]:
 put(far,arch,2048-w//2,728-int(w*.48),w,False,alpha)
mid=blank()
for m in [0,1]:
 put(mid,soft,4096-944 if m else -80,-80,1024,m)
 put(mid,soft,4096-1450 if m else 650,0,800,m,.94)
put(mid,arch,1280,14,1536,True)
near=blank()
bank=grass.crop((0,500,1774,850))

for m in [0,1]:
 for i in range(10):
  w=1230+55*i
  x=1690-i*55-w
  g=bank.resize((w,int(w*.197)))
  a=np.array(g);y,xs=np.indices(a.shape[:2])
  a[:,:,3]=(a[:,:,3]*np.clip((w-xs-10)/130,0,1)*np.clip((len(a)-y-5)/42,0,1)*np.clip(xs/100,0,1)).astype('uint8')
  g=Image.fromarray(a).rotate(12+i%3,expand=True,resample=Image.Resampling.BICUBIC)
  near.alpha_composite(ImageOps.mirror(g) if m else g,(W-g.width-x if m else x,890+i*115))
put(near,grass.crop((0,0,1774,477)),1260,1300,1576)
full=sky.convert('RGBA')
for i in (far,mid,near):full.alpha_composite(i)
full.convert('RGB').resize((960,480)).save('test.jpg',quality=93)
gate=sky.crop((768,0,3328,1440)).convert('RGBA')
for m in [0,1]:
 put(gate,soft,2560-960 if m else 0,-80,960,m)
 put(gate,soft,2560-1090 if m else 290,0,800,m,.85)
for w,alpha in [(570,.25),(980,.58),(1536,1)]:
 put(gate,arch,1280-w//2,740-int(w*.48),w,False,alpha)
for n,i in [('sky',sky),('far',far),('mid',mid),('near',near),('full',full.convert('RGB')),('tunnel',gate.convert('RGB'))]:
 p='Y1-03-'+n+'.webp'
 if n=='full':
  i.save(p,quality=98,method=5);continue
 i.save(p,lossless=True,exact=True,method=3)
 assert Image.open(p).tobytes()==i.tobytes()
