const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json'};let on=true;
const srv=http.createServer((q,r)=>{let f='/root/work/site'+decodeURI(q.url.split('?')[0]);if(f.endsWith('/'))f+='index.html';fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'content-type':T[path.extname(f)]||'x/x'});if(on&&f.endsWith('account.js'))b=Buffer.from(String(b).replace("{key: '', project: ''}","{key:'k',project:'demo-dc',auth:'http://127.0.0.1:9099/identitytoolkit.googleapis.com',token:'http://127.0.0.1:9099/securetoken.googleapis.com',store:'http://127.0.0.1:8080'}"));r.end(b)})}).listen(8125,async()=>{
const b=await chromium.launch(),errs=[];let n=0,badN=0;const ok=(c,m)=>{n++;if(!c)badN++;console.log(c?'ok  ':'FAIL',m)};
const mail=`t${Date.now()}@example.com`,pw='correct horse 7';
const dev=async(w=390,scheme='light')=>{const c=await b.newContext({viewport:{width:w,height:844},colorScheme:scheme});const p=await c.newPage();p.on('console',m=>console.log('   >',m.text().slice(0,300)));p.on('response',r=>r.status()>399&&r.text().then(t=>console.log('   ',r.status(),r.request().method(),r.url().slice(20,150),t.slice(0,300))).catch(()=>{}));p.on('pageerror',e=>errs.push(e.message));await p.clock.setFixedTime(new Date('2027-01-05T12:00:00+02:00'));await p.goto('http://localhost:8125/#likutei-moharan');await p.waitForSelector('.ptop');return p};
const marks=p=>p.evaluate(()=>localStorage.getItem('dc-done')),wait=(p,t)=>p.waitForFunction(t=>document.body.innerText.includes(t),t,{timeout:9000});
const SAVED='Your progress is saved in your account.';
const fill=async(p,e,w,stay=true)=>{await p.fill('#email',e);await p.fill('#password',w);if(!stay)await p.uncheck('#remember');await p.click('.account .main')};
const settle=async p=>{await p.waitForTimeout(1300);await wait(p,SAVED)};
const wake=p=>p.evaluate(()=>dispatchEvent(new Event('online')));
const A=await dev();ok((await A.textContent('#login'))==='Log in','login button');
await A.click('#progress .mark');await A.click('#prev');await A.waitForTimeout(400);await A.click('#progress .mark');
ok(await marks(A)==='{"lm":[11,12],"tanya":[]}','marks before login '+await marks(A));
await A.click('#login');await A.screenshot({path:'/tmp/a1.png'});ok(await A.evaluate(()=>document.documentElement.scrollWidth)<=390,'no overflow');
await fill(A,mail,'wrong wrong');await wait(A,'is not right');ok(true,'wrong login is explained');
await A.click('[data-view=new]');await A.screenshot({path:'/tmp/a2.png'});ok(await A.inputValue('#email')===mail,'email kept');
await fill(A,mail,pw);await wait(A,'Log out');await settle(A);await A.screenshot({path:'/tmp/a3.png'});ok(await marks(A)==='{"lm":[11,12],"tanya":[]}','marks carried over');
await A.click('[data-shut]');await A.screenshot({path:'/tmp/a4.png'});
await A.reload();await wait(A,SAVED);ok((await A.textContent('#login'))==='My account','remembered after reload');
const B=await dev(810,'dark');await B.click('#login');await B.screenshot({path:'/tmp/a5.png'});await fill(B,mail,pw,false);await settle(B);
ok(await marks(B)==='{"lm":[11,12],"tanya":[]}','second device has the marks');
ok(await B.evaluate(()=>!localStorage.getItem('dc-account')&&!!sessionStorage.getItem('dc-account')),'not remembered: session only');
await B.click('[data-shut]');await B.reload();await wait(B,SAVED);
await B.click('#progress .mark');await B.click('#next');await B.waitForTimeout(400);await B.click('#progress .mark');await settle(B); // 12 off, 13 on
await wake(A);await settle(A);ok(await marks(A)==='{"lm":[11,13],"tanya":[]}','unmark and mark reach device 1: '+await marks(A));
// both at once
await A.click('#prev');await A.waitForTimeout(300);await A.click('#prev');await A.waitForTimeout(300);await B.click('#next');await B.waitForTimeout(400);
await Promise.all([A.click('#progress .mark'),B.click('#progress .mark')]);await settle(A);await settle(B);await wake(A);await settle(A);await wake(B);await settle(B);
ok(await marks(A)===await marks(B)&&(await marks(A)).includes('14'),'marks made at the same moment: '+await marks(A)+await marks(B));
// offline
await A.context().setOffline(true);await A.click('#next');await A.waitForTimeout(400).catch(()=>{});await A.evaluate(()=>document.querySelector('#progress .mark').click());await wait(A,'You are offline');ok(true,'offline is explained');const off=await marks(A);
await A.context().setOffline(false);await settle(A);await wake(B);await settle(B);ok(await marks(B)===off,'offline mark reached device 2 '+off);
// rules
const uid=await A.evaluate(()=>JSON.parse(localStorage.getItem('dc-account')).uid);
const post=(u,o,h={},m='POST')=>fetch(u,{method:m,headers:{'content-type':'application/json',...h},body:o&&JSON.stringify(o)});
const X=await(await post('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=k',{email:'x'+mail,password:pw,returnSecureToken:true})).json(),D='http://127.0.0.1:8080/v1/projects/demo-dc/databases/(default)/documents/',H={authorization:'Bearer '+X.idToken};
ok((await fetch(D+'progress/'+uid,{headers:H})).status===403,'another account cannot read');ok((await fetch(D+'progress/'+uid)).status===403,'a stranger cannot read');ok((await fetch(D+'progress',{headers:H})).status===403,'nobody can list');
ok((await post(D+'progress/'+uid,{fields:{lm:{stringValue:''},tanya:{stringValue:''},at:{timestampValue:new Date().toISOString()}}},H,'PATCH')).status===403,'another account cannot write');
ok((await post(D+'progress/'+X.localId,{fields:{lm:{stringValue:''},tanya:{stringValue:''},at:{timestampValue:new Date().toISOString()},junk:{stringValue:'x'}}},H,'PATCH')).status===403,'no other fields');
// log out, other user, log in again
await A.click('#login');await A.click('[data-out]');await wait(A,'You are logged out');ok(await marks(A)==='{"lm":[],"tanya":[]}','marks leave the browser at logout');await A.screenshot({path:'/tmp/a6.png'});
await fill(A,'x'+mail,pw);await settle(A);ok(await marks(A)==='{"lm":[],"tanya":[]}','other account starts empty');
await A.click('[data-out]');await wait(A,'You are logged out');await fill(A,mail,pw);await settle(A);ok(await marks(A)===off,'marks return after login');
// reset
const C=await dev(360);await C.click('#login');await C.click('[data-view=reset]');await C.fill('#email',mail);await C.click('.account .main');await wait(C,'a link is on its way');const oob=await(await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-dc/oobCodes')).json();ok(oob.oobCodes?.some(x=>x.email===mail),'reset email made');
await C.click('[data-view=new]');await fill(C,mail,pw);await wait(C,'already an account');ok(true,'existing email is explained');
// delete
await A.click('[data-view=close]');await A.screenshot({path:'/tmp/a7.png'});await A.fill('#password','nope nope');await A.click('.account .main');await wait(A,'is not right');await A.fill('#password',pw);await A.click('.account .main');await wait(A,'Your account was deleted');ok(await marks(A)===off,'marks stay after deletion');
ok((await fetch(D+'progress/'+uid,{headers:{authorization:'Bearer owner'}})).status===404,'saved progress is gone');
await wake(B);await B.waitForTimeout(2500);ok((await B.textContent('#login'))==='Log in'&&(await marks(B)).includes('14'),'device 2 after deletion keeps its marks: '+await marks(B));
on=false;const E=await dev();ok(await E.isHidden('#login')&&!(await E.$('.place')),'without a key nothing changes');
console.log(n-badN+'/'+n,'errors',errs);await b.close();process.exit()});
setTimeout(()=>{console.log('TIMEOUT');process.exit(1)},110000);process.on('unhandledRejection',e=>{console.log('THREW',e.message.slice(0,500));process.exit(1)});
