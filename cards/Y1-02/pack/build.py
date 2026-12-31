from PIL import Image,ImageDraw
import numpy as np
src=Image.open('source.png')
assert src.size==(1024,1536)
a=np.array(src)
print(a[300:1200,160:860,3].min(),a[0,0])
out=Image.new('RGBA',(1000,1480))
for y,end,pos,height in [(0,90,0,71),(90,1446,71,1356),(1446,1536,1427,53)]:
 part=src.crop((12,y,1012,end)).resize((1000,height),Image.Resampling.LANCZOS)
 out.paste(part,(0,pos))
a=np.array(out)
print(np.percentile(a[222:1258,150:850,3],[0,50,100]),a[222:1258,150:850,1].max())
a[:,:,3]=np.clip((a[:,:,3].astype(float)-80)*255/155,0,255)
pack=Image.fromarray(a)
pack.save('Y1-02-pack.png')
top=pack.crop((0,0,1000,192))
body=pack.crop((0,192,1000,1480))
top.save('Y1-02-pack-top.png')
body.save('Y1-02-pack-body.png')
proof=Image.new('RGB',(1200,648),'#262033')
for k in range(3):
 frame=Image.new('RGBA',(1000,1620))
 frame.paste(body,(0,332))
 frame.paste(top,(0,140-70*k))
 if k==0:assert frame.crop((0,140,1000,1620)).tobytes()==pack.tobytes()
 if k==1:ImageDraw.Draw(frame).rectangle((150,362,849,1397),outline='cyan',width=3)
 frame=frame.resize((400,648),Image.Resampling.LANCZOS)
 proof.paste(frame,(400*k,0),frame)
proof.save('proof.webp',quality=94)
assert a[222:1258,150:850,3].min()==255
assert a[222:1258,150:850,1].max()<80
for band in [a[:20],a[-20:]]:
 assert any(150<(row[:,3]==0).sum()<850 for row in band)
assert np.vstack([np.array(Image.open('Y1-02-pack-'+n+'.png')) for n in ['top','body']]).tobytes()==Image.open('Y1-02-pack.png').tobytes()
