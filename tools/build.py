# Builds docs/texts and docs/sheets from sources/ and content/. Must finish with "bad 0".
import json,re,os,glob,sys
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D=ROOT+'/sources/'
def cl(s):
  s=re.sub(r'<sup class="footnote-marker">.*?</sup>','',s); s=re.sub(r'<i class="footnote">(?:<i>.*?</i>|<b>.*?</b>|[^<]|<br ?/?>)*</i>','',s)
  s=re.sub('<[^>]+>','',s); return re.sub(r'\s+',' ',s).strip()
def j(x): return x if isinstance(x,str) else ' '.join(j(i) for i in x)
def ld(f): return json.load(open(D+f))['text']
LH,LE,TH,TE=ld('lm_he.json'),ld('lm_en.json'),ld('ta_he.json'),ld('ta_en.json')
OUT=ROOT+'/docs/'
def fix(s,he=False):
  import html
  s=__import__('unicodedata').normalize('NFC',html.unescape(cl(s))).replace('\ufb20','ע')
  s=re.sub(r'\{ *| *\}|< ?| ?>','',s) if not he else s
  s=re.sub(r'^\d+ ?\. ?','',s) if not he else re.sub(r'^[א-ת]{1,2} (?=[א-ת]*[\u05b0-\u05c7])','',s)
  if he: s=re.sub(r'^(הגהה|הַגָּהָה|הגה"ה)[: ]*(?=[א-ת])',r'\1: ',s)
  return re.sub(r'\s+([,.;])',r'\1',re.sub(r'\s+',' ',s)).strip()
# ---- texts
os.makedirs(OUT+'texts',exist_ok=True);os.makedirs(OUT+'sheets',exist_ok=True)
lm=[]
for k,p in(('','I'),('Part II','II')):
  for i,(h,e) in enumerate(zip(LH[k],LE[k])):
    lm.append({'ref':f'Likutei Moharan {p}:{i+1}','he':[[fix(x,1) for x in s if fix(x,1)] for s in h],'en':[[fix(x) for x in s if fix(x)] for s in e]})
# A day is half a Torah. Torahs under 80 Hebrew words, or with a single paragraph, are learned whole in one day.
# The halves meet at the paragraph closest to the middle, and at a new section when one is near.
def lmdays(lm):
  out=[]
  for i,a in enumerate(lm):
    h=[(s+1,p+1,len(x.split())) for s,sec in enumerate(a['he']) for p,x in enumerate(sec)];T=sum(x[2] for x in h)
    if len(h)<2 or T<80: out.append([i,0,1,1,999,999]);continue
    c,best=h[0][2],[]
    for k in range(1,len(h)): best.append((abs(c/T-.5)-(.12 if h[k][1]==1 else 0),k));c+=h[k][2]
    k=min(best)[1];out+=[[i,1,1,1,*h[k-1][:2]],[i,2,*h[k][:2],999,999]]
  return out
LD=lmdays(lm)
P=[('Part I; Likkutei Amarim','Likutei Amarim','perek'),('Part II; Shaar HaYichud VehaEmunah','Shaar HaYichud VehaEmunah','perek'),('Part III; Iggeret HaTeshuvah','Iggeret HaTeshuvah','perek'),('Part IV; Iggeret HaKodesh','Iggeret HaKodesh','epistle'),('Part V; Kuntres Acharon','Kuntres Acharon','essay')]
ta=[]
for key,name,kind in P:
  h,e=TH[key],TE[key];chs=[]
  if isinstance(h,dict):
    if 'Chinukh Katan' in h: chs.append(('introduction (Chinuch Katan)',h['Chinukh Katan'],e['Chinukh Katan']))
    h,e=h[''],e['']
  chs+=[(f'{kind} {i+1}',a,b) for i,(a,b) in enumerate(zip(h,e))]
  for nm,a,b in chs:
    assert len(a)==len(b),(nm,len(a),len(b))
    w=[len(cl(x).split()) for x in a];n=len(a)
    k=min(range(1,n),key=lambda i:abs(sum(w[:i])-sum(w)/2))
    for half,(x,y) in enumerate(((0,k),(k,n))):
      ta.append({'ref':f'Tanya, {name}, {nm}','half':half+1,'he':[fix(z,1) for z in a[x:y]],'en':[fix(z) for z in b[x:y]]})
