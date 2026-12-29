import re,base64,io
from PIL import Image
import glob,os
for f in sorted(glob.glob('/root/island/art/*.js')):
    n=os.path.basename(f)[:-3]; s=open(f).read(); keys=re.findall(r'"(\w+)": ?("data:[^"]{0,30}|[^",}]+)',s); print(n,[(k,v[:40]) for k,v in keys])
    for k,b in re.findall(r'"([a-z]+)": ?"data:image/\w+;base64,([^"]+)"',s): im=Image.open(io.BytesIO(base64.b64decode(b))); im.save(f'{n}_{k}.png'); print(' ',k,im.size,im.mode)
