#!/usr/bin/env python3
"""Native sky/water rendering: original ImageGen mountain, cloud and paper-lantern sources.
Master used for both camera views; no resized prior concept texture."""
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
import json,hashlib
ROOT=Path(__file__).resolve().parent
OUT=ROOT/'out';OUT.mkdir(exist_ok=True)
W,H=4096,2048
MH=2304
SKY_Y0=960;WL=1230
rng=np.random.default_rng(260102)
S=ROOT/'sources'
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def clean(im,threshold=7):
 a=np.array(im.convert('RGBA'));a[a[:,:,3]<threshold]=0;a[a[:,:,3]==0,:3]=0
 return Image.fromarray(a)
def props(im):
 a=np.array(im.convert('RGBA'));alpha=a[:,:,3];yy,xx=np.where(alpha>8)
 return {'size':list(im.size),'mode':im.mode,'alpha0':int((alpha==0).sum()),'hiddenRGB':int(np.count_nonzero(a[:,:,:3][alpha==0])),'bboxGt8':[int(xx.min()),int(yy.min()),int(xx.max()+1),int(yy.max()+1)] if len(xx) else []}
source={}
for p in S.glob('*.png'):source[p.name]={**props(Image.open(p)),'sha256':sha(p)}
# Native 4096x2304 sky: gradient from midnight navy to purple harbor glow.
xx=np.arange(W,dtype=np.float32);master=np.zeros((MH,W,3),np.uint8)
stops=np.array([0,.32,.66,1.])
colors=np.array([[6,8,27],[13,13,47],[24,20,66],[48,30,70]],float)
for y in range(MH):
 t=y/(MH-1);base=np.array([np.interp(t,stops,colors[:,k]) for k in range(3)])
 # A subtle warm horizon dome, no broad pink rectangular lighting and no fireworks.
 horizon=(t**3)*np.exp(-((xx-2048)/1650)**2)
 grain=.40*np.sin(xx*.016+y*.005)+.26*np.sin(xx*.073+y*.021)
 row=base[None,:]+horizon[:,None]*np.array([9,4,7])[None,:]+grain[:,None]
 master[y]=np.uint8(np.clip(np.rint(row),0,255))
base_master=Image.fromarray(master,'RGB').convert('RGBA')
# Native seeded star field, sparse and subdued near horizon.
stars=[];star_layer=Image.new('RGBA',(W,MH))
sd=ImageDraw.Draw(star_layer)
for i in range(1550):
 x=int(rng.integers(12,W-12));y=int(rng.integers(8,2130))
 if rng.random()<.70*(y/MH)**3:continue
 intensity=int(rng.integers(30,120))
 # Occasional tiny larger stars; small soft point, not fireworks.
 if rng.random()<.036:
  intensity=int(rng.integers(125,205));sd.ellipse((x-2,y-2,x+2,y+2),fill=(158,173,224,35))
  sd.ellipse((x-1,y-1,x+1,y+1),fill=(209,220,247,110))
 rgb=(int(rng.integers(164,221)),int(rng.integers(181,227)),int(rng.integers(221,251)))
 sd.point((x,y),fill=(*rgb,intensity));stars.append([x,y,intensity])
base_master=Image.alpha_composite(base_master,star_layer)
# Original source wisps. Alpha kept very low; first too-thick candidate not used.
cloud=clean(Image.open(S/'cloud-wisp-original.png'),16)
cloud_arr=np.array(cloud)
# Reject stray saturated edge colors; shift RGB toward low-luminance blue violet but retain alpha/textures.
orig=cloud_arr[:,:,:3].astype(np.float32)
lum=orig@np.array([.2126,.7152,.0722])
cloud_arr[:,:,:3]=np.uint8(np.clip(np.stack([35+lum*.23,39+lum*.24,68+lum*.32],axis=-1),0,255))
alpha=cloud_arr[:,:,3].astype(float)
# Remove weak halo and use soft alpha exponent, gentle level.
alpha=np.maximum(alpha-15,0)/240
cloud_arr[:,:,3]=np.uint8(np.rint(255*np.power(alpha,1.25)*.32))
cloud_arr[cloud_arr[:,:,3]==0]=0
cloud=Image.fromarray(cloud_arr)
cloud_parts=[]
for x,y,scale,opacity in [(30,910,.84,.45),(2420,420,.73,.64),(610,1590,.91,.48),(2560,1310,.64,.60)]:
 im=cloud.resize((round(cloud.width*scale),round(cloud.height*scale)),Image.Resampling.LANCZOS)
 a=np.array(im);a[:,:,3]=np.uint8(np.rint(a[:,:,3].astype(float)*opacity));a[a[:,:,3]==0]=0;im=Image.fromarray(a)
 base_master.alpha_composite(im,(x,y));cloud_parts.append({'x':x,'y':y,'scale':scale,'opacityFactor':opacity})
