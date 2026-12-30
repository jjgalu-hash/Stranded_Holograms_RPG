# Hangs a long swinging braid on MaryAnn's walk, so Wan Animate 2 has moving hair to copy. python braid.py back|side
import sys, subprocess, math; sys.path.insert(0,'/mnt/project-files/hologram-demo/bake-tools'); sys.dont_write_bytecode=True
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from import_art import cut
from import_clips import frames
view=sys.argv[1]; W,H,N,CYC,S=480,832,49,24,3
F=frames(f'creator/walks/MaryAnn-{view}.mp4',1,N); A=[cut(f)[...,3] for f in F]
head=[]
for f,a in zip(F,A):
    m=a>128; top=np.flatnonzero(m.any(1))[0]; im=np.asarray(f).astype(int)
    band=m[top+30:top+100]&(im[top+30:top+100].sum(2)<260); xs=np.flatnonzero(band.sum(0)>12); head.append((top,(band.sum(0)*np.arange(W)).sum()/band.sum(),xs[0]))
head=np.array(head,float); t=np.arange(N)
def smooth(v,k): # keep the walk's own rhythm, drop the jitter
    B=np.c_[np.ones(N),t]+0.; 
    for h in range(1,k+1): B=np.c_[B,np.sin(2*np.pi*h*t/CYC),np.cos(2*np.pi*h*t/CYC)]
    c=np.linalg.lstsq(B,v,rcond=None)[0]; return B@c,c
top,_=smooth(head[:,0],2); hx,c=smooth(head[:,1],2); left,_=smooth(head[:,2],2)
ph=math.atan2(c[3],c[2]); amp=math.hypot(c[2],c[3]); print(view,'head sway',round(amp,1),'px, phase',round(ph,2))
c2=smooth(head[:,0],2)[1]; bob=math.atan2(c2[5],c2[4])
def spine(i):
    w=2*np.pi*i/CYC; P=[]
    for s in np.linspace(0,1,60):
        if view=='back': x=hx[i]+62*s**1.25*math.sin(w+ph-math.pi/2-1.1*s); y=top[i]+92+262*s-10*s*abs(math.sin(w+ph-math.pi/2-1.1*s))
        else: x=left[i]+14-16*s-(8+34*s**1.3)*(.5+.5*math.sin(2*w+bob-1.2*s))*s**.4; y=top[i]+88+262*s-9*s*(.5+.5*math.sin(2*w+bob-1.2*s-.8))
        P.append((x,y))
    return np.array(P)
def braid(P):
    im=Image.new('RGBA',(W*S,H*S)); d=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))]; full=d[-1]; body=full*.86; step=11.5
    at=lambda u:(np.interp(u,d,P[:,0]),np.interp(u,d,P[:,1]))
    def lobe(u,side,wide):
        (x0,y0),(x1,y1)=at(max(0,u-3)),at(min(full,u+3)); ang=math.degrees(math.atan2(x1-x0,y1-y0)); L,B=int(wide*1.05*S),int(19*S); k=Image.new('RGBA',(L+8,L+8)); g=ImageDraw.Draw(k); m=(L+8)//2
        g.ellipse((4,m-B//2,4+L,m+B//2),fill=(50,34,28,255)); g.ellipse((4+S,m-B//2+S,4+L-S,m+B//2-S),fill=(72,49,40,255))
        for q,cx in ((-.22,(96,68,55)),(0,(112,80,64)),(.2,(88,61,50))): g.arc((4+S*2,m-B//2+q*B,4+L-S*2,m+B//2+q*B),200,340,fill=cx+(255,),width=max(1,S//2+1))
        k=k.rotate(ang+side*48,Image.BICUBIC); x,y=at(u); nx=math.cos(math.radians(ang)); ny=-math.sin(math.radians(ang)); im.alpha_composite(k,(max(0,int((x+side*wide*.24*nx)*S-k.width/2)),max(0,int((y+side*wide*.24*ny)*S-k.height/2))))
    g=ImageDraw.Draw(im)
    for v in np.arange(0,body,2): x,y=at(v); q=11-4*v/body; g.ellipse(((x-q)*S,(y-q)*S,(x+q)*S,(y+q)*S),fill=(48,32,27,255))
    us=np.arange(0,body,step)
    for n in range(len(us)-1,-1,-1): lobe(us[n],1 if n%2 else -1,34-11*us[n]/body)
    # band and loose end
    end=[at(v) for v in np.linspace(body-2,full,12)]; 
    for j,(x,y) in enumerate(end): r=(9+5*math.sin(math.pi*j/11*.9))*(1 if j<9 else (12-j)/4); g.ellipse(((x-r)*S,(y-r*.9)*S,(x+r)*S,(y+r*.9)*S),fill=(58,39,32,255))
    x,y=at(body-3); g.ellipse(((x-10)*S,(y-5)*S,(x+10)*S,(y+5)*S),fill=(190,40,45,255))
    return im.convert('RGBa').resize((W,H),Image.LANCZOS).filter(ImageFilter.GaussianBlur(.6)).convert('RGBA')
p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r','24','-i','-','-c:v','libx264','-crf','14','-pix_fmt','yuv420p','-movflags','+faststart',f'creator/walks/Braid-{view}.mp4'],stdin=subprocess.PIPE); out=[]
for i,f in enumerate(F):
    b=braid(spine(i)); base=f.convert('RGBA')
    if view=='back':
        sh=Image.new('RGBA',(W,H),(20,15,30,0)); sh.putalpha(b.getchannel('A').filter(ImageFilter.GaussianBlur(4)).point(lambda v:int(v*.35))); m=Image.fromarray(A[i]); sh.putalpha(Image.composite(sh.getchannel('A'),Image.new('L',(W,H)),m)); g=Image.alpha_composite(Image.alpha_composite(base,sh),b)
    else: # behind the body and the arm, over the green, but in front where it leaves the hair
        g=Image.alpha_composite(base,b); keep=A[i].astype(float)/255; yy=np.arange(H)[:,None]; k=np.clip((yy-(top[i]+100))/14,0,1)*keep; g=Image.fromarray((np.asarray(g.convert('RGB'))*(1-k[...,None])+np.asarray(f)*k[...,None]).astype(np.uint8))
    g=g.convert('RGB'); out.append(g); p.stdin.write(g.tobytes())
p.stdin.close(); assert p.wait()==0
c=Image.new('RGB',(300*8,480)); [c.paste(out[i*3].crop((90,40,390,520)),(i*300,0)) for i in range(8)]; c.save(f'/tmp/look/braid-{view}.png')
