import numpy as np,hashlib
from pathlib import Path
from PIL import Image,ImageOps
p=Path('../../scene-4k/far/Y1-01-far.png')
if not p.exists():p=Path('../far48.png')
assert hashlib.sha256(p.read_bytes()).hexdigest()=='b76ebeb8e49b5c0456ca48e1a8fc7a856155b56d84eed4f24cb2ec69d454d46a'
far=Image.open(p)
half=Image.open('half.png')
L=Image.Resampling.LANCZOS
def project(im):
 return im.transform((2560,1440),Image.Transform.EXTENT,(1432,151,2664,843),Image.Resampling.BICUBIC)
plate=project(far)
master=Image.new('RGBA',plate.size)
master.paste(half,(98,55))
master.paste(ImageOps.mirror(half),(1280,55))
y,x=np.ogrid[:1440,:2560]
weight=np.minimum(np.clip((np.minimum(x,2559-x)-100)/110,0,1),np.clip((np.minimum(y,1439-y)-57)/58,0,1))
mask=Image.fromarray(np.uint8(255*weight*weight*(3-2*weight)))
layer=Image.composite(master,plate,mask)
# Replace exactly the same region at scene resolution, leaving its outer edge intact
small=layer.resize((1232,692),L)
far.paste(small,(1432,151))
sky=Image.fromarray(np.uint8(np.array([64,135,169])+np.exp(-((x-1280)/1100)**2-((y-900)/820)**2)[:,:,None]*[174,98,51]))
def flatten(i):
 b=sky.copy();b.paste(i,(0,0),i);return b
gate=flatten(layer)
for name,i in [('gate',gate),('far',far)]:
 path='Y1-01-'+name+'.png';i.save(path);assert Image.open(path).tobytes()==i.tobytes()
back=flatten(project(far))
proof=Image.new('RGB',(768,432*3))
for j,k in enumerate([0,.5,1]):
 proof.paste(Image.blend(back,gate,k).resize((768,432),L),(0,j*432))
proof.save('proof.webp',quality=96)
a=np.array(gate).astype(float)
b=np.array(back).astype(float)
print(abs(a[160:1250,700:1860]-b[160:1250,700:1860]).mean())
frames=[]
for k in range(12):
 t=k/11
 frames.append(Image.blend(back,gate,t).resize((384,216),L))
frames[0].save('transition.webp',save_all=True,append_images=frames[1:],duration=[33,33,34]*4,lossless=True,loop=1)
for x0,y0 in [(1280,230),(950,700),(1610,700),(1280,1160)]:
 err={(dx,dy):abs(a[y0-90:y0+90,x0-100:x0+100]-b[y0-90+dy:y0+90+dy,x0-100+dx:x0+100+dx]).mean() for dx in range(-4,5) for dy in range(-4,5)}
 print(x0,y0,min(err,key=err.get))
 assert min(err,key=err.get)==(0,0)
print(Image.open('transition.webp').n_frames)