json.dump(LD,open(OUT+'texts/lm-days.json','w'),separators=(',',':'))
# The names of all Torahs and chapters, for the progress tracker
toc={'lm':[[f'Part {p}',sum(a['ref'].startswith(f'Likutei Moharan {p}:') for a in lm)] for p in('I','II')],'tanya':[]}
for t in ta[::2]:
  _,name,x=t['ref'].split(', ',2);toc['tanya'].append([name,x.split()[-1] if x[-1].isdigit() else 'Introduction'])
json.dump(toc,open(OUT+'texts/toc.json','w'),separators=(',',':'))
print(len(lm),'torahs in',len(LD),'days,',len(ta),'tanya days')
for nm,arr in(('lm',lm),('tanya',ta)):
  for i in range(0,len(arr),25):
    json.dump(arr[i:i+25],open(f'{OUT}texts/{nm}-{i//25:02d}.json','w'),ensure_ascii=False,separators=(',',':'))
def verse(r): # 'ex.3.7' -> the vowelled Hebrew verse, without cantillation; the Name is written ה׳
  bk,c,v=r.split('.');x=cl(ld(bk+'_he.json')[int(c)-1][int(v)-1])
  x=re.sub(r'\([^)]*\) *(?=\[)|[][]','',__import__('html').unescape(x).replace('\u2009',''))  # keep the qere, not the ketiv
  x=re.sub(r'\{[פס]\}|\u05c0|\|','',x.replace('\u05be',' ')).split('׃')[0]
  x=re.sub('[\u0591-\u05af\u05bd\u05bf\u05c0\u034f\u200d]','',x).replace('\u05c7','\u05b8')
  return re.sub(r'\s+',' ',re.sub(r'י[\u05b0-\u05bc]*ה[\u05b0-\u05bc]*ו[\u05b0-\u05bc]*ה[\u05b0-\u05bc]*','ה׳',x)).strip()
BOOK={'gn':'Bereishit','ex':'Shemot','le':'Vayikra','nu':'Bamidbar','dt':'Devarim','is':'Yeshayahu','ps':'Tehillim','pr':'Mishlei','so':'Shir HaShirim'}
# ---- divrei Torah (parsha, fest): copied word for word from the source files, never typed in by hand
# code: Hebrew file, English file, author, author in Hebrew, who the author was, sefer, sefer in Hebrew, translator and licence
SFC='Sefaria Community Translation (public domain, CC0)'
WORK={
 'KL':('kl_he','kl_en','Rabbi Levi Yitzchak of Berditchev','רבי לוי יצחק מברדיטשוב','1740 to 1809. A student of the Maggid of Mezritch, known for pleading the cause of every Jew before Hashem.','Kedushat Levi','קדושת לוי','Rabbi Eliyahu Munk (CC BY). It is a free translation, and words in square brackets marked “Ed.” are the translator’s'),
 'BT':('bt_he','bt_en','The Baal Shem Tov','רבי ישראל בעל שם טוב','Rabbi Yisrael ben Eliezer, about 1698 to 1760, the founder of Chasidut. He left no sefer of his own. These teachings were written down by his students and later gathered into one collection.','Sefer Baal Shem Tov','ספר בעל שם טוב','Rabbi Eliezer Shore, 2012 (CC BY-NC), with his footnotes left out'),
 'NE':('ne_he','ne_en','Rabbi Elimelech of Lizhensk','רבי אלימלך מליזענסק','1717 to 1787. A student of the Maggid of Mezritch, and the teacher of many of the first Rebbes of Poland and Galicia.','Noam Elimelech','נועם אלימלך',SFC),
 'SE':('se_he','se_enc','Rabbi Yehudah Aryeh Leib Alter of Ger','רבי יהודה אריה ליב אלתר מגור','1847 to 1905. The second Rebbe of Ger, called the Sfat Emet after his sefer.','Sfat Emet','שפת אמת',SFC),
 'PT':('pt_he','pt_en','Rabbi Tzadok HaKohen of Lublin','רבי צדוק הכהן מלובלין','1823 to 1900. A student of the Izhbitzer Rebbe, and later Rebbe in Lublin.','Pri Tzadik','פרי צדיק',SFC+', partly shortened by its translator'),
 'BY':('by_he','by_en','Rabbi Tzvi Elimelech of Dinov','רבי צבי אלימלך מדינוב','1783 to 1841. A student of the Chozeh of Lublin, called the Bnei Yissaschar after his sefer.','Bnei Yissaschar','בני יששכר',SFC)}
