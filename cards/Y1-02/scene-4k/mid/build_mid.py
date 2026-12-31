#!/usr/bin/env python3
"""Original parallax bridges: align actual source stones to water and reflect only their exact silhouette."""
from pathlib import Path
from PIL import Image
import scipy.ndimage as ndi
import numpy as np
import hashlib,json
ROOT=Path(__file__).resolve().parent
OUT=ROOT/'out';OUT.mkdir(exist_ok=True)
W,H=4096,2048
NAMES=['left','right']
placement={'left':{'x':84,'waterline':1450,'scale':.72,'sourceWaterY':600},'right':{'x':2570,'waterline':1420,'scale':.70,'sourceWaterY':600}}
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def clean(im):
 a=np.array(im.convert('RGBA'));a[a[:,:,3]<7]=0;a[a[:,:,3]==0,:3]=0
 return Image.fromarray(a)
def infop(im):
 a=np.asarray(im);al=a[:,:,3]
 return {'size':list(im.size),'transparentPixels':int((al==0).sum()),'nonzeroRGBUnderAlpha0':int(np.count_nonzero(a[:,:,:3][al==0])),'alphaGt8Bounds':list(Image.fromarray((al>8).astype('uint8')*255).getbbox() or ())}
def store(p,im):
 p=OUT/p;im.save(p,optimize=True);q=np.array(Image.open(p));assert np.array_equal(q,np.array(im));return {**infop(im),'sha256':sha(p),'losslessReadbackDiff':int(np.count_nonzero(q!=np.array(im)))}
full_geo=Image.new('RGBA',(W,H));full_ref=Image.new('RGBA',(W,H))
dock_path=ROOT/'sources'/'dock-original.png'
dock_src=clean(Image.open(dock_path))
# The piers run away from each bridge end toward the far town. All bridge+piers
# live in MID, with overlap at the bridge floor. Modular wharf source used
# four times in varying size/mirroring; independent bridge designs are preserved.
dock_cfg={
 'left':[(225,.215,False),(1345,.213,True)],
 'right':[(2770,.195,True),(3820,.191,False)]
}

# A shallow common landing promenade runs along each shore before individual piers.
# Render from actual original stone material pixels rather than enlarging the concept.
# Clear continuous walking surface gives all four piers a destination even with FAR offsets.
prom_cfg={'left':(180,1800),'right':(2260,3910)}
def promenade(x0,x1,water_y=1230):
 dst=Image.new('RGBA',(W,H))
 # source stone floor and wall texture original samples, reduced to native scene scale.
 toptex=np.array(dock_src.crop((345,700,670,922)).convert('RGB').resize((163,36),Image.Resampling.LANCZOS))
 walltex=np.array(dock_src.crop((98,1374,925,1505)).convert('RGB').resize((414,66),Image.Resampling.LANCZOS))
 L=x1-x0
 patch=np.zeros((55,L,4),np.uint8); yy,xx=np.mgrid[:55,:L]
 # y=1113 top; far ledge sits behind near source stairs. Low shadow blends with FAR masonry.
 for z in range(55):
  if z<35:
   row=toptex[min(35,z),((np.arange(L)*1.04+27*z/35)%163).astype(int)].astype(float)*np.array([.88,.84,.98])
  else:
   row=walltex[(z-35)%66,np.arange(L)%414].astype(float)*np.array([.78,.80,.95])
  if z==34:row*=1.18
  if z==38:row*=.70
  row*=(.94+.07*np.sin(np.arange(L)/73)+.045*np.sin(np.arange(L)/29+z*.04))[:,None]
  # slight fade at edges and underwater boundary; no hard rectangular alpha beyond shore.
  edge=np.clip(np.minimum(np.arange(L)/20,(L-1-np.arange(L))/20),0,1)
  a=edge*(1 if z<49 else (55-z)/6)
  patch[z,:,:3]=np.uint8(np.clip(row,0,255));patch[z,:,3]=np.uint8(255*a)
 patch[patch[:,:,3]==0,:3]=0
 dst.alpha_composite(Image.fromarray(patch),(x0,water_y-117))
 return dst
