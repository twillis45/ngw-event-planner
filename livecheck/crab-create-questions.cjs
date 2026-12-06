// Crab creation, the quick-questions path: Start my event → Answer a few quick questions instead → list the type choices → Something else. 1194, signed out, non-GET aborted.
const { chromium } = require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1194,height:834},colorScheme:'dark'});const p=await ctx.newPage();const pe=[];p.on('pageerror',e=>pe.push(e.stack||e.message));
await p.route('**/*',r=>{const q=r.request();if(/posthog/.test(q.url()))return r.fulfill({status:200,body:'{}'});return ['GET','HEAD','OPTIONS'].includes(q.method())?r.continue():r.abort()});
await p.addInitScript(()=>{localStorage.setItem('ngw-analytics-notice-seen','1');localStorage.setItem('ngw-theme','dark');window.open=()=>null;});
await p.goto('https://events.noguessworksystems.com/hostv2/?noanalytics=1',{waitUntil:'networkidle'}).catch(()=>{});await p.waitForTimeout(3000);
await p.getByRole('button',{name:'Start my event'}).first().click();await p.waitForTimeout(2000);
await p.getByRole('button',{name:/Answer a few quick questions instead/}).click();await p.waitForTimeout(1500);
const s=async(n)=>{await p.screenshot({path:'livecheck/bec5ac5f/crab-create/questions-'+n+'-1194.png'});return (await p.evaluate(()=>document.body.innerText.replace(/\s+/g,' ').slice(0,600)))};
console.log('Q1',await s(1));
await p.getByRole('button',{name:'Something else',exact:true}).click();await p.waitForTimeout(1000);console.log('SE',await s(3));const inp=p.locator('input[type=text],textarea').filter({visible:true}).first();console.log('inputs',await inp.count());if(await inp.count()){await inp.fill('crab feast');await p.waitForTimeout(800);}
await p.getByRole('button',{name:'25',exact:true}).click().catch(()=>{});await p.getByRole('button',{name:'This month',exact:true}).click().catch(()=>{});await p.getByRole('button',{name:'Build my plan'}).click().catch(e=>console.log('build err',e.message.split('\n')[0]));await p.waitForTimeout(3000);console.log('BUILT',await s(4));
const crabX=p.getByRole('button',{name:/Crab/i}).or(p.getByRole('radio',{name:/Crab/i})).or(p.getByRole('option',{name:/Crab/i})).first();
console.log('crabChoice',await crab.count());
if(await crab.count()){await crab.click();await p.waitForTimeout(1500);console.log('Q2',await s(2));}
else {const opts=await p.evaluate(()=>[...document.querySelectorAll('button,[role=radio],[role=option],select option')].filter(e=>e.offsetParent||e.tagName==='OPTION').map(e=>e.innerText.trim()).filter(Boolean).slice(0,60));console.log('OPTS',JSON.stringify(opts));}
console.log('pageerrors',JSON.stringify(pe));await b.close();})();
