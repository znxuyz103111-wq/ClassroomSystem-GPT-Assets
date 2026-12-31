from PIL import Image
import numpy as np,math,json
src=Image.open('source.png')
def cut(x1,x2):
 a=np.array(src.crop((x1,0,x2,src.height)))
 a[a[:,:,3]<5]=0
 i=Image.fromarray(a)
 return i.crop(i.getbbox())
def fit(i,size,limit):
 assert max(i.size)>=limit
 i.thumbnail((limit,limit),Image.Resampling.LANCZOS)
 frame=Image.new('RGBA',(size,size))
 frame.paste(i,((size-i.width)//2,(size-i.height)//2))
 return frame
shell=fit(cut(900,1774),768,720)
shell.save('Y1-02-shell.png')
lamp=cut(0,900)
atlas=Image.new('RGBA',(1024,512))
frames=[]
for k in range(8):
 t=2*math.pi*k/8
 a=np.array(lamp)
 y,x=np.ogrid[:lamp.height,:lamp.width]
 light=np.exp(-((x-350)**2+(y-730)**2)/94000)
 a[:,:,:3]=np.clip(a[:,:,:3]*(1+.055*math.sin(t*2+.4)*light[:,:,None]),0,255)
 obj=Image.fromarray(a)
 canvas=Image.new('RGBA',(1024,1024))
 canvas.paste(obj,((1024-obj.width)//2+round(18*math.sin(t)),(1024-obj.height)//2+round(9*math.cos(t))))
 frame=canvas.rotate(6*math.sin(t+.4),Image.Resampling.BICUBIC).resize((256,256),Image.Resampling.LANCZOS)
 atlas.paste(frame,(256*(k%4),256*(k//4)))
 frames.append(frame)
atlas.save('Y1-02-lantern.png')
for i in [shell]+frames:
 l,u,r,b=i.getbbox()
 assert min(l,u,i.width-r,i.height-b)>=4 and i.getchannel(3).getextrema()==(0,255)
assert len(set(i.tobytes() for i in frames))==8
for n,i in [('shell',shell),('lantern',atlas)]:
 assert Image.open('Y1-02-'+n+'.png').tobytes()==i.tobytes()
delta=[round(float(np.abs(np.asarray(f,dtype=float)[:,:,3]-np.asarray(frames[k-1])[:,:,3]).mean()),3) for k,f in enumerate(frames)]
print(delta)
assert max(delta)<2*min(delta)
proof=[]
for f in frames:
 bg=Image.new('RGB',(512,256),'#191431')
 bg.paste(f,(0,0),f)
 s=shell.resize((256,256),Image.Resampling.LANCZOS)
 bg.paste(s,(256,0),s)
 proof.append(bg)
proof[0].save('loop.webp',save_all=True,append_images=proof[1:],duration=150,loop=0,quality=94)
assert Image.open('loop.webp').n_frames==8