meta={}
for name in NAMES:
 s=placement[name];p=ROOT/'sources'/(name+'-bridge-original.png');src=Image.open(p);original=np.array(src)
 scale=s['scale'];scaled=clean(clean(src).resize((round(src.width*scale),round(src.height*scale)),Image.Resampling.LANCZOS))
 wl=s['waterline'];cut=round(s['sourceWaterY']*scaled.height/src.height)
 x=s['x'];y=wl-cut
 geom=Image.new('RGBA',(W,H))
 prom=promenade(*prom_cfg[name]);full_geo.alpha_composite(prom)
 dock_points=[]
 for center,dscale,mirror in dock_cfg[name]:
  piece=clean(dock_src.resize((round(dock_src.width*dscale),round(dock_src.height*dscale)),Image.Resampling.LANCZOS))
  if mirror:piece=piece.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
  px=center-piece.width//2;py=wl-round(1524*dscale)
  geom.alpha_composite(piece,(px,py))
  dock_points.append({'centerX':center,'placement':[px,py],'scale':dscale,'mirrored':mirror,'frontWaterline':wl})
 # Check pier and bridge platform overlap before their composite.
 before=np.array(geom)[:,:,3]
 bridge_only=Image.new('RGBA',(W,H));bridge_only.alpha_composite(scaled,(x,y))
 bridge_alpha=np.array(bridge_only)[:,:,3]
 overlap={};prom_overlap={}
 pa=np.array(prom)[:,:,3]
 for center,dscale,mirror in dock_cfg[name]:
  lo=center-round(400*dscale);hi=center+round(400*dscale)
  y0=wl-round(220*dscale);y1=wl-10
  patch=(before[y0:y1,lo:hi]>64)&(bridge_alpha[y0:y1,lo:hi]>64)
  overlap[str(center)]=int(patch.sum())
  assert patch.sum()>1000,(name,center,patch.sum())
  # Far end is connected to a common MID promenade, not a FAR building facade.
  r0=1113;r1=1149;po=(before[r0:r1,lo:hi]>64)&(pa[r0:r1,lo:hi]>64)
  prom_overlap[str(center)]=int(po.sum())
  assert po.sum()>500,(name,center,po.sum())
 geom.alpha_composite(scaled,(x,y));g=np.array(geom);g[wl:]=0
 geom=Image.fromarray(g);full_geo.alpha_composite(geom)
 # Shore contact ranges avoid arch opening. Actual row below left/right landings.
 checks={}
 for k,(f0,f1) in {'a':(.06,.23),'b':(.77,.94)}.items():
  lo=x+round(f0*scaled.width);hi=x+round(f1*scaled.width)
  checks[k]=float((g[wl-1,lo:hi,3]>64).mean())
  assert checks[k]>.99,(name,k,checks)
 # True hole at mid-arch center (an alpha check, not a structural engineering certification).
 xx=x+round(.50*scaled.width);yy=y+round(500*scaled.height/src.height)
 hole=g[max(0,yy-10):yy+11,xx-10:xx+11,3]
 assert np.count_nonzero(hole)==0,(name,'arch blocked')
 # Reflect individual source bridges across their respective near waterlines.
 top=g[:wl].astype(np.float32)/255;top[:,:,:3]*=top[:,:,3:4]
 r=np.zeros((H,W,4),np.uint8);xs=np.arange(W,dtype=np.float32);rh=min(400,H-wl);total=0;outside=0
 for i in range(rh):
  sy=wl-1-i/.70
  v=(1.1+min(i/48,7.5))*(np.sin(i*.13)+.45*np.sin(i*.072+1)+.2*np.sin(i*.35))
  coords=np.array([np.full(W,sy,dtype=np.float32),xs+v])
  sample=np.stack([ndi.map_coordinates(top[:,:,c],coords,order=1,mode='constant',cval=0,prefilter=False) for c in range(4)],axis=-1)
  sa=sample[:,3];rgb=np.divide(sample[:,:3],sa[:,None],out=np.zeros_like(sample[:,:3]),where=sa[:,None]>1e-5)
  atten=(.60*np.exp(-i/205))*(.74+.26*(.5+.5*np.cos(i*.17+np.cos(xs*.006+i*.014))))*(1-min(1,i/rh)**3)
  rgb=np.clip(rgb*np.array([.73,.65,.82])[None,:]+np.array([0,.003,.017]),0,1)
  row=np.rint(np.concatenate([rgb,(sa*atten)[:,None]],axis=1)*255).astype(np.uint8);row[row[:,3]<2]=0;row[row[:,3]==0,:3]=0;r[wl+i]=row
  y0=int(np.floor(sy));y1=int(np.ceil(sy));support=ndi.maximum_filter1d(np.maximum(g[y0,:,3],g[y1,:,3]),size=49,mode='constant')>0
  present=row[:,3]>1;total+=int(present.sum());outside+=int((present&~support).sum())
 assert outside==0
 full_ref.alpha_composite(Image.fromarray(r))
 meta[name]={'source':{**infop(src),'sha256':sha(p)},'placement':{'x':x,'y':y,'nativeDownsampleScale':scale,'waterline':wl,'sourceWaterY':s['sourceWaterY'],'scaledSize':list(scaled.size)},'dockPlacements':dock_points,'dockBridgeOverlapPx':overlap,'dockPromenadeTopOverlapPx':prom_overlap,'promenadeBounds':[prom_cfg[name][0],1113,prom_cfg[name][1],1168],'shoreContactFractions':checks,'archCenter21x21NonzeroAlphaPixels':int(np.count_nonzero(hole)),'reflectionPresentPixels':total,'reflectionOutsideSourceSupport':outside}
