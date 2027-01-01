"""python render.py REPO_ROOT MONTH ... ; ffmpeg, Pillow, NumPy"""
from PIL import Image as I,ImageDraw,ImageFilter,ImageOps
from pathlib import Path
from math import *
import sys,subprocess as sp,numpy as np,random,hashlib,json
root=Path(sys.argv[1])
def get(n):
 p=next(p for d in ['cards','vfx'] for p in (root/d/M).rglob(M+'-'+n+'.*') if p.suffix in ('.webp','.png') and (m!=1 or n not in ('far','gate') or 'matched' in str(p)))
 a=I.open(p);a.load();return a
def fit(a,w):
 return a.resize((w,round(w*a.height/a.width)),I.Resampling.LANCZOS)
def put(b,a,x,y,opacity=1):
 if opacity<=0:return
 if opacity<1:
  a=a.copy();a.putalpha(a.getchannel('A').point(lambda i:i*opacity))
 b.paste(a,(round(x-a.width/2),round(y-a.height/2)),a)
def smooth(x):
 x=max(0,min(1,x));return x*x*(3-2*x)
def halo(r,col):
 y,x=np.ogrid[-r:r,-r:r];a=I.new('RGBA',(2*r,2*r),col);a.putalpha(I.fromarray(np.uint8(240*np.maximum(0,1-np.hypot(x,y)/r)**2)));return a
def swirl(b,x,y,t,r,n):
 d=ImageDraw.Draw(b,'RGBA')
 for i in range(n):
  a=t*2+i*2.4;u=r*(.35+.65*i/n);q=x+u*cos(a);v=y+.34*u*sin(a)
  d.line((q,v,q-12*sin(a),v+4*cos(a)),(255,239,160,180),3)
