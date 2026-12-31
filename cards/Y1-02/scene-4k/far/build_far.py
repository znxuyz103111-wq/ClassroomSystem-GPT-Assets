#!/usr/bin/env python3
"""Native atlas assembly: source art remains unchanged; far geometry and derived optical reflection share one layer."""
from pathlib import Path
from PIL import Image, ImageFilter
import numpy as np
import scipy.ndimage as ndi
import hashlib,json
ROOT=Path(__file__).resolve().parent
OUT=ROOT/'out';OUT.mkdir(exist_ok=True)
W,H=4096,2048
waterline=1230
placements={'left':(24,waterline-776),'right':(2080,waterline-738)}
def sha(p):
 return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def rgba_clean(img):
 a=np.array(img.convert("RGBA"))
 a[a[:,:,3]<7]=0
 a[a[:,:,3]==0,:3]=0
 return Image.fromarray(a)
def report(p):
 a=np.array(Image.open(p).convert("RGBA"))
 return {'dimensions':list(Image.open(p).size),'mode':Image.open(p).mode,'alpha0Pixels':int((a[:,:,3]==0).sum()),'nonzeroRGBBehindZeroAlpha':int(np.count_nonzero(a[:,:,:3][a[:,:,3]==0])),'bboxAlphaGt8':list(Image.fromarray((a[:,:,3]>8).astype('uint8')*255).getbbox() or ()), 'sha256':sha(p)}
buildings=Image.new('RGBA',(W,H))
src_meta={}
for name,xy in placements.items():
 p=ROOT/'sources'/(name+'-original.png')
 raw=Image.open(p);im=rgba_clean(raw)
 buildings.alpha_composite(im,xy)
 src_meta[name]={**report(p),'nativeScale':1,'placement':list(xy),'waterline':waterline}
# Submerged seawall extends a few pixels beyond the common horizon; crop at water surface.
g=np.array(buildings);g[waterline:]=0;buildings=Image.fromarray(g)
contact={}
for name,(xx,yy) in placements.items():
 width=Image.open(ROOT/'sources'/(name+'-original.png')).width
 lo=xx+width//10;hi=xx+width*9//10
 contact[name]=float((g[waterline-1,lo:hi,3]>64).mean())
 assert contact[name]>.99,contact
# The optical reference maps y=waterline+d to y=waterline-1-d/0.68.
# Premultiply for transparent sampling, ripples remain horizontal and small.
b=np.array(buildings).astype(np.float32)/255
top=b[:waterline].copy()
top[:,:,:3]*=top[:,:,3:4]
reflection_h=510
r=np.zeros((H,W,4),np.uint8)
rng=np.random.default_rng(260123)
x=np.arange(W,dtype=np.float32)
for i in range(reflection_h):
 y=waterline-1-i/.68
 # Low-frequency uneven water waves and small alternating broad smear; no invented light positions.
 phase=np.sin(i*.164)+.55*np.sin(i*.071+1.1)+.28*np.sin(i*.421+.09)
 dx=(1.5+min(i/48,8.5))*phase
 acoords=np.broadcast_to(np.float32(y),x.shape)
 q=np.stack([ndi.map_coordinates(top[:,:,k],np.array([acoords,x+dx]),order=1,mode='constant',cval=0,prefilter=False) for k in range(4)],axis=-1)
 al=q[:,3]
 rgb=np.divide(q[:,:3],al[:,None],out=np.zeros_like(q[:,:3]),where=al[:,None]>1e-5)
 # At still-water horizon use highest opacity; reflection decays into darker harbor.
 fade=(.56*np.exp(-i/245))*(.74+.26*(.5+.5*np.cos(i*.17+np.cos(x*.006+i*.014))))*(1-min(1,i/reflection_h)**3)
 # Drawing the base color on the intended SKY is separate; FAR contains only reflection from same buildings.
 alpha=np.clip(al*fade,0,1)
 rgb=np.clip(rgb*np.array([.68,.60,.71])[None,:]+np.array([.00,.006,.022]),0,1)
 pix=np.concatenate([rgb,alpha[:,None]],axis=1)
 row=np.rint(pix*255).astype(np.uint8)
 row[row[:,3]<2]=0;row[row[:,3]==0,:3]=0
 r[waterline+i]=row
