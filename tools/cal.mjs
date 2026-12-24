import {HebrewCalendar,HDate,getSedra,ParshaEvent} from '@hebcal/core';
import fs from 'fs';
const start=new Date(2026,11,24),N=830,out={},iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const add=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
const ev=HebrewCalendar.calendar({start,end:add(start,N+70),il:true,sedrot:true});
const sed=[],fest=[];const F=[[/^Tu BiShvat$/,'Tu BiShvat','ט״ו בשבט',1],[/^Purim$/,'Purim','פורים',2],[/^Pesach I$/,'Pesach','פסח',7],[/^Lag BaOmer$/,'Lag BaOmer','ל״ג בעומר',1],[/^Shavuot$/,'Shavuot','שבועות',1],[/^Rosh Hashana \d+$/,'Rosh Hashanah','ראש השנה',2],[/^Yom Kippur$/,'Yom Kippur','יום כפור',1],[/^Sukkot I$/,'Sukkot','סוכות',8],[/^Chanukah: 1 Candle$/,'Chanukah','חנוכה',9]];
for(const e of ev){const d=e.getDate().greg(),n=e.getDesc();
 if(n.startsWith('Parashat ')) sed.push([d,e.render('en').replace(/^Parashat /,''),e.render('he').replace(/^פָּרָשַׁת /,'').replace(/[\u0591-\u05c7]/g,'')]);
 if(n==='Shmini Atzeret') sed.push([d,"V'Zot HaBerachah",'וזאת הברכה']);
 for(const f of F) if(f[0].test(n)) fest.push({d,n:f[1],h:f[2],len:f[3]});}
sed.sort((a,b)=>a[0]-b[0]);
for(let i=0;i<N;i++){const d=add(start,i),h=new HDate(d),s=sed.find(x=>x[0]>=d);
 const w=fest.filter(f=>{const k=Math.round((f.d-d)/864e5);return k<=29&&k>-f.len});
 const f=w.length?w[i%w.length]:null;
 out[iso(d)]=[h.render('en').replace(/(\d+)(st|nd|rd|th) of /,'$1 ').replace(',','').replace('Sh’vat','Shevat').replace('Iyyar','Iyar'),h.renderGematriya(true),s[1],s[2],iso(s[0]),...(f?[f.n,f.h,iso(f.d)]:[])];}
fs.writeFileSync(new URL('../docs/calendar.json',import.meta.url),JSON.stringify(out).replace(/\],/g,'],\n'));
const ks=Object.keys(out);for(const k of ['2026-12-24','2026-12-25','2027-01-23','2027-01-24','2027-02-22','2027-03-24','2027-04-24','2027-05-10','2027-10-02','2027-10-20','2027-10-24','2027-12-26'])console.log(k,out[k]?.join(' | '));console.log(ks.length,ks.at(-1),new Set(fest.map(f=>f.n)));
