from PIL import Image,ImageDraw,ImageOps,ImageFilter
import numpy as np,random
random.seed(9)
def blank():return Image.new('RGBA',(4096,2048))
def night(w,h,r,cy):
 y,x=np.ogrid[:h,:w]
 dist=np.hypot(x-w/2,y-cy)/r
 glow=np.exp(-dist*1.5)
 bg=Image.fromarray(np.uint8(np.clip([9,16,46]+glow[:,:,None]*[105,216,255],0,255)))
 d=ImageDraw.Draw(bg)
 for _ in range(w//2):
  u=random.randrange(w);v=random.randrange(h)
  d.ellipse((u,v,u+1,v+1),fill='#c7daff')
 return bg
moon=Image.new('RGBA',(1200,1200));d=ImageDraw.Draw(moon)
d.ellipse((2,2,1197,1197),fill='#fffadc')
a=moon.getchannel(3)
for _ in range(235):
 x=random.randrange(1200);y=random.randrange(1200);r=random.randint(3,79)
 d.ellipse((x-r,y-r,x+r,y+r),fill=random.choice(['#fff7d7','#fbe6c0','#fffdee','#eedabc']))
moon=moon.filter(ImageFilter.GaussianBlur(16));moon.putalpha(a)
sky=night(4096,2048,308,454)
small=moon.resize((616,616))
sky.paste(small,(1740,146),small)
close=night(2560,1440,600,720);close.paste(moon,(680,120),moon)
far=blank();d=ImageDraw.Draw(far)
for layer in range(3):
 for x in range(0,4096,25):
  y=int(630+280*layer+230*np.cos(x/335)+random.randrange(90))
  color=['#253966','#192951','#112344'][layer]
  for z in range(y,1100,28):
   r=random.randint(23,70);d.ellipse((x-r,z-r,x+r,z+r),fill=color)
far=far.filter(ImageFilter.GaussianBlur(7))
tree=Image.open('tree.png')
mid=blank()
for m in range(2):
 mid.alpha_composite(ImageOps.mirror(tree) if m else tree,(2560 if m else 0,0))
reflection=sky.copy();reflection.paste(far,(0,0),far);reflection.paste(mid,(0,0),mid)
water=ImageOps.flip(reflection.crop((0,0,4096,1010))).resize((4096,1038)).filter(ImageFilter.GaussianBlur(6))
a=np.array(water)
for y in range(len(a)):
 a[y]=np.roll(a[y],random.randint(-y//9-5,y//9+5),axis=0)*.56
sky.paste(Image.fromarray(a),(0,1010))
far=far.crop((0,0,4096,1010));b=blank();b.paste(far);far=b
d=ImageDraw.Draw(mid)
for _ in range(280):
 x=random.randrange(4096);y=random.randrange(925,1850)
 d.ellipse((x,y,x+4,y+4),fill=(255,217,104,180))
near=blank();parts=Image.open('parts.png')
a=np.array(parts);print(a[0,0],a[490,500]);a[:,:,3]=np.clip((a[:,:,3].astype(float)-155)*2.65,0,255)
parts=Image.fromarray(a)
near.alpha_composite(parts.crop((0,0,1536,485)),(1280,1280))
for n,l,r in [('mortar',0,630),('pestle',630,941),('flower',941,1536)]:parts.crop((l,500,r,1024)).save('Y1-09-'+n+'.png')
full=sky.convert('RGBA')
for i in [far,mid,near]:full.alpha_composite(i)
full.convert('RGB').resize((880,440)).save('preview.jpg',quality=95)
for n,i in [('sky',sky),('far',far),('mid',mid),('near',near),('full',full.convert('RGB')),('moon',close)]:
 p='Y1-09-'+n+'.webp';i.save(p,lossless=True,method=3,exact=True);assert Image.open(p).tobytes()==i.tobytes()
