import json,glob,sys,re,datetime
lm=[]
for f in sorted(glob.glob('/root/work/site/texts/lm-??.json')): lm+=json.load(open(f))
D=json.load(open('/root/work/site/texts/lm-days.json'))
for d in sys.argv[1:]:
    n=(datetime.date.fromisoformat(d)-datetime.date(2026,12,24)).days
    i,h,a,b,c,e=D[n%len(D)]
    print('\n@@',d,lm[i]['ref'],h,(a,b,c,e))
    for s,x in enumerate(lm[i]['en'],1):
        for p,t in enumerate(x,1):
            if (a,b)<=(s,p)<=(c,e): print(f'{s}.{p}',re.sub('<[^>]+>','',t))
