# A posed person for the movement clips: the free Anny body (Apache 2.0, MakeHuman shapes CC0), bent by plain keyframes, no recordings.
# python body.py OUT  -> OUT/mesh.json, OUT/<gesture>.bin (49 frames of vertices, and where the sword is)
import sys, os, json, numpy as np, torch, anny
out=sys.argv[1]; os.makedirs(out,exist_ok=True); only=sys.argv[2:]
m=anny.Anny(facial_actions="all").to(dtype=torch.float32); I=torch.eye(4)[None,None].repeat(1,m.bone_count,1,1)
P={k:.5 for k in m.phenotype_labels}; P['age']=.62; P['gender']=.45; P['weight']=.42; P['muscle']=.55
B=m.bone_labels; ix={b:i for i,b in enumerate(B)}; par=[int(p) for p in m.bone_parents]
def rest(f={}): 
    o=m(pose_parameters=I,phenotype_kwargs=P,facial_actions=f); return o['rest_vertices'][0].detach().numpy().astype(float),o['rest_bone_heads'][0].detach().numpy().astype(float)
V0,H=rest(); FACE={}
def face(a):
    if a not in FACE: FACE[a]=rest({a:1.})[0]-V0
    return FACE[a]
WI=m.vertex_bone_indices.numpy(); WW=m.vertex_bone_weights.numpy().astype(float); WW/=WW.sum(1,keepdims=True); F=np.asarray(m.faces)
n=lambda v:np.asarray(v,float)/max(1e-9,np.linalg.norm(v))
def rot(ax,a): x,y,z=n(ax); K=np.array([[0,-z,y],[z,0,-x],[-y,x,0]]); return np.eye(3)+np.sin(a)*K+(1-np.cos(a))*K@K
def frame(d,u): d=n(d); w=n(np.cross(d,u)); return np.stack([d,np.cross(w,d),w],1)
def part(R,ax,k): # k of the turn about ax that R holds
    ax=n(ax); q=np.array([R[2,1]-R[1,2],R[0,2]-R[2,0],R[1,0]-R[0,1]])@ax; w=1+np.trace(R); return rot(ax,2*np.arctan2(q,w)*k)
X,Y,Z=np.eye(3); rad=np.pi/180
def hand(s): a=H[ix['wrist.'+s]]; d=n(H[ix['finger3-1.'+s]]-a); side=H[ix['finger2-1.'+s]]-H[ix['finger5-1.'+s]]; p=np.cross(d,side)*(-1 if s=='R' else 1); return d,n(p)
# palm direction check: at rest the thumb lies on the palm side
for s in 'LR':
    d,p=hand(s); t=H[ix['finger1-3.'+s]]-H[ix['wrist.'+s]]; print(s,'hand',d.round(2),'palm',p.round(2),'thumb on palm side',round(float(t@p),3))