# Use same real paper lantern source in tiny variations. Core object animation later uses original too.
lantern_src=clean(Image.open(S/'lantern-original.png'))
al=np.array(lantern_src)[:,:,3];bbox=Image.fromarray((al>8).astype('uint8')*255).getbbox()
lantern=lantern_src.crop(bbox)
master_no=base_master.copy()
lantern_meta=[]
for x,y,h,op,angle in [(845,555,43,.77,-7),(3100,690,56,.9,5),(1160,1125,35,.78,-4),(3240,1310,43,.85,7),(680,1460,55,.87,-6),(3550,1590,34,.70,4),(990,1760,25,.70,2)]:
 w=round(lantern.width*h/lantern.height)
 sprite=lantern.resize((w,h),Image.Resampling.LANCZOS).rotate(angle,Image.Resampling.BICUBIC,expand=True)
 a=np.array(sprite);a[:,:,3]=np.uint8(np.rint(a[:,:,3].astype(float)*op));a[a[:,:,3]==0]=0
 sprite=Image.fromarray(a)
 # glow is analytic, bounded, tiny (not a firework sphere), opacity weak.
 glow=Image.new('RGBA',(w*3,h*3));d=ImageDraw.Draw(glow);d.ellipse((w*.8,h*.9,w*2.2,h*2.1),fill=(240,105,25,30));glow=glow.filter(ImageFilter.GaussianBlur(max(2,h*.21)))
 base_master.alpha_composite(glow,(x-glow.width//2,y-glow.height//2))
 base_master.alpha_composite(sprite,(x-sprite.width//2,y-sprite.height//2))
 lantern_meta.append({'masterX':x,'masterY':y,'height':h,'angle':angle,'opacity':op})
# Master used both for scene sky and the panoramic sky-wide shot.
master_rgb=base_master.convert('RGB');master_no_rgb=master_no.convert('RGB')
wide_box=(768,270,3328,1710)
wide=master_rgb.crop(wide_box)
# Native water texture. Smooth semi-aperiodic horizontal ripple field, no painted building reflections.
water=np.zeros((H-WL,W,3),np.uint8)
for j in range(H-WL):
 t=j/(H-WL-1)
 base=np.array([23,23,57])*(1-t)+np.array([12,20,43])*t
 # Ripple scales grow toward the near camera, with subtle spatial modulation.
 phase=10.5*np.sqrt(j+11)+.25*np.sin(j*.083)
 wave=np.sin(phase+1.05*np.sin(xx*.0041+j*.015)+.25*np.cos(xx*.025+j*.021))
 wave2=np.sin(j*.131+1.10*np.cos(xx*.011+.2*np.sin(j*.073)))
 streak=np.maximum(0,np.cos(phase*1.7+1.9*np.sin(xx*.012-j*.016)))**12
 gain=(.55+2.05*t)
 lum=gain*(wave+.47*wave2)+streak*(.32+1.1*t)
 # faint amber reflection haze near shores; actual reflected lights from FAR/MID separate.
 shore=.5*(np.exp(-((xx-730)/830)**2)+np.exp(-((xx-3290)/830)**2))*np.exp(-j/290)
 rgb=base[None,:]+lum[:,None]*np.array([.42,.65,1.1])[None,:]+shore[:,None]*np.array([5,2,1])
 water[j]=np.uint8(np.clip(np.rint(rgb),0,255))
water_im=Image.fromarray(water,'RGB')
def scene_with(master_rgb):
 im=Image.new('RGBA',(W,H));im.paste(master_rgb.crop((0,SKY_Y0,W,SKY_Y0+WL)),(0,0));im.paste(water_im,(0,WL))
 return im
# Mountain imagery: use native widths without upsampling, fade only edges near central pass.
# A shallow additional original low ridge overlaps center, constructed from real source crops.
mountain_layer=Image.new('RGBA',(W,H))
mount_data=[]
for fname,x,y,scale,edge in [('mountain-left-original.png',0,515,1.0,'right'),('mountain-right-original.png',2113,435,1.0,'left')]:
 im=clean(Image.open(S/fname));a=np.array(im)
 # Distant mountains need lower contrast behind palace, but preserve source visible detail.
 rgb=a[:,:,:3].astype(float)*np.array([.68,.65,.78])[None,None,:]
 a[:,:,:3]=np.uint8(np.clip(rgb,0,255))
 # trim or fade source bottom where horizon begins; independent ridgeline tips are untouched.
 mask=np.ones(a.shape[:2],dtype=float)
 if edge=='right':mask[:,-160:]*=np.linspace(1,0,160)[None,:]
 else:mask[:,:160]*=np.linspace(0,1,160)[None,:]
 # bottom intersects horizon, no mountain strip over harbor
 mask*=np.clip((WL-y-np.arange(a.shape[0]))/23,0,1)[:,None]
 a[:,:,3]=np.uint8(np.rint(a[:,:,3]*mask));a[a[:,:,3]==0]=0
 mountain_layer.alpha_composite(Image.fromarray(a),(x,y))
 mount_data.append({'source':fname,'x':x,'y':y,'scale':scale,'innerEdgeFadePx':160})
# Add native source ridgeline crop in gap, behind flank images. Do not enlarge or mirror.
ridge=clean(Image.open(S/'mountain-right-original.png')).crop((180,380,1090,793))
ra=np.array(ridge);ra[:,:,:3]=np.uint8(np.clip(ra[:,:,:3].astype(float)*np.array([.56,.56,.72])[None,None,:],0,255))
ww=ra.shape[1];mask=np.minimum(np.clip(np.arange(ww)/210,0,1),np.clip((ww-1-np.arange(ww))/210,0,1))[None,:]
ry=WL-ridge.height
ra[:,:,3]=np.uint8(np.rint(ra[:,:,3]*mask*np.clip((WL-ry-np.arange(ra.shape[0]))/22,0,1)[:,None]));ra[ra[:,:,3]==0]=0
under=Image.new('RGBA',(W,H));under.alpha_composite(Image.fromarray(ra),(1592,ry))
mountain_layer=Image.alpha_composite(under,mountain_layer)
def combine(src):return Image.alpha_composite(scene_with(src),mountain_layer).convert('RGB')
sky=combine(master_rgb);sky_no=combine(master_no_rgb)
# Native shared pixels of sky-wide and scene sky before mountains, and final unoccluded exact overlap.
x0,y0,x1,y1=wide_box;over0=max(SKY_Y0,y0);over1=min(SKY_Y0+WL,y1)
wide_overlap=np.asarray(wide)[over0-y0:over1-y0]
base_overlap=np.asarray(scene_with(master_rgb).convert('RGB'))[over0-SKY_Y0:over1-SKY_Y0,x0:x1]
assert np.array_equal(wide_overlap,base_overlap)
occ=np.asarray(mountain_layer)[over0-SKY_Y0:over1-SKY_Y0,x0:x1,3]==0
final_overlap=np.asarray(sky)[over0-SKY_Y0:over1-SKY_Y0,x0:x1]
assert np.array_equal(wide_overlap[occ],final_overlap[occ])
files={}
for n,im in [('Y1-02-sky.png',sky),('Y1-02-sky-no-lanterns.png',sky_no),('Y1-02-sky-wide.png',wide),('sky-master-4096x2304.png',master_rgb)]:
 p=OUT/n;im.save(p,optimize=True)
 other=np.asarray(Image.open(p));v=np.asarray(im);assert np.array_equal(v,other)
 files[n]={'size':list(im.size),'mode':im.mode,'readbackDifferences':int(np.count_nonzero(v!=other)),'sha256':sha(p)}
# Final 3-layer preview, FAR & MID existing verified official assets.
far_dir=ROOT.parent/'y102-far'/'out';mid_dir=ROOT.parent/'y102-mid'/'out'
if not far_dir.exists():far_dir=ROOT.parent/'far'
if not mid_dir.exists():mid_dir=ROOT.parent/'mid'
full=sky.convert('RGBA');full.alpha_composite(Image.open(far_dir/'Y1-02-far.png').convert('RGBA'));full.alpha_composite(Image.open(mid_dir/'Y1-02-mid.png').convert('RGBA'))
full.convert('RGB').resize((1536,768),Image.Resampling.LANCZOS).save(OUT/'QA-sky-far-mid.png',optimize=True)
sky.resize((1536,768),Image.Resampling.LANCZOS).save(OUT/'QA-sky-only.png',optimize=True)
wide.resize((1280,720),Image.Resampling.LANCZOS).save(OUT/'QA-sky-wide.png',optimize=True)
panel=Image.new('RGB',(1280,1440))
panel.paste(wide.resize((1280,720),Image.Resampling.LANCZOS),(0,0))
# exact same crop from original master: highlight overlapping portion on 4K scene scaled.
panel.paste(sky.resize((1280,640),Image.Resampling.LANCZOS),(0,768))
d=ImageDraw.Draw(panel);d.rectangle((round(x0/4096*1280),768,round(x1/4096*1280),768+round((over1-SKY_Y0)/2048*640)),outline=(255,191,90),width=2)
panel.save(OUT/'QA-shared-starfield.png',optimize=True)
metrics={'source':source,'outputs':files,'nativeMaster':[W,MH],'skySceneMasterCrop':[0,SKY_Y0,W,SKY_Y0+WL],'wideMasterCrop':list(wide_box),'waterlineY':WL,'starCount':len(stars),'starGeneratedNative':True,'cloudPlacements':cloud_parts,'cloudRejectedSource':'cloud-rejected-original.png', 'cloudSourceAdopted':'cloud-wisp-original.png, reduced luminance and alpha','skyLanternInstances':lantern_meta,'mountainPlacements':mount_data,'sharedMasterOverlapPixels':int(wide_overlap.shape[0]*wide_overlap.shape[1]),'sharedMasterOverlapDifferences':int(np.count_nonzero(wide_overlap!=base_overlap)),'unoccludedFinalOverlapPixels':int(occ.sum()),'unoccludedFinalOverlapRGBDifferences':int(np.count_nonzero(wide_overlap[occ]!=final_overlap[occ])),'waterBaseOnly':True,'status':'SKY and sky-wide native candidate; NEAR/FULL, actual camera/runtime QA pending'}
(OUT/'QA-metrics.json').write_text(json.dumps(metrics,indent=2))
print(json.dumps(metrics,indent=2))
