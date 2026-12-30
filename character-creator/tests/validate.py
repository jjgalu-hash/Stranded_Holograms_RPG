# Ask a real ComfyUI to check every built-in workflow: node names, inputs, links and types
import json,glob,urllib.request as u,io
import subprocess
B='http://127.0.0.1:8188/api/'
subprocess.run(['curl','-s','-F','image=@/root/cc/creator/walks/MaryAnn-side.mp4',B+'upload/image'],check=True,stdout=subprocess.DEVNULL)
subprocess.run('ffmpeg -v error -y -i /root/cc/creator/walks/MaryAnn-side.mp4 -frames:v 1 /tmp/look/one.png; curl -s -F image=@/tmp/look/one.png '+B+'upload/image',shell=True,check=True)
import sys
for f in sorted(glob.glob('/root/cc/creator/workflows/*.json')):
    d=json.load(open(f))
    for k in ('draw','edit','walk'):
        if k not in d: continue
        g=d[k]
        for x in g.values():
            if x['class_type']=='LoadImage': x['inputs']['image']='one.png'
            if x['class_type']=='LoadVideo': x['inputs']['file']='MaryAnn-side.mp4'
        try: r=u.urlopen(u.Request(B+'prompt',json.dumps({'prompt':g}).encode(),{'Content-Type':'application/json'})); a=json.load(r); print(d['id'],k,'ACCEPTED',a.get('node_errors'))
        except u.HTTPError as e: print(d['id'],k,'REFUSED',e.read().decode()[:1500])
