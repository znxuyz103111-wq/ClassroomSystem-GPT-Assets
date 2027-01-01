from pathlib import Path
import hashlib,json
from PIL import Image
items=[]
sheet=Image.new('RGB',(1120,1080))
for i in range(1,13):
 stem=f'Y1-{i:02d}'
 for n in ['loop','story']:
  f=Path(stem+'-'+n+'.mp4')
  r=json.loads(f.with_suffix('.json').read_text())
  assert r['sha256']==hashlib.sha256(f.read_bytes()).hexdigest()
  r['bytes']=f.stat().st_size
  items.append(r)
 sheet.paste(Image.open(stem+'-story.jpg'),(0,90*(i-1)))
sheet.save('shots.jpg',quality=94)
Path('checks.json').write_text(json.dumps(items,indent=2))
print(sum(i['bytes'] for i in items),sum(i['frames'] for i in items))