def copied(f,path,a='*',b='*'): # the paragraph at path, or only the part from the words a up to the words b
  import html
  x=ld(f+'.json')
  for k in path.split('/'): x=x[int(k)] if k.isdigit() else x[k]
  x=re.sub(r'<sup class="footnote-marker">.*?</sup>','',x);x=re.sub(r'<i class="footnote">(?:<i\b[^>]*>(?:(?!</?i\b).)*</i>|(?!</?i\b).)*</i>','',x)
  x=html.unescape(re.sub('<[^>]+>','',re.sub(r'\s*<br ?/?>\s*','\x00',x)));x=re.sub('[\u200e\u200f\u202a-\u202e]','',x)
  x=re.sub(' ?\x00 ?','\n',re.sub(r'\s+',' ',x)).strip()
  for m in (a,b): assert m=='*' or x.count(m)==1,('WORDS',path,m,x.count(m))
  return x[0 if a=='*' else x.index(a):len(x) if b=='*' else x.index(b)].strip()
# ---- explanations woven into the text: content/notes/<batch>*.txt
# Lines are "section.paragraph | words of the English text | explanation" (Tanya: "paragraph | ...", ns, parsha
# and fest: the number of the row). The explanation is placed right after those words; the source text itself is never changed.
smart=lambda t:re.sub(r'"','\u201d',re.sub(r"(^|[\s(\u2014\u201c])'(?=\w)",'\\1\u2018',re.sub(r'(^|[\s(\u2014])"','\\1\u201c',t))).replace("'",'\u2019')
plain=lambda t:t.translate(str.maketrans('\u201c\u201d\u2018\u2019\u2013\u2014','""\'\'--'))
def ends(t):
  r=[len(t)]
  for m in re.finditer(r'[.?!\u2026]+[\u201d\u2019)\]]*(?: \([^()]*\d[^()]*\)[.,]?)?(?=\s[\u201cA-Z\[(\u2026])',t):
    w=re.search(r'(\S*)$',t[:m.start()]).group(1).lower().strip('([\u201c')
    if w not in('i.e','e.g','ch','p','cf','viz','loc','cit','etc','r','vs') and t[:m.start()].count('(')<=t[:m.end()].count(')') : r.append(m.end())
  return sorted(r)
