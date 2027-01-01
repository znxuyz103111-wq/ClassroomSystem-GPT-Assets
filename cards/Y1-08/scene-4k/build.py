from PIL import Image,ImageDraw,ImageOps
import numpy as np,random
random.seed(8)
def blank():return Image.new('RGBA',(4096,2048))
y,x=np.ogrid[:2048,:4096]
def vortex(cx,cy,z):
 u=(x-cx)/z;v=(y-cy)/z
 r=np.hypot(u,v);a=np.arctan2(v,u)
 b=np.exp(-((r-270)/190)**2)
 c=(.5+.5*np.sin(4*a+r*.039+.6*np.sin(7*a+r*.08)))*b
 q=np.exp(-((v+u*.29)/450)**2)
 g=np.exp(-((r-185)/18)**2)
 return Image.fromarray(np.uint8(np.clip(np.stack([16+61*q+105*c+80*g,8+22*q+56*b+123*c+126*g,53+84*q+141*b+96*g],2),0,255)))
sky=vortex(2048,550,1)
def stars(bg):
 d=ImageDraw.Draw(bg)
 for _ in range(5500):
  u=random.randrange(bg.width);v=random.randrange(bg.height);r=random.choice([0,0,1,1,2])
  d.ellipse((u-r,v-r,u+r,v+r),fill=random.choice(['#ebf5ff','#9cbeef','#fac6f2']))
stars(sky)
portal=vortex(2048,1024,2.2).crop((768,304,3328,1744));stars(portal)
far=blank();d=ImageDraw.Draw(far)
for j,c in enumerate(['#3c286a','#9f86e0','#381854','#51eaff']):
 d.rounded_rectangle((240+j*24,-200,3856-j*24,1390-j*24),440,outline=c,width=24)
for v in range(1290,2048):
 b=int(40*np.cos((v-1310)/145))
 d.line((0,v,4096,v),(75+b,53+b,137+b))
for r in [915,955,1360,1400,1850,1900,2320,2360]:
 d.ellipse((2048-r,1520-r*.24,2048+r,1520+r*.24),outline='#4aeaff' if r%100 else '#241952',width=9)
mid=blank();wall=Image.open('nursery.png')
for m in [0,1]:
 mid.alpha_composite(ImageOps.mirror(wall) if m else wall,(4096-wall.width if m else 0,175))
near=blank();parts=Image.open('parts.png')
near.alpha_composite(parts.crop((0,0,1774,478)),(1161,1338))
for n,l,r in [('ring',0,851),('paw',851,1300),('star',1300,1774)]:parts.crop((l,481,r,887)).save('Y1-08-'+n+'.png')
y,x=np.ogrid[:1024,:768]
beam=np.zeros((1024,768,4),np.uint8);beam[:,:,:3]=[80,236,255]
beam[:,:,3]=np.clip((1-abs(x-384)/380)*(y/1024)*(170+60*np.cos(x/13)),0,255)
Image.fromarray(beam).save('Y1-08-beam.png')
full=sky.convert('RGBA')
for i in [far,mid,near]:full.alpha_composite(i)
full.convert('RGB').resize((860,430)).save('preview.jpg',quality=93)
for n,i in [('sky',sky),('far',far),('mid',mid),('near',near),('full',full.convert('RGB')),('wormhole',portal)]:
 p='Y1-08-'+n+'.webp';i.save(p,lossless=True,method=3,exact=True);assert Image.open(p).tobytes()==i.tobytes()
