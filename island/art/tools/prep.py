from PIL import Image
import json
N=['Kira','Lysandra','Julius','Shizuka','Jimbo','MaryAnn','Mike','Steven'];S={}
for n in N:
    im=Image.open(f'/root/look/{n}_c.png').convert('RGBA');S[n]=im.size;open(f'/root/look/{n}.rgba','wb').write(im.tobytes())
json.dump(S,open('/root/look/size.json','w'))
