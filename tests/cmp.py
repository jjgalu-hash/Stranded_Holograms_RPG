import json,sys
a,b=[json.load(open(f)) for f in sys.argv[1:3]]
for k in ['first','game','people','tiles','keys','stored','menu','say','log','err']:
    x,y=a.get(k),b.get(k); 
    if x==y: print('same',k); continue
    print('DIFF',k)
    if k in('first','game'):
        x,y=json.loads(x),json.loads(y)
        for q in sorted(set(x)|set(y)):
            if x.get(q)!=y.get(q): print('   ',q,json.dumps(x.get(q))[:150],'|',json.dumps(y.get(q))[:150])
    else: print('   ',str(x)[:300],'|',str(y)[:300])
