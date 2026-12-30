# Cut steady front/back/side walks out of JJ's own Grok videos, each 49 frames, 480x832, figure centred and the same height
import sys; sys.path.insert(0,'/mnt/project-files/hologram-demo/bake-tools')
import numpy as np, subprocess
from PIL import Image
from import_art import cut
from import_clips import frames
from scipy import ndimage as nd
SRC='/mnt/project-files/island/art/originals/'
N=49; W,H=480,832; TALL=700; FOOT=776
for who in ['MaryAnn','Steven','Shizuka','Jimbo']:
    F=frames(SRC+who+'.mp4',1,241); M=[]
    for f in F:
        c=cut(f,False)[...,3]>90; y=np.flatnonzero(c.any(1)); x=np.flatnonzero(c.any(0))
        band=c[y[0]:y[0]+int(len(y)*.5)].sum(0); M.append((y[0],y[-1]+1,x[0],x[-1]+1,(band*np.arange(len(band))).sum()/band.sum()))
    M=np.array(M); w=M[:,3]-M[:,2]; 
    print(who); print(' '.join(f'{i}:{int(w[i])}/{int(M[i,1]-M[i,0])}/{int(M[i,4])}' for i in range(0,241,8)))
    np.save(f'/tmp/look/{who}.npy',M)
