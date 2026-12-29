import json,base64,io
from PIL import Image
S=json.load(open('size.json'));O=json.load(open('of.json'))
for n,(W,H) in S.items():
    im=Image.frombytes('L',(W,H),bytes(v*40 for v in open(n+'.lab','rb').read()));b=io.BytesIO();im.save(b,'PNG',optimize=True)
    open(f'/root/island/art/{n}.parts.js','w').write('window.PARTS = window.PARTS || {};\nPARTS.%s = "data:image/png;base64,%s";\n'%(n,base64.b64encode(b.getvalue()).decode()))
