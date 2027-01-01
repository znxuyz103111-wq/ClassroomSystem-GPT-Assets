from PIL import Image,ImageDraw,ImageOps,ImageFilter
import numpy as np
W,H=4096,2048
def layer():return Image.new('RGBA',(W,H))
door=Image.open('door.png')
a=np.array(door)
a[:,:,3]=np.clip((a[:,:,3].astype(float)-140)*2.5,0,255)
a[a[:,:,:3].min(2)>218]=0
door=Image.fromarray(a)
parts=Image.open('parts.png')
sky=Image.new('RGB',(W,H),'#101428')
d=ImageDraw.Draw(sky)
for y in range(980):
 v=y/980
 d.line((0,y,W,y),(int(40+200*v**3),int(138+110*v),int(218+37*v)))
for y in range(980,H):
 v=(y-980)/1068
 d.line((0,y,W,y),(int(56-35*v),int(92-70*v),int(125-84*v)))
for x in range(-8200,13000,520):
 d.line((2048+(x-2048)*.19,980,x,2048),'#182237',7)
for j in range(16):
 y=980+int(1068*(j/16)**2)
 d.line((0,y,W,y),'#121d35',6)
 d.line((0,y+4,W,y+4),'#587693',2)
for s in [-1,1]:
 for dist,w,c in [(1030,190,'#101729'),(1030,114,'#59657a'),(1030,66,'#13203b'),(1030,14,'#6dfdff'),(1300,32,'#ffb023')]:
  d.polygon([(2048+s*(dist+q*w)*v,y) for q,v,y in [(-1,.19,980),(1,.19,980),(1,1,2048),(-1,1,2048)]],fill=c)
far=layer()
for s in [-1,1]:
 for i in range(9):
  x=2048+s*(515+i*207)
  d=ImageDraw.Draw(far)
  d.rectangle((x-105,0,x+105,980),fill='#16243e',outline='#415373',width=7)
  for j in range(10):
   y=85*j+38
   d.rectangle((x-77,y,x+77,y+65),fill='#0b1325',outline='#32405a',width=5)
   d.rectangle((x-67,y+5,x+10,y+9),fill='#6be4ff' if j%4 else '#ff7c25')
far.alpha_composite(door,(1280,0))
mid=layer()
wall=Image.open('wall.png')
a=np.array(wall)
y,x=np.indices(a.shape[:2])
a[:,:,3]=(a[:,:,3]*np.clip((wall.width-x)/150,0,1)*np.clip((wall.height-y)/62,0,1)).astype('uint8')
wall=Image.fromarray(a)
for m in [0,1]:
 mid.alpha_composite(ImageOps.mirror(wall) if m else wall,(2750 if m else -326,116))
near=layer()
near.alpha_composite(parts.crop((0,0,1774,439)),(1161,1350))
full=sky.convert('RGBA')
for i in [far,mid,near]:full.alpha_composite(i)
full.convert('RGB').resize((960,480)).save('test.jpg',quality=95)
for n,i in [('sky',sky),('far',far),('mid',mid),('near',near),('full',full.convert('RGB')),('launch',full.crop((768,0,3328,1440)).convert('RGB'))]:
 p='Y1-05-'+n+'.webp'
 i.save(p,lossless=True,exact=True,method=3)
 assert i.tobytes()==Image.open(p).tobytes()
for n,rect in [('reactor',(0,442,610,887)),('plate',(636,442,1190,887)),('shards',(1210,442,1774,887))]:
 i=parts.crop(rect)
 i.save('Y1-05-'+n+'.png')