def notes(batch,days):
  bad=0;day0=__import__('datetime').date(2026,12,24)
  for f in sorted(glob.glob(f'{ROOT}/content/notes/{batch}*.txt')):
    for blk in re.split(r'(?m)^@ ',open(f).read())[1:]:
      head,*ls=blk.strip().split('\n');d,kind=head.split();n=(__import__('datetime').date.fromisoformat(d)-day0).days
      if kind not in days.get(d,{}): print('NOTE WITHOUT SHEET',d,kind);bad+=1;continue
      out={}
      for l in filter(str.strip,ls):
        k,a,x=[z.strip() for z in l.split(' | ',2)]
        t=lm[LD[n%len(LD)][0]]['en'][int(k.split('.')[0])-1][int(k.split('.')[1])-1] if kind=='lm' else ta[n%len(ta)]['en'][int(k)-1] if kind=='tanya' else days[d][kind]['x'][int(k)-1][1]
        m=re.match(r'(.*) #(\d)$',a);nth=0
        if m: a,nth=m[1],int(m[2])
        at=[z.end() for z in re.finditer(re.escape(plain(a).lower()),plain(t).lower())]
        if (len(at)<nth) if nth else len(at)!=1: print('NOTE PLACE',len(at),d,kind,k,a);bad+=1;continue
        i=at[nth-1 if nth else 0]
        # An explanation that is a full sentence waits for the end of the sentence; a short one in small letters goes in place, in brackets.
        if x[0].islower():
          i+=len(re.match(r'\w*',t[i:]).group());x='('+x+')'
          if t[i-1] in ',;:': i-=1
          i+=len(re.match(r'[.?!]*[\u201d\u2019]*',t[i:]).group())
        else: i=min([e for e in ends(t) if e>=i-1] or [len(t)])
        out.setdefault(k,[]).append([i,smart(x)])
      days[d][kind]['n']={k:sorted(v,key=lambda z:z[0]) for k,v in out.items()}
  return bad
# ---- sources: content/sources/<batch>.txt, "reference = what comes from it"; every sheet must have some
def sources(batch,days):
  bad=0;day0=__import__('datetime').date(2026,12,24)
  for f in sorted(glob.glob(f'{ROOT}/content/sources/{batch}*.txt')):
    for blk in re.split(r'(?m)^@ ',open(f).read())[1:]:
      head,*ls=blk.strip().split('\n');d,kind=head.split()
      if kind not in days.get(d,{}): print('SOURCES WITHOUT SHEET',d,kind);bad+=1;continue
      days[d][kind]['r']=days[d][kind].get('r',[])+[[smart(z.strip()) for z in l.split(' = ',1)] for l in ls if l.strip()]
  for d in days:
    for kind,o in days[d].items():
      if not o.get('r') or any(len(z)!=2 for z in o['r']): print('NO SOURCES',d,kind);bad+=1
    if 'lm' in days[d]: # the references printed inside today's half
      i,_,s1,p1,s2,p2=LD[(__import__('datetime').date.fromisoformat(d)-day0).days%len(LD)]
      t=' '.join(e for a,s in enumerate(lm[i]['en']) for b,e in enumerate(s) if (s1,p1)<=(a+1,b+1)<=(s2,p2))
      c=[]
      for z in re.findall(r'\(((?:cf\. |see )?(?:Rashi, )?(?:[12] )?[A-Z][^()]*?\d[^()]*)\)',t):
        z=re.sub('^(cf\\. |see )','',z).replace('482a','82a')
        if not re.match('[IVX]+,',z) and z not in c: c.append(z)
      days[d]['lm']['c']=c
  return bad
