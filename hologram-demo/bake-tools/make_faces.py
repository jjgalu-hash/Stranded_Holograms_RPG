import json,base64,io,sys
import numpy as np
from PIL import Image
from import_art import cut,split
D='/tmp/charsetwzz7fkb7/';src={n:D+n+'.jpg' for n in 'Jimbo Julius MaryAnn Mike Shizuka Steven'.split()}
src['Lysandra']='Lysandra1.png';src['Kira']='/mnt/project-files/hologram-demo/art/kira/turnaround.jpg'
out={};strip=Image.new('RGB',(8*180,216),(18,41,46))
for i,(n,p) in enumerate(src.items()):
    f=split(cut(p),5,p)[0];h,w=f.shape[:2];a=f[...,3:4]/255.
    im=Image.fromarray(np.dstack([f[...,:3]*a,f[...,3]]).astype(np.uint8),'RGBa')
    ch=int(h*.44);cw=int(ch*180/216);col=f[:int(h*.2),:,3].sum(0).astype(float);cx=(col*np.arange(w)).sum()/col.sum()
    l=round(cx-cw/2);t=im.crop((l,-int(h*.02),l+cw,-int(h*.02)+ch)).resize((180,216),Image.LANCZOS).convert('RGBA')
    b=io.BytesIO();t.save(b,'WEBP',quality=86);out[n]='data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode();strip.paste(t,(i*180,0),t)
strip.save('faces.png')
open('faces.js','w').write('// Small portraits for the character picker, cut from the front view of each sheet.\nexport default '+json.dumps(out,indent=0)+';\n')