reflection=Image.fromarray(r)
# The original cutout contains a few soft near-transparent edge pixels beneath the waterline.
# Reflection sits behind opaque stone, and the geometry is not cut through.
combined=Image.alpha_composite(reflection,buildings)
# Final cleanup only invisible RGB.
arr=np.array(combined);arr[arr[:,:,3]==0,:3]=0
combined=Image.fromarray(arr)
p=OUT/'Y1-02-far.png';combined.save(p,optimize=True)
rd=np.array(Image.open(p))
assert np.array_equal(rd,arr)
assert rd.shape==(2048,4096,4)
assert np.count_nonzero(rd[:,:,:3][rd[:,:,3]==0])==0
# Internal references are separate for integration and future water-only movement.
for name,img in [('geometry',buildings),('reflection',reflection)]:
 path=OUT/('Y1-02-far-'+name+'.png');img.save(path,optimize=True)
# Non-final flat procedural water/sky QA base. No image upscale, no claim of official SKY.
yy=np.arange(H)[:,None]
t=np.clip(yy/(waterline),0,1)
sky_rgb=np.array([10.,8.,36.])*(1-t)+np.array([57.,33.,70.])*t
a=np.broadcast_to(sky_rgb[:,None,:] if sky_rgb.ndim==2 else sky_rgb,(H,W,3)).copy()
for j in range(waterline,H):
 d=(j-waterline)/(H-waterline)
 base=np.array([23,25,57])*(1-d)+np.array([13,22,48])*d
 wave=(np.sin(j*.095)+.35*np.sin(j*.29))*1.55
 a[j,:,:]=base+wave
bg=Image.fromarray(np.uint8(np.clip(a,0,255)),'RGB').convert('RGBA')
prev=Image.alpha_composite(bg,combined).convert('RGB')
prev.resize((1536,768),Image.Resampling.LANCZOS).save(OUT/'QA-far-on-reference.png',optimize=True)
# Actual 1:1 detail at waterline: left/central seam and right lantern windows.
prev.crop((220,620,940,1400)).save(OUT/'QA-native-left.png',optimize=True)
prev.crop((3140,520,3860,1300)).save(OUT/'QA-native-right.png',optimize=True)
# QA reflection relation numeric. At each y below waterline reflection cannot contain alpha outside
# a local 24px neighborhood of the corresponding mirrored source-pixel row.
a_geo=np.array(buildings)[:,:,3]
a_refl=np.array(reflection)[:,:,3]
bad=0;pixels=0
for i in range(reflection_h):
 y=waterline-1-i/.68
 yi=int(np.floor(y));yj=int(np.ceil(y))
 ref=np.maximum(a_geo[yi],a_geo[yj]);support=ndi.maximum_filter1d(ref,size=49,mode='constant')>0
 present=a_refl[waterline+i]>1
 bad+=int((present&~support).sum());pixels+=int(present.sum())
assert bad==0
checks={'width':W,'height':H,'waterline':waterline,'sources':src_meta,'final':report(p),'geometry':report(OUT/'Y1-02-far-geometry.png'),'reflection':report(OUT/'Y1-02-far-reflection.png'),'losslessRGBAReadbackDifferences':int(np.count_nonzero(arr!=rd)),'reflectionSupportedPixels':pixels,'reflectionOutsideSourceSupport':bad,'seawallContactFractionCentral80Percent':contact,'reflectionVerticalScale':.68,'maxHorizontalWarpApproxPx':19.0,'frameEdgesAlphaNonzero':int(sum(np.count_nonzero(z) for z in [rd[0,:,3],rd[-1,:,3],rd[:,0,3],rd[:,-1,3]])),'status':'formal FAR candidate; actual SKY, MID, NEAR, FULL and runtime QA pending'}
(OUT/'QA-metrics.json').write_text(json.dumps(checks,indent=2))
print(json.dumps(checks,indent=2))

# Generate the 300% display-only inspection file (no enlargement of delivered image).
a=Image.open(OUT/'QA-native-left.png');b=Image.open(OUT/'QA-native-right.png')
o=Image.new('RGB',(1524,600))
o.paste(a.crop((231,160,485,360)).resize((762,600),Image.Resampling.NEAREST),(0,0))
o.paste(b.crop((210,120,464,320)).resize((762,600),Image.Resampling.NEAREST),(762,0))
o.save(OUT/'QA-300pct-display-only.png',optimize=True)
