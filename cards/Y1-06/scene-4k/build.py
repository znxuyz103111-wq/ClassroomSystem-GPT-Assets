from PIL import Image,ImageOps,ImageDraw
import numpy as np
def blank():return Image.new('RGBA',(4096,2048))
sky=blank()
d=ImageDraw.Draw(sky)
for y in range(2048):
 d.line((0,y,4096,y),(int(40+200*y/2048),int(147+97*y/2048),234,255))
def add(bg,i,x,y,w,flip=False,o=1):
 assert w<=i.width
 if flip:i=ImageOps.mirror(i)
 i=i.resize((w,round(w*i.height/i.width)),Image.Resampling.LANCZOS)
 if o<1:i.putalpha(i.getchannel(3).point(lambda a:a*o))
 bg.alpha_composite(i,(x,y))
cloud,island,parts=[Image.open(k+'.png') for k in ('cloud','island','whale')]
for x,y,w in [(-230,325,1360),(2580,324,2030),(1375,1080,1540),(300,940,980),(2190,160,530)]:
 add(sky,cloud,x,y,w,x<1000,.64)
far=blank()
add(far,island,2450,660,590,True,.63)
add(far,island,735,410,430,False,.66)
add(far,parts.crop((0,0,1774,540)),1150,165,1180)
mid=blank()
add(mid,island,-170,613,1536)
add(mid,island,2940,290,1240,True)
add(mid,cloud,2250,927,1910,True)
near=blank()
for x,y,w in [(-420,1340,2160),(1100,1610,2120),(2450,1380,2150)]:
 add(near,cloud,x,y,w,x>2000)
add(near,parts.crop((0,550,1774,887)),1258,1350,1580)
full=sky.copy()
for i in [far,mid,near]:full.alpha_composite(i)
hole=sky.crop((768,0,3328,1440))
for m in range(2):
 for y in [-340,27,820,1170]:
  add(hole,cloud,1380 if m else -970,y,2010,m)
add(hole,cloud,480,990,1800)
full.convert('RGB').resize((900,450)).save('preview.jpg',quality=94)
for n,i in [('sky',sky.convert('RGB')),('far',far),('mid',mid),('near',near),('full',full.convert('RGB')),('portal',hole.convert('RGB'))]:
 p='Y1-06-'+n+'.webp'
 if n=='full':i.save(p,quality=98);continue
 i.save(p,lossless=True,method=3,exact=True)
 assert Image.open(p).tobytes()==i.tobytes()
