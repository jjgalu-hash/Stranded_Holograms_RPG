import json,sys,subprocess,os
def tok(r): return json.loads(subprocess.check_output(['curl','-s',f'https://auth.docker.io/token?service=registry.docker.io&scope=repository:{r}:pull']))['token']
A='application/vnd.oci.image.index.v1+json, application/vnd.oci.image.manifest.v1+json, application/vnd.docker.distribution.manifest.v2+json, application/vnd.docker.distribution.manifest.list.v2+json'
def man(r,t): return json.loads(subprocess.check_output(['curl','-s','-H','Authorization: Bearer '+tok(r),'-H','Accept: '+A,f'https://registry-1.docker.io/v2/{r}/manifests/{t}']))
def blob(r,d,o): 
  c=subprocess.call(['curl','-sSL','--fail','--retry','3','-H','Authorization: Bearer '+tok(r),'-o',o,f'https://registry-1.docker.io/v2/{r}/blobs/{d}']); h=subprocess.check_output(['sha256sum',o]).split()[0].decode(); assert 'sha256:'+h==d,(c,h,d)
if sys.argv[1]=='img':
  m=man('ollama/ollama','latest'); d=[x for x in m['manifests'] if x['platform']['architecture']=='amd64'][0]['digest']; m=man('ollama/ollama',d)
  for i,l in enumerate(m['layers']): print(i,l['size'],l['digest'],flush=True)
  if len(sys.argv)>2:
    for i in sys.argv[2:]: blob('ollama/ollama',m['layers'][int(i)]['digest'],f'layer{i}.tgz')
else: blob('ai/'+sys.argv[1],'sha256:'+sys.argv[2],sys.argv[3])
