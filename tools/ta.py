import json,sys,re
sys.path.insert(0,'/root/work')
a,b=int(sys.argv[1]),int(sys.argv[2])
import glob
al=[]
for f in sorted(glob.glob('/root/work/site/texts/tanya-0*.json')):
    al+=json.load(open(f))
if '-k' in sys.argv: print(len(al), str(al[a])[:600])
for t in al[a:b]:
    print('##',t['ref'],{k:v for k,v in t.items() if k not in('he','en','ref')})
    for i,p in enumerate(t['en'],1): print(i,re.sub('<[^>]+>','',p))