def solve(k):
    R=[np.eye(3)]*len(B); T=[None]*len(B)
    body=rot(Z,k['turn']*rad); pel=body@rot(X,k['hip']*rad); root=np.array([k['px'],k['py'],k['pz']]); bend=lambda f:rot(Z,k['twist']*rad*f)@rot(X,k['bend']*rad*f)@rot(Y,k['tilt']*rad*f)
    def put(b,r): i=ix[b]; R[i]=r; p=par[i]; T[i]=root+H[i] if p<0 else T[p]+R[p]@(H[i]-H[p])
    fix={}
    for b in B:
        i=ix[b]; p=par[i]; up=R[p] if p>=0 else pel; r=up
        if b=='root': r=pel
        elif b.startswith('spine'): r=body@bend((6-int(b[-1]))/5)@(rot(X,k['hip']*rad) if b=='spine05' else np.eye(3))
        elif b.startswith('neck') or b=='head': f={'neck01':.2,'neck02':.4,'neck03':.6,'head':1}[b]; C=R[ix['spine01']]; r=C@rot(Z,k['yaw']*rad*f)@rot(X,k['nod']*rad*f)@rot(Y,k['cock']*rad*f)
        elif b[:-2]=='clavicle': s=b[-1]; r=up@rot(Y,(-1 if s=='L' else 1)*k['shrug'+s]*rad)
        if b in fix: r=fix[b]
        put(b,r)
        if b[:-2]=='shoulder01' or b[:-2]=='pelvis':
            s=b[-1]; arm=b[0]=='s'; names=['upperarm01.','upperarm02.','lowerarm01.','lowerarm02.','wrist.'] if arm else ['upperleg01.','upperleg02.','lowerleg01.','lowerleg02.','foot.']; a,a2,e,e2,w=[ix[q+s] for q in names]
            A=T[i]+R[i]@(H[a]-H[i]); l1=np.linalg.norm(H[e]-H[a]); l2=np.linalg.norm(H[w]-H[e])
            if arm:
                C=R[ix['spine01']]; sg=1 if s=='L' else -1; h=np.array(k['h'+s])*[sg,1,1]; t=A+C@(h*(l1+l2)); pole=C@(np.array(k['e'+s])*[sg,1,1])
            else: t=H[w]+np.array([k['fx'+s],k['fy'+s],k['fz'+s]]); pole=body@np.array([.25*(1 if s=='L' else -1),-1,0])
            d=t-A; D=min(np.linalg.norm(d),(l1+l2)*.999); D=max(D,abs(l1-l2)+.02); d=n(d); c=(l1*l1+D*D-l2*l2)/(2*l1*D); pl=n(pole-d*(pole@d)); E=A+d*l1*c+pl*l1*np.sqrt(max(0,1-c*c)); Wp=A+d*D
            n0=np.cross(H[e]-H[a],H[w]-H[e]); n1=np.cross(E-A,Wp-E); n1=n1 if np.linalg.norm(n1)>1e-6 else np.cross(E-A,-pl)
            r1=frame(E-A,n1)@frame(H[e]-H[a],n0).T; r2=frame(Wp-E,n1)@frame(H[w]-H[e],n0).T; ax=H[e]-H[a]; rel=R[i].T@r1; tw=part(rel,ax,-.5); fix[names[0]+s]=r1@tw; fix[names[1]+s]=r1; fix[names[2]+s]=r2; fix[names[3]+s]=r2; fix[names[4]+s]=body@rot(X,k['toe'+s]*rad) if not arm else r2
            if arm:
                d0,p0=hand(s); g=k['g'+s]; C=R[ix['head']] if k.get('tohead') else R[ix['spine01']]; M=np.array([sg,1,1]); rh=frame(C@(np.array(g[:3])*M),C@(np.array(g[3:6])*M))@frame(d0,p0).T; fix['wrist.'+s]=rh; fix[names[3]+s]=r2@part(r2.T@rh,H[w]-H[e],.6)
                cu=k['c'+s]; side=np.cross(d0,p0)
                for fi in range(1,6):
                    for j in range(1,4):
                        q=f'finger{fi}-{j}.{s}'
                        if fi==1: th=rot(d0,(-.5 if s=='R' else .5)*cu)@rot(side,cu*[.1,.5,.9][j-1]); fix[q]=rh@th
                        else: fix[q]=rh@rot(side,cu*[1.3,2.7,3.6][j-1]*(1+.04*fi))
    return R,T
S0=dict(px=0,py=0,pz=-.012,turn=0,hip=0,bend=0,tilt=0,twist=0,yaw=0,nod=0,cock=0,shrugL=0,shrugR=0,fxL=0,fyL=0,fzL=0,toeL=0,fxR=0,fyR=0,fzR=0,toeR=0,hL=(.2,-.06,-.95),hR=(.2,-.06,-.95),eL=(.5,1,0),eR=(.5,1,0),gL=(.1,-.12,-1,-1,-.1,-.1),gR=(.1,-.12,-1,-1,-.1,-.1),cL=.28,cR=.28)
# hands: h = where the wrist is from the shoulder (out, back, up, in arm lengths), e = where the elbow points, g = where the fingers point + where the palm looks, c = how closed
def keys(l,base=S0): # [(time, {changes from the base})]: smooth curves through all of them
    full=[(t,{**base,**d}) for t,d in l]; ts=np.array([t for t,_ in full]); names=set().union(*[d.keys() for _,d in full])
    def at(t):
        i=max(0,min(len(ts)-2,int(np.searchsorted(ts,t,side='right')-1))); a,b=ts[i],ts[i+1]; u=(t-a)/(b-a); o={}
        for q in names:
            g=lambda j:np.asarray(full[j][1].get(q,0),float); v0,v1=g(i),g(i+1); sl=lambda j:np.zeros_like(v0) if j<=0 or j>=len(ts)-1 else np.where((g(j)-g(j-1))*(g(j+1)-g(j))>0,(g(j+1)-g(j-1))/(ts[j+1]-ts[j-1]),0); w=b-a
            o[q]=v0*(2*u**3-3*u*u+1)+sl(i)*w*(u**3-2*u*u+u)+v1*(3*u*u-2*u**3)+sl(i+1)*w*(u**3-u*u)
        return o
    return at