bad=0
for batch in sorted({re.sub(r'[a-z]?\.txt$','',os.path.basename(f)) for f in glob.glob(ROOT+'/content/*.txt')}):
  days={}
  for f in sorted(glob.glob(f'{ROOT}/content/{batch}*.txt')):
    for blk in re.split(r'(?m)^@ ',open(f).read())[1:]:
      head,*ls=blk.strip().split('\n');d,kind=head.split();o={'body':[],'w':[]}
      for l in ls:
        m=re.match(r'([TIQESPWVXMRC]): (.*)',l)
        if m:
          a,v=m.groups()
          if a=='W': o['w'].append([x.strip() for x in v.split(' = ',1)])
          elif a=='X': # Nesivos Shalom: a verse and its translation; Q is the number of the one to quote
            r,t=v.split(' = ',1);z=r.split('.');o.setdefault('x',[]).append([verse(r),smart(t),f'{BOOK[z[0]]} {z[1]}:{z[2]}'])
          elif a=='C': o.setdefault('c',[]).append(v)
          else: o[a.lower()]=v.strip()
        elif l.startswith('# '): o['body'].append({'h':l[2:]})
        elif l.strip(): o['body'].append({'p':l.strip()})
      if kind=='lm':
        n,s,p=map(int,o['q'].split('.'));o['q']=fix(LH[''][n-1][s-1][p-1],1);o['e']=fix(LE[''][n-1][s-1][p-1])
        z=LD[(__import__('datetime').date.fromisoformat(d)-__import__('datetime').date(2026,12,24)).days%len(LD)]
        if z[0]!=n-1 or not tuple(z[2:4])<=(s,p)<=tuple(z[4:]): print('LM QUOTE NOT IN THIS HALF',d);bad+=1
      elif kind=='tanya':
        c,p=map(int,o['q'].split('.'));k0='Part I; Likkutei Amarim';he=fix(TH[k0][''][c-1][p-1],1)
        idx=(__import__('datetime').date.fromisoformat(d)-__import__('datetime').date(2026,12,24)).days
        if he not in ta[idx]['he']: print('TANYA QUOTE NOT IN HALF',d);bad+=1
        o['q']=he;o['e']=fix(TE[k0][''][c-1][p-1])
      elif kind=='sleep': # bedtime read: Q is a verse, ps.chapter.verse (Tehillim) or pr.chapter.verse (Mishlei)
        o['q']=verse(o['q'])
      elif kind=='ns': o['q'],o['e'],o['v']=o['x'][int(o['q'])-1]
      else: # parsha, fest: M = author and sefer, R = place, C = "path" or "path | from | up to | English path | from | up to"
        he,en,who,whoHe,bio,sefer,seferHe,tr=WORK[o.pop('m')];o['x']=[]
        for l in o.pop('c'):
          z=[q.strip() for q in l.split(' | ')]
          o['x'].append([copied(he,*z[:3]),copied(en,*(z[3:] or z))])
        for z in o['x']:
          if not z[0] or not z[1]: print('EMPTY ROW',d,kind);bad+=1
        o['a']=[who,whoHe,bio,sefer,seferHe,tr,o['r']]
        o['r']=[[f"{who}, {sefer}, {o['r']}",'the dvar Torah on this page, copied word for word. Hebrew text from Sefaria'],['English translation',tr+', from Sefaria']]
      sm=lambda t:re.sub(r'"','\u201d',re.sub(r"(^|[\s(\u2014\u201c])'(?=\w)",'\\1\u2018',re.sub(r'(^|[\s(\u2014])"','\\1\u201c',t))).replace("'",'\u2019')
      for r in 'ti'if 'a' in o else 'tip'+('e' if 's' in o else ''): o[r]=sm(o[r]) if r in o else ''
      for b in o['body']:
        for r in b: b[r]=sm(b[r])
      o['w']=[[sm(z) for z in x] for x in o['w']]
      if not o['w']: del o['w']
      for r in 'ti' if 'a' in o else 'tiqep':
        if r not in o: print('MISSING',r,d,kind);bad+=1
      days.setdefault(d,{})[kind]=o
  bad+=notes(batch,days)
  bad+=sources(batch,days)
  json.dump(days,open(f'{OUT}sheets/{batch}.json','w'),ensure_ascii=False,indent=0)
  print(batch,{d:list(v) for d,v in days.items()}, {k:round(sum(len(' '.join(x.get('p','') for x in v[k]['body']).split()) for v in days.values() if k in v)/max(1,sum(k in v for v in days.values()))) for k in('lm','tanya','parsha','ns','fest','sleep')})
batches=sorted(os.path.basename(f)[:-5] for f in glob.glob(OUT+'sheets/20*.json'))
json.dump(batches,open(OUT+'sheets/index.json','w'))
# ---- stamp the page with a version, so that browsers never mix old and new files
import hashlib
v=hashlib.sha256(b''.join(open(OUT+f,'rb').read() for f in ('css/site.css','js/pdf.js','js/progress.js','js/account.js','js/app.js'))).hexdigest()[:10]
page=re.sub(r'\?v=\w+','?v='+v,open(OUT+'index.html').read());open(OUT+'index.html','w').write(page)
print('bad',bad)
