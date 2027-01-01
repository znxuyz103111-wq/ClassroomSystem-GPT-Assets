from PIL import Image,ImageDraw,ImageOps,ImageFilter
import numpy as np,random
random.seed(10)
def blank():return Image.new('RGBA',(4096,2048))
def clean(p):
 a=np.array(Image.open(p+'.png'));a[:,:,3]=np.clip((a[:,:,3].astype(float)-145)*2.32,0,255)
 return Image.fromarray(a)
def hall(w,h):
 y,x=np.ogrid[:h,:w];u=x-w/2
 g=np.exp(-np.hypot(u,y-h*.35)/660)
 a=np.array([14,9,31]+g[:,:,None]*[29,130,180])
 a+=np.cos(u[:,:,None]/14)*3
 v=np.maximum(1,y-h*.41)
 board=(np.floor(u*2/v)+np.floor(3200/v))%2
 a=np.where((y>h*.52)[:,:,None],a*.75+board[:,:,None]*14,a)
 a+=np.where((abs(u)<v*.76)&(y>h*.52),30,0)[:,:,None]*[.2,.85,1]
 return Image.fromarray(np.uint8(a))
sky=hall(4096,2048);close=hall(2560,1440)
far=blank();mid=blank();near=blank()
door=clean('door');door.thumbnail((1290,1356));close.paste(door,((2560-door.width)//2,720-door.height//2),door)
door.thumbnail((740,835));far.alpha_composite(door,(2048-door.width//2,280))
wall=clean('wall')
for side in [0,1]:
 s=wall.copy();s.thumbnail((770,1080))
 far.alpha_composite(s,(885 if not side else 3211-s.width,80))
 mid.alpha_composite(wall,(0 if not side else 4096-wall.width,0))
 wall=ImageOps.mirror(wall)
d=ImageDraw.Draw(sky)
for r in range(510,1600,58):
 d.arc((2048-r,650-r,2048+r,650+r),180,357,'#9d764f',3)
for r in [830,862,905,1300]:
 d.ellipse((2048-r,1510-r*.22,2048+r,1510+r*.22),outline='#9d764f',width=5)
d=ImageDraw.Draw(mid)
for j in range(470):
 x=random.randrange(4096);y=random.randrange(1830);r=random.randrange(1,4)
 d.ellipse((x-r,y-r,x+r,y+r),fill=(254,222,144,155))
parts=clean('parts')
near.alpha_composite(parts.crop((0,0,1536,478)),(1280,1240))
for n,l,r in [('circle',0,578),('page',578,974),('book',974,1536)]:parts.crop((l,490,r,1024)).save('Y1-11-'+n+'.png')

full=sky.convert('RGBA')
for i in [far,mid,near]:full.alpha_composite(i)
full.convert('RGB').resize((880,440)).save('preview.jpg',quality=95)
for n,i in [('sky',sky),('far',far),('mid',mid),('near',near),('full',full.convert('RGB')),('door',close)]:
 p='Y1-11-'+n+'.webp';i.save(p,lossless=True,method=3,exact=True);assert Image.open(p).tobytes()==i.tobytes()