def animate(t):
 t=t%1
 a=t*tau;b=base.copy();d=ImageDraw.Draw(b,'RGBA')
 if m in [2,7,9]:
  for y in range({2:580,7:365,9:493}[m],{2:736,7:650,9:632}[m],2):
   x=380 if m==2 else 310
   dx=round((2+1.8*sin(y*.19+a))*sin(y*.39+a*2))
   b.paste(base.crop((x,y,1920-x,y+2)),(x+dx,y))
  for j in range(95):
   x=430+(j*791)%1060;y={2:590,7:405,9:498}[m]+j*37%125
   d.line((x,y,x+14+7*sin(j+a),y),(246,248,255,int((1+sin(j+a*3))*50)),2)
 if m in [1,4,6]:
  for x,y,h in falls[m]:
   for j in range(75):
    v=(t*3+j*.618)%1;u=x+19*sin(j*7)+5*v*sin(j+a)
    d.line((u,y+v*h,u+1,y+v*h+12),(255,247,242,int(118*sin(pi*v))),2)
  for j in range(4):
   put(b,mist,250+460*j+75*sin(a+j),110+91*(j%3)+9*sin(a),.27)
  if m==1:put(b,light,960,211,.35+.32*cos(a))
 if m==2:
  for j in range(12):
   v=(t+j*.618)%1;put(b,lanterns[int((t*32+j)%8)],170+j*139+28*sin(a+j),515-v*504,min(1,6*v,6-6*v))
 if m==6:
  b.paste(blue,(530,55));put(b,whale,816+34*sin(a),161+14*cos(a))
 if m in [1,4]:
  b.paste(base,(0,0),guard)
 if m==4:
  for x,y,w in flags:
   for i in range(w):
    v=i/w;h=(1-.8*v)*w*.26
    z=y+v*(sin(a*2-i*.19+x)*5+5)
    d.line((x+i,z,x+i,z+h),('#e34d73' if (i//8)%2==0 else '#fff2bb'),2)
 if m==5:
  for x in [302,662,1250,1618]:
   put(b,red,x,455,.52+.4*cos(2*a+x))
   for j in range(10):
    v=(2*t+j/10)%1;put(b,steam,x+32*v*sin(j+a),463-180*v,.18*sin(pi*v))
 if m==8:
  swirl(b,960,260,a,213,120);put(b,light,960,263,.36+.19*sin(a))
  for x in [212,1708]:d.line((x-70,310+96*sin(a),x+70,310+96*sin(a)),(130,255,255,160),3)
 if m==10:
  put(b,spirit,960+460*sin(a),355+151*cos(a),.83)
  for x in [310,540,1380,1610]:put(b,amber,x,350,.52+.24*sin(7*a+x)+.17*cos(13*a))
 if m==11:
  for j in range(8):
   u=a+j*pi/4;put(b,page.rotate(30*sin(3*u),expand=True),960+680*cos(u),400+170*sin(u)+65*sin(3*u))
  swirl(b,960,731,a,220,70)
 if m==12:
  for j in range(22):
   u=j*2.4;put(b,amber,960+sin(u)*(25+5*j),244+j*16,.48+.4*sin(a*3+j))
  put(b,light,960,107,.48+.38*cos(a))
 if m in [3,6,7,8,9,12]:
  for j in range(170 if m==12 else 74):
   u=(t*(1+j%2)+j*.618)%1;x=(j*571+19)%1920+50*sin(a+j);y=u*960
   if m==3:put(b,petals[int((t*32+j)%16)],x,y,min(1,12*u,12-12*u))
   if m in (6,8,9):put(b,spark,x,490+220*sin(a+j)+83*cos(j*7),.5+.48*sin(3*a+j))
   if m==12:
    r=1+j%4;d.ellipse((x-r,y-r,x+r,y+r),(248,255,255,int(221*sin(pi*u))))
   if m==7:
    r=3+j%10;y=900-u*506;d.ellipse((x-r,y-r,x+r,y+r),outline=(222,255,255,int(185*sin(pi*u))),width=2)
 return b
def encode(name,h,n,fn):
 path=M+'-'+name+'.mp4'
 p=sp.Popen(['ffmpeg','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'1920x{h}','-r','24','-i','-','-an','-c:v','libx264','-threads','2','-preset','veryfast','-crf','18' if h==960 else '21','-pix_fmt','yuv420p','-movflags','+faststart',path],stdin=sp.PIPE)
 for j in range(n):p.stdin.write(fn(j/n).tobytes())
 p.stdin.close();assert p.wait()==0;print(path,Path(path).stat().st_size,flush=True)
def setup():
 global base,light,mist,amber,red,steam,spark,petals,lanterns,page,spirit,full
 full=get('sky').convert('RGBA')
 for s in ['far','mid','near']:full.alpha_composite(get(s))
 full=full.convert('RGB');base=fit(full,1920)
 if m in [1,4]:
  global guard
  guard=fit(get('near'),1920).getchannel('A')
 if m==4:
  global flags
  flags=[(666,111,21),(735,47,32),(806,87,23),(962,14,48),(1131,95,23),(1209,55,31),(1268,95,19)]
  sky=fit(get("sky"),1920)
  for x,y,w in flags:
   region=(x+2,y-4,x+w+2,y+int(.54*w))
   base.paste(sky.crop(region),region)
 if m==6:
  global whale,blue
  blue=fit(get("sky"),1920).crop((530,55,1120,255));whale=fit(get("far").crop((1150,165,2330,525)),553)
 light=halo(300,'#fff4bb');amber=halo(66,'#ffbf46');spark=halo(16,'#fff989');steam=halo(75,'#e4efff');red=halo(84,'#ff320f')
 mist=halo(300,'#ffffff').resize((760,149))
 if m==2:
  l=get('lantern');lanterns=[fit(l.crop((j%4*256,j//4*256,j%4*256+256,j//4*256+256)),53) for j in range(8)]
 if m==3:petals=[fit(get('petal'),23).rotate(j*22.5,expand=True) for j in range(16)]
 if m==10:spirit=fit(get('ghost'),137)
 if m==11:page=fit(get('page'),78)
falls={4:[(178,406,45),(208,469,56),(289,549,84),(1801,351,120),(1751,505,72)],1:[(242,467,44),(655,398,101),(692,384,108),(1142,398,105),(1290,430,90),(1730,467,50)],6:[(378,500,127),(462,500,149),(1600,345,129)]}
themes=[
 ('gate','dial dial-ring','cloudburst',290),
 ('sky-wide','shell','peony',170),
 ('tunnel','bud bloom petal','vortex',426),
 ('gate','swirl ring','cream',300),
 ('launch','reactor plate','shock',287),
 ('portal','compass needle','cyclone',290),
 ('cave','pearl wave','splash',264),
 ('wormhole','ring beam paw','stardust',252),
 ('moon','mortar pestle','fireflies',210),
 ('door','lantern lid ghost','ghost',240),
 ('door','book circle page','runes',320),
 ('star-close','gift bow','snow',111)]
def camera(im,z,x,y):
 w=min(im.width,im.height*16/9)/z;h=w*9/16
 l=max(0,min(im.width-w,x-w/2));u=max(0,min(im.height-h,y-h/2))
 return im.resize((1920,1080),I.Resampling.BILINEAR,box=(l,u,l+w,u+h))
def cine(t):
 t*=10
 if t<2.85:
  v=smooth(t/2.56);z=1.08+v*2.05
  dx=[-140,125,-135,-240,80,260,0,-150,68,-160,-245,170][m-1]*sin(pi*v)
  if m in (5,10):dx+=sin(28*t)*v*14
  y=1024*(1-v)+target*2.133*v
  if m==12:y-=380*sin(v*pi)
  b=camera(full,z,2048+dx,y)
  if t>1.68:
   u=smooth((t-1.68)/1.12)
   b=I.blend(b,camera(close,1+u*.55,1280,720),u)
 else:
  b=stage.copy()
  if t<3.38:b=I.blend(camera(close,1.55+(t-2.85)*.92,1280,720),b,smooth((t-2.85)/.53))
 if m==2 and 1.47<t<3.42:
  for delay,x,y in [(1.47,506,447),(1.92,1420,351),(2.17,960,540)]:
   k=int(42*(t-delay))
   if 0<=k<64:
    l=k%8*512;u=k//8*512
    put(b,atlas.crop((l,u,l+512,u+512)),x,y,smooth((3.42-t)/.5))
 if t<1.72:
  put(b,title,960,853-37*smooth(t),smooth(t/.34)*smooth((1.72-t)/.55))
 if 2.9<t<5.68:
  u=smooth((t-2.9)/.94);v=smooth((t-4.18)/.72);w=smooth((t-4.75)/.93)
  y=505-710*(1-u)+341*w+12*sin(5*t)
  put(b,light,960,y,.6*u)
  put(b,body,960,y+top.height/2,u*(1-w))
  put(b,top.rotate(-47*v,expand=True),960+378*v,y-body.height/2-341*v,u*(1-v*v))
 if 4.5<t<8.6:
  u=smooth((t-4.5)/1.2);v=smooth((t-5.67)/1.58);r=t-5
  y=509+133*(1-u)+15*sin(4*r);op=u*smooth((8.15-t)/.67)
  put(b,light,960,y,op*.86)
  def obj(n,x=0,dy=0,ang=0,o=1):
   a=objs[n];put(b,a.rotate(ang,I.Resampling.BILINEAR,expand=True) if ang else a,960+x,y+dy,op*o)
  if m in (1,4,6):
   obj(0,ang=-62*v if m==1 else 220*v if m==4 else 0);obj(1,ang=440*v)
  if m==2:
   obj(0,dy=-260*v*v,ang=-9+18*v)
   for j in range(7):put(b,lanterns[(int(t*7)+j)%8],400+j*183,850-(r*127+j*79)%740,op)
  if m==3:
   obj(0,o=1-v);obj(1,o=v)
   for j in range(9):obj(2,276*v*cos(j*2.4+r),220*v*sin(j*2.4+r),j*33+180*v,v)
  if m==5:
   obj(0,ang=98*v)
   for s in [-1,1]:obj(1,s*(143+357*(1-v)),0,s*40*(1-v))
  if m==7:obj(1,dy=99,ang=16*sin(5*r));obj(0,dy=-146*v)
  if m==8:obj(1);obj(0,dy=109*cos(4*r));obj(2,dy=-54)
  if m==9:obj(1,32,-148-90*cos(10*r),-22);obj(0,dy=94)
  if m==10:obj(0,dy=85);obj(1,201*v,-87-180*v,60*v);obj(2,257*v*cos(6*r),-164+94*sin(6*r),0,v)
  if m==11:
   obj(1,dy=136);obj(0,dy=-61)
   for j in range(5):obj(2,301*cos(j*1.257+5*r),161*sin(j*1.257+5*r),30*sin(r+j),v)
  if m==12:obj(0);obj(1,325*v,-127-150*v,118*v,1-v*v)
  swirl(b,960,y+40,r*3,235+122*v,round(86*op))
 if t>=7.22:
  i=int((t-7.22)*24)
  if i<64:
   x=i%8*512;y=i//8*512;put(b,atlas.crop((x,y,x+512,y+512)).resize((1024,1024)),960,523)
  u=smooth((t-7.96)/.94)
  put(b,light,960,474,.72*u);put(b,seal,960,460+130*(1-u),u);put(b,title,960,820,u)
 return b
def movie():
 global close,stage,top,body,objs,atlas,title,target,seal
 name,ns,fx,target=themes[m-1]
 close=get(name).convert('RGB');stage=camera(full,1.08,2048,1120).point(lambda a:a*.61)
 title=fit(get('title'),800);atlas=get('fx-'+fx);assert atlas.size==(4096,4096)
 pack=fit(get('pack'),419);top=pack.crop((0,0,419,81));body=pack.crop((0,81,419,pack.height))
 widths=[[390,513],[284],[375,463,62],[363,510],[335,156],[435,179],[246,464],[470,250,186],[332,149],[267,181,140],[366,531,91],[378,292]]
 objs=[fit(get(n),w) for n,w in zip(ns.split(),widths[m-1])]
 seal=I.new('RGBA',(370,508));d=ImageDraw.Draw(seal)
 d.rounded_rectangle((4,4,365,503),29,fill=(15,20,51,235),outline='#ffdb80',width=6)
 d.rounded_rectangle((18,18,351,489),21,outline='#bb8a4b',width=2)
 put(seal,fit(objs[1 if m==3 else 0],230),185,254)
 encode('story',1080,240,cine)
for num in sys.argv[2:]:
 m=int(num);M=f'Y1-{m:02d}';setup()
 assert animate(0).tobytes()==animate(1).tobytes()
 encode('loop',960,192,animate)
 movie()
