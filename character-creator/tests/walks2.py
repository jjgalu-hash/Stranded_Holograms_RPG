import sys; sys.path.insert(0,'/mnt/project-files/hologram-demo/bake-tools')
import numpy as np, subprocess
from PIL import Image
from import_clips import frames
SRC='/mnt/project-files/island/art/originals/'; N=49; W,H=480,832; TALL=700; FOOT=776
who=sys.argv[1]; M=np.load(f'/tmp/look/{who}.npy'); t=np.arange(N)
for view,s0 in [('front',20),('back',100),('side',191 if who=='Steven' else 184)]:
    m=M[s0:s0+N]; F=frames(SRC+who+'.mp4',s0+1,s0+N)
    fit=lambda v,k:np.polyval(np.polyfit(t,v,k),t)
    k=TALL/np.median(m[:,1]-m[:,0]); cx=fit(m[:,4],1 if view=='side' else 0); by=np.full(N,np.percentile(m[:,1],80))
    p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r','24','-i','-','-c:v','libx264','-crf','14','-pix_fmt','yuv420p','-movflags','+faststart',f'creator/walks/{who}-{view}.mp4'],stdin=subprocess.PIPE)
    out=[]
    for f,x,b in zip(F,cx,by):
        a=np.asarray(f); bg=tuple(int(v) for v in np.median(np.concatenate([a[:6].reshape(-1,3),a[-6:].reshape(-1,3)]),0))
        box=(x-W/2/k, b-FOOT/k, x+W/2/k, b+(H-FOOT)/k); big=Image.new('RGB',(f.width+800,f.height+400),bg); big.paste(f,(400,200))
        g=big.crop(tuple(round(v+(400 if i%2==0 else 200)) for i,v in enumerate(box))).resize((W,H),Image.LANCZOS); out.append(g); p.stdin.write(g.tobytes())
    p.stdin.close(); assert p.wait()==0
    c=Image.new('RGB',(W*8//4,H//4)); [c.paste(out[i*6].resize((W//4,H//4)),(i*W//4,0)) for i in range(8)]; c.save(f'/tmp/look/{who}-{view}.png')
