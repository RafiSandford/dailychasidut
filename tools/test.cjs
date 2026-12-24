const {chromium}=require('playwright');
const http=require('http'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'../docs');
const srv=http.createServer((q,r)=>{let f=path.join(root,decodeURIComponent(q.url.split('?')[0]));if(f.endsWith('/'))f+='index.html';fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'content-type':{'.html':'text/html','.css':'text/css','.js':'text/javascript','.json':'application/json'}[path.extname(f)]||'text/plain'});r.end(b)})}).listen(8123);
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox'],proxy:process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY,bypass:'localhost'}:undefined});
 const ctx=await b.newContext({viewport:{width:1200,height:800},ignoreHTTPSErrors:false,timezoneId:'Asia/Hebron'});
 const p=await ctx.newPage();p.on('console',m=>console.log('console',m.text()));p.on('pageerror',e=>console.log('ERR',e.message));p.on('requestfailed',r=>console.log('fail',r.url()));
 await p.addInitScript(()=>{window.claude={use:async()=>({save:async({filename,data})=>{const u=new Uint8Array(await data.arrayBuffer());let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));window.__pdf=btoa(s);window.__name=filename;return{status:'saved'}}})}});
 await p.goto('http://localhost:8123/');await p.waitForSelector('.lead');await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(500);
 await p.screenshot({path:'/tmp/s1.png'});
 await p.click('#next');await p.waitForTimeout(400);await p.click('#book-tanya');await p.waitForTimeout(400);
 await p.screenshot({path:'/tmp/s2.png',fullPage:true});
 await p.setViewportSize({width:390,height:844});await p.click('#book-fest');await p.waitForTimeout(400);await p.screenshot({path:'/tmp/s3.png'});
 for(const w of [360,390,720]){await p.setViewportSize({width:w,height:844});console.log(w,'overflow',await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth))}
 await p.click('#today');await p.waitForTimeout(400);await p.selectOption('#range','7');
 const t=Date.now();await p.click('#make');await p.waitForFunction(()=>/Saved|could not/.test(document.getElementById('status').textContent),null,{timeout:120000});
 console.log(await p.textContent('#status'),Date.now()-t,'ms',await p.evaluate(()=>window.__name));
 fs.writeFileSync('/tmp/a.pdf',Buffer.from(await p.evaluate(()=>window.__pdf),'base64'));
 await p.evaluate(()=>{document.getElementById('pick').value='2027-03-10';document.getElementById('pick').dispatchEvent(new Event('change'))});await p.waitForTimeout(500);console.log('future:',(await p.textContent('main')).slice(0,250).replace(/\s+/g,' '));
 await b.close();srv.close();
})().catch(e=>{console.error(e);process.exit(1)});
