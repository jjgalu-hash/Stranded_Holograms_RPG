import base64,io,json
import numpy as np
from PIL import Image
faces={}
for n in ('Claude','Grokbot','GPT','Gemini'):
    im=Image.open(f'{n}.png').convert('RGBA');a=np.asarray(im)[...,3]/255.;W,H=120,208;g=np.zeros_like(a)
    for r in range(8):
        for c in range(16):
            t=a[r*H:r*H+H,c*W:c*W+W];b=np.pad(t,8)
            for _ in range(3):
                for ax in (0,1):
                    b=sum(np.roll(b,k,ax) for k in (-2,-1,0,1,2))/5
            g[r*H:r*H+H,c*W:c*W+W]=np.clip((1-b[8:-8,8:-8])*1.7,0,1)*t
    g=g*.4;px=np.asarray(im).astype(float);px[...,:3]=255*(px[...,:3]/255)**1.35*.9;im=Image.fromarray(px.astype(np.uint8),'RGBA')
    def enc(i,**k):
        b=io.BytesIO();i.save(b,'WEBP',**k);return 'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
    c=enc(im,quality=78,method=6);r=enc(Image.fromarray((g*255).astype(np.uint8)).convert('RGB'),quality=55,method=6)
    open(f'/root/island/art/{n}.js','w').write('window.SHEETS = window.SHEETS || {};\nSHEETS.%s={"c": "%s","r": "%s"};\n'%(n,c,r));print(n,len(c),len(r))