J=lambda *l:{k:v for d in l for k,v in d.items()}
def two(a,**f): return {a+'Left':f['v'],a+'Right':f['v']}
both=lambda **k:{q+s:v for q,v in k.items() for s in 'LR'}
smile=J(two('mouthSmile',v=.7),two('cheekSquint',v=.4)); shut=two('eyeBlink',v=1.)
N=49
def wave(t):
    up=lambda o,g:dict(hR=(.5+o*.22,-.30,.50),eR=(.7,.25,-1),gR=(g,-.05,1,0,-1,0),cR=.08,tilt=-2,cock=-4,shrugR=6,**smile)
    return keys([(0,{}),(.2,up(0,0)),(.31,up(.6,.55)),(.42,up(-.5,-.4)),(.53,up(.6,.55)),(.64,up(-.5,-.4)),(.75,up(.3,.3)),(1,{})])(t)
def cheer(t):
    hi=lambda y,z:J(both(h=(.34,-.12,.66+y),e=(1,.1,-.2),g=(.05,-.1,1,0,-1,0),c=.95,shrug=14),dict(pz=z,nod=-10,jawOpen=.6),smile); fl=lambda z,t:{**both(fz=z,toe=t)}
    lo=J(both(h=(.42,-.40,.12),e=(1,.2,-.8),g=(0,-.15,1,0,-1,0),c=.95),dict(pz=-.09,hip=4,bend=4,jawOpen=.25),smile)
    return keys([(0,{}),(.17,lo),(.31,J(hi(.1,.10),fl(.10,20))),(.45,J(lo,dict(pz=-.07))),(.59,J(hi(.1,.10),fl(.10,20))),(.74,J(lo,dict(pz=-.05))),(1,{})])(t)
def yell(t):
    cup=lambda b,o,x=0:J(both(h=(-.10,-.44,.155),e=(1,-.2,-.9),g=(-.10,-.42,1,-1,.25,.2),c=.12),dict(bend=b,nod=-4,jawOpen=o,mouthFunnel=o*.35,browInnerUp=o*.3,py=x),two('browDown',v=.5*o),two('eyeSquint',v=.5*o))
    return keys([(0,{}),(.2,cup(-9,.15,.02)),(.34,cup(12,1,-.03)),(.5,cup(10,.9,-.03)),(.58,cup(7,.6,-.02)),(.66,cup(13,1,-.03)),(.78,cup(9,.8,-.02)),(1,{})])(t)
def cry(t): # goes round: two sobs
    q=2*np.pi*t; s=.5-.5*np.cos(2*q); w=np.sin(4*q)
    return J(S0,both(h=(-.175+.012*w,-.44,.185+.02*s),e=(.9,-.3,-1),g=(-.45,.02,.85,.15,1,0),c=1.,shrug=8+7*s),dict(bend=9+4*s,hip=3,nod=20+4*s,pz=-.03-.008*s,jawOpen=.25+.25*s),two('mouthFrown',v=.9),dict(browInnerUp=1.),shut,two('mouthStretch',v=.4))
def sleep(t): # goes round: one slow breath, both hands under the cheek
    s=.5-.5*np.cos(2*np.pi*t); return J(S0,dict(tohead=1,cock=-24,nod=8,tilt=-3,twist=0,bend=2-2.5*s,shrugL=3+3*s,shrugR=3+3*s,pz=-.02+.004*s,jawOpen=.04+.05*s,hL=(-.46,-.37,.0+.012*s),hR=(-.06,-.35,.03+.012*s),eL=(.5,-.2,-1),eR=(.8,-.1,-1),gL=(-.25,.22,1,-1,.1,-.3),gR=(.15,.22,1,-1,-.1,.1),cL=.06,cR=.06),shut,two('mouthSmile',v=.25))
