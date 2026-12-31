import numpy as np
from scipy.ndimage import gaussian_filter
from PIL import Image
from math import sin,cos,pi
head=Image.open('head.png').resize((144,96),Image.Resampling.LANCZOS)
checks=Image.new('RGB',(800,500),'#100c21')
for row,name in enumerate(['peony','willow','dragon']):
 rng=np.random.default_rng(460+row)
 h,n,cols=(256,128,16) if row==2 else (512,64,8)
 atlas=Image.new('RGBA',(512*cols,8*h))
 frames=[]
 m=240
 ang=np.arange(m)*2*pi/m+rng.normal(0,.017,m)
 rad=rng.uniform(.76,1,m)
 if row==0:rad[::3]*=.57
 phase=rng.uniform(0,6.28,m)
 for k in range(n):
  t=k/(n-1)
  light=np.zeros((h,512),np.float32)
  def dot(x,y,v):
   X=np.rint(x).astype(int);Y=np.rint(y).astype(int)
   ok=(X>=2)&(X<510)&(Y>=2)&(Y<h-2)
   np.add.at(light,(Y[ok],X[ok]),np.broadcast_to(v,X.shape)[ok])
  if row<2:
   lag=np.arange(31 if row else 17)[:,None]
   u=np.maximum(0,t-lag*.009)
   r=(1-np.exp(-4*u))*rad
   x=256+215*r*np.cos(ang)
   y=(167 if row else 244)+(147 if row else 207)*r*np.sin(ang)+(175 if row else 31)*u**2
   b=(.74+.26*np.cos(phase+14*t))*(u>0)
   dot(x,y,b*np.exp(-lag/(16 if row else 7))*2.5)
   dot(x[0],y[0],b[0]*8)
   light[int(167 if row else 244),256]+=18*np.exp(-t*21)
   fade=min(1,(1-t)*3.5)
  else:
   cx=25+475*t
   def curve(q):return 128+42*np.sin(.032*q-5*t)
   s=np.linspace(0,1,450)
   x=cx-23-300*s
   for j in range(9):
    a=s*38+j*2*pi/9-12*t
    dot(x,curve(x)+np.sin(a)*(18-15*s)+rng.normal(0,.85,len(s)),(1-s)*(1.05+.65*np.cos(a)))
   dust=rng.uniform(0,1,850)
   dx=cx-30-340*dust
   dot(dx,curve(dx)+rng.normal(0,18,len(dx))+28*dust**2,2*(1-dust))
   fade=min(1,(k+1)/14,(127-k)/15)
  z=gaussian_filter(light,.84)*1.6+gaussian_filter(light,3)*1.15+gaussian_filter(light,7)*.44
  a=np.clip(1-np.exp(-z),0,1)
  rgb=np.stack((np.ones_like(a),(.06 if not row else .31)+a*.55,(.41 if not row else .035)+a**4*.55,a),2)
  im=Image.fromarray((rgb*255).astype('uint8'))
  if row==2:
   face=head.rotate(-23*cos(.032*cx-5*t),Image.Resampling.BICUBIC,expand=True)
   im.alpha_composite(face,(round(cx-face.width/2),round(curve(cx)-face.height/2)))
  arr=np.array(im)
  arr[:,:,3]=(arr[:,:,3]*float(fade)).astype('uint8')
  arr[arr[:,:,3]<4]=0
  arr[:2]=arr[-2:]=arr[:,:2]=arr[:,-2:]=0
  im=Image.fromarray(arr)
  atlas.paste(im,(512*(k%cols),h*(k//cols)))
  bg=Image.new('RGB',im.size,'#100c21');bg.paste(im,(0,0),im)
  frames.append(bg.resize((320,h*5//8)))
  for j,idx in enumerate([.13,.34,.58,.81]):
   if k==round(idx*n):checks.paste(bg.resize((200,h*200//512)),(j*200,row*200))
 path='Y1-02-fx-'+name+'.png'
 atlas.save(path)
 assert Image.open(path).tobytes()==atlas.tobytes()
 assert len(set(f.tobytes() for f in frames))==n and im.getbbox() is None
 fps=30 if row==2 else 24
 frames[0].save(name+'.webp',save_all=True,append_images=frames[1:],duration=[round((i+1)*1000/fps)-round(i*1000/fps) for i in range(n)],quality=90,loop=1)
 assert Image.open(name+'.webp').n_frames==n
checks.save('proof.png')