combined=clean(Image.alpha_composite(full_ref,full_geo))
# Promenade shares the same far waterline; retain the source FAR reflections behind
# its low seawall. Add physically approximate reflection from its real MID pixels
# behind the two closer bridge reflections.
prom_total=Image.new('RGBA',(W,H));prom_total.alpha_composite(promenade(*prom_cfg['left']));prom_total.alpha_composite(promenade(*prom_cfg['right']))
pma=np.array(prom_total);pr=np.zeros_like(pma)
for i in range(86):
 sy=1229-int(i/.72)
 if sy<1113:break
 row=pma[sy].copy();row[:,:3]=np.rint(row[:,:3]*np.array([.65,.60,.75])[None,:]).astype(np.uint8)
 row[:,3]=np.rint(row[:,3].astype(float)*.36*np.exp(-i/42)*(1-i/86)).astype(np.uint8);row[row[:,3]==0]=0
 pr[1230+i]=row
full_ref=Image.alpha_composite(Image.fromarray(pr),full_ref)
combined=clean(Image.alpha_composite(full_ref,full_geo))
# Final alpha cleanup same function; no separate opaque water layer to obscure FAR.
results={}
for filename,img in [('Y1-02-mid.png',combined),('Y1-02-mid-geometry.png',clean(full_geo)),('Y1-02-mid-reflection.png',clean(full_ref))]:
 results[filename]=store(filename,img)
# Inspect FAR + MID under temporary reference colors (not formal SKY).
far_dir=ROOT.parent/'y102-far'/'out'
if not far_dir.exists():far_dir=ROOT.parent/'far'
far=Image.open(far_dir/'Y1-02-far.png').convert('RGBA')
yy=np.arange(H)[:,None];t=np.clip(yy/1230,0,1)
sky=np.array([10.,8.,36.])*(1-t)+np.array([57.,33.,70.])*t;a=np.broadcast_to(sky[:,None,:],(H,W,3)).copy()
for j in range(1230,H):
 d=(j-1230)/(H-1230);base=np.array([23,25,57])*(1-d)+np.array([13,22,48])*d
 a[j,:,:]=base+(np.sin(j*.095)+.35*np.sin(j*.29))*1.55
bg=Image.fromarray(np.uint8(np.clip(a,0,255)),'RGB').convert('RGBA')
def render(fdx=0,mdx=0,mdy=0):
 im=bg.copy();im.alpha_composite(far,(fdx,0));im.alpha_composite(combined,(mdx,mdy));return im.convert('RGB')
prev=render();prev.resize((1536,768),Image.Resampling.LANCZOS).save(OUT/'QA-FAR-MID.png',optimize=True)
prev.crop((80,1020,1300,1600)).save(OUT/'QA-left-native.png',optimize=True)
prev.crop((2610,1030,3880,1580)).save(OUT/'QA-right-native.png',optimize=True)
panel=Image.new('RGB',(1280,3*640))
for i,(dx0,dx1,dy1) in enumerate([(-52,52,8),(0,0,0),(52,-52,-8)]):
 panel.paste(render(dx0,dx1,dy1).resize((1280,640),Image.Resampling.LANCZOS),(0,640*i))
panel.save(OUT/'QA-parallax-three.png',optimize=True)
far_geom=np.array(Image.open(far_dir/'Y1-02-far-geometry.png'))[:,:,3]
prom_support={}
for fdx,mdx,mdy in [(-52,52,8),(0,0,0),(52,-52,-8)]:
 values={}
 for n,(x0,x1) in prom_cfg.items():
  row=far_geom[1160+mdy,x0+mdx-fdx:x1+mdx-fdx]
  values[n]=float((row>64).mean())
  assert values[n]==1,(n,fdx,mdx,mdy,values)
 prom_support[str([fdx,mdx,mdy])]=values
rd=np.array(combined)
metrics={'width':W,'height':H,'sourceBridgeChecks':meta,'dockSource':{**infop(Image.open(dock_path)),'sha256':sha(dock_path)},'outputs':results,'finalFrameEdgeNonzeroAlpha':int(sum(np.count_nonzero(z) for z in [rd[0,:,3],rd[-1,:,3],rd[:,0,3],rd[:,-1,3]])),'parallaxPreviewOffsets':[[-52,52,8],[0,0,0],[52,-52,-8]],'promenadeFARSupportAtY1160':prom_support,'status':'MID candidate; actual SKY/NEAR, world shore connectivity, full camera/runtime pending'}
(OUT/'QA-metrics.json').write_text(json.dumps(metrics,indent=2))
print(json.dumps(metrics,indent=2))
