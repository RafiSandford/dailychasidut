const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const D0=process.argv[2],N=+process.argv[3]||7,BK=(process.argv[4]||'likutei-moharan,tanya,parsha,nesivos-shalom,festival,bedtime').split(',');
const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json'};
http.createServer((q,r)=>{let f='/root/work/site'+decodeURI(q.url.split('?')[0]);if(f.endsWith('/'))f+='index.html';fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'content-type':T[path.extname(f)]||'x/x'});r.end(b)})}).listen(8124,async()=>{
const b=await chromium.launch();const errs=[];
for(const [w,h] of [[360,800],[810,1000]]){const c=await b.newContext({viewport:{width:w,height:h},acceptDownloads:true});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.clock.setFixedTime(new Date(D0+'T12:00:00+02:00'));
 for(const k of BK){await p.goto('http://localhost:8124/?'+k+'#'+k);await p.waitForTimeout(700);let bad=0,out=[];
  for(let i=0;i<N;i++){const r=await p.evaluate(()=>({o:document.documentElement.scrollWidth,t:document.body.innerText.includes('not written yet'),l:document.body.innerText.length}));if(r.o>w)bad++;out.push(r.l+(r.t?'!':''));if(i==0&&w==360)await p.screenshot({path:`/tmp/t-${k}.png`,fullPage:true});await p.click('#next');await p.waitForTimeout(250)}
  console.log(w,k,'overflow',bad,out.join(' '))}
 if(w==810)for(const r of ['1','7']){await p.goto('http://localhost:8124/');await p.waitForSelector('.text');await p.selectOption('#range',r);const d=p.waitForEvent('download',{timeout:90000});await p.click('#make');await (await d).saveAs(`/tmp/t${r}.pdf`)}
 await c.close()}
console.log('errors',errs);await b.close();process.exit()});