def strike(t): # sword in the right hand
    g=lambda fx,fy,fz,px,py,pz:dict(gR=(fx,fy,fz,px,py,pz)); st=dict(cR=1.,sword=1)
    low=J(st,dict(hR=(.26,-.16,-.86),eR=(.6,1,0)),g(.1,-.35,-1,-1,-.1,.05)); foc=two('browDown',v=.7)
    back=J(st,foc,dict(hR=(.42,.02,.46),eR=(1,.3,-.5),twist=-26,turn=-8,bend=-5,yaw=22,hL=(.25,-.55,-.25),eL=(1,.2,-1),pz=-.04,shrugR=12),g(.1,.5,.8,-1,-.35,.3))
    mid=J(st,foc,dict(hR=(-.05,-.86,.12),eR=(1,0,-.5),twist=12,turn=4,bend=8,yaw=-10,hL=(.4,-.2,-.6),pz=-.10,py=-.07,fyR=-.16,jawOpen=.3),g(-.1,-1,.15,-1,.1,-.2))
    end=J(st,foc,dict(hR=(-.52,-.55,-.52),eR=(.5,-.4,-.5),twist=34,turn=8,bend=16,yaw=-28,hL=(.5,.1,-.6),pz=-.13,py=-.09,fyR=-.18,jawOpen=.35),g(-.75,-.45,-.6,-.45,.5,.1))
    return keys([(0,low),(.28,back),(.36,back),(.46,mid),(.54,end),(.66,J(end,dict(pz=-.12))),(1,low)])(t)
def slam(t):
    foc=J(two('browDown',v=1.),two('noseSneer',v=.7)); up=J(foc,both(h=(-.02,-.1,.72),e=(1,-.1,-.1),g=(-.2,.1,1,-.3,-1,0),c=1.,shrug=14),dict(bend=-14,nod=6,jawOpen=.7,pz=-.02,py=.03)); dn=J(foc,both(h=(-.06,-.66,-.56),e=(1,.1,0),g=(-.12,-.7,-.7,-1,-.2,0),c=1.),dict(bend=34,hip=14,nod=-34,pz=-.2,py=.06,jawOpen=.9))
    return keys([(0,{}),(.3,up),(.4,up),(.53,dn),(.58,J(dn,dict(pz=-.17))),(.7,J(dn,dict(pz=-.19))),(1,{})])(t)
ALL=dict(wave=wave,cheer=cheer,yell=yell,cry=cry,sleep=sleep,strike=strike,slam=slam)
if not only:
    b=WI[np.arange(len(V0)),WW.argmax(1)]; json.dump(dict(faces=F.tolist(),rest=V0.round(4).tolist(),bone=b.tolist(),bones=B,heads=H.round(4).tolist()),open(out+'/mesh.json','w'))
NO=lambda q:q in S0 or q in('tohead','sword')
for name,f in ALL.items():
    if only and name not in only: continue
    fr=[]; sw=[]
    for i in range(N):
        k=f(i/(N-1) if name not in('cry','sleep') else i/48); R,T=solve(k); V=V0+sum(float(np.clip(v,0,1))*face(q) for q,v in k.items() if not NO(q) and abs(v)>1e-3)
        R=np.array(R); T=np.array(T); p=np.einsum('vkij,vkj->vki',R[WI],V[:,None]-H[WI])+T[WI]; fr.append((p*WW[...,None]).sum(1).astype('<f4'))
        h=ix['wrist.R']; d0,p0=hand('R'); mid=(H[ix['finger3-1.R']]*.55+H[ix['wrist.R']]*.45)+p0*.035; side=n(H[ix['finger2-1.R']]-H[ix['finger5-1.R']]); sw.append([*(T[h]+R[h]@(mid-H[h])),*(R[h]@n(side+d0*.45))] if k.get('sword') else [0]*6)
    with open(f'{out}/{name}.bin','wb') as o: o.write(np.array(sw,'<f4').tobytes()+np.array(fr).tobytes())
    print(name,'ok',np.array(fr).min((0,1)).round(2),np.array(fr).max((0,1)).round(2))
