from PIL import Image,ImageDraw,ImageOps,ImageFilter
import numpy as np,random
random.seed(10)
def blank():return Image.new('RGBA',(4096,2048))
def clean(p):
 a=np.array(Image.open(p+'.png'));a[:,:,3]=np.clip((a[:,:,3].astype(float)-145)*2.32,0,255)
 return Image.fromarray(a)

def night(w,h):
 y,x=np.ogrid[:h,:w]
 g=np.exp(-np.hypot(x-w/2,y-h*.3)/415)
 aurora=np.exp(-abs(y-315-140*np.sin(x/401))/125)
 return Image.fromarray(np.uint8([9,18,55]+g[:,:,None]*[149,117,69]+aurora[:,:,None]*[12,86,82]+(y[:,:,None]/h)*[41,68,100]))
sky=night(4096,2048);close=night(2560,1440)
far=blank();mid=blank();near=blank()
d=ImageDraw.Draw(sky)
for y in range(930,2048):
 d.line((0,y,4096,y),fill=(180-(y-930)//11,211-(y-930)//13,253-(y-930)//24))
for i in range(5):
 x=i*1140;d.ellipse((x-920,800+i%2*70,x+920,1120),'#b4d3fd')
parts=clean('parts')
near.alpha_composite(parts.crop((0,0,1536,425)),(1280,1300))
for n,l,r in [('star',0,501),('gift',501,1003),('bow',1003,1536)]:parts.crop((l,443,r,1024)).save('Y1-12-'+n+'.png')
tree=clean('pine');star=Image.open('Y1-12-star.png')
close.paste(tree,(1280-tree.width//2,905),tree)
close.paste(star,(1025,414),star)
tree.thumbnail((780,1090));mid.alpha_composite(tree,(2048-tree.width//2,320))
star.thumbnail((226,255));mid.alpha_composite(star,(2048-star.width//2,116))
v=clean('village');v.thumbnail((1750,740))
far.alpha_composite(v,(0,1120-v.height));far.alpha_composite(ImageOps.mirror(v),(4096-v.width,1120-v.height))
for x in [-345,3560]:
 mid.alpha_composite(tree,(x,510))
d=ImageDraw.Draw(near)
for _ in range(1600):
 x=random.randrange(4096);y=random.randrange(2048);r=random.randrange(1,6)
 if abs(x-2048)>790 or y<1050:d.ellipse((x-r,y-r,x+r,y+r),(236,251,255,185))

full=sky.convert('RGBA')
for i in [far,mid,near]:full.alpha_composite(i)
full.convert('RGB').resize((880,440)).save('preview.jpg',quality=95)
for n,i in [('sky',sky),('far',far),('mid',mid),('near',near),('full',full.convert('RGB')),('star-close',close)]:
 p='Y1-12-'+n+'.webp';i.save(p,lossless=True,method=3,exact=True);assert Image.open(p).tobytes()==i.tobytes()
