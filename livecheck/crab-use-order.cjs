// Crab sample: tap "Use this order" in the test browser (writes aborted) and read the "Crabs for your pickers" region at 1194 and 390.
const { chromium } = require('playwright');
(async()=>{const b=await chromium.launch();
for (const [w,h] of [[1194,834],[390,844]]){const ctx=await b.newContext({viewport:{width:w,height:h},colorScheme:'dark',hasTouch:w<600});const p=await ctx.newPage();let sends=0;
await p.route('**/*',r=>{const m=r.request().method();if(['GET','HEAD','OPTIONS'].includes(m))return r.continue();if(!/sentry|challenges/.test(new URL(r.request().url()).host))sends++;return r.abort();});
await p.addInitScript(()=>{window.open=()=>null;localStorage.setItem('ngw-v2-splash-seen',new Date().toISOString());localStorage.setItem('ngw-welcomed','1');localStorage.setItem('ngw-v2-welcomed','1');localStorage.setItem('ngw-analytics-notice-seen','1');localStorage.setItem('ngw-hostv2-last-event','my-crab-feast');});
await p.goto('https://events.noguessworksystems.com/hostv2/?noanalytics=1',{waitUntil:'networkidle'}).catch(()=>{});await p.waitForTimeout(3000);
const tab=p.locator('[data-shell-tabs]').getByRole('button',{name:'Your plan',exact:true});if(await tab.isVisible().catch(()=>false)){await tab.click();await p.waitForTimeout(500);await p.locator('[data-your-plan] [data-yp-section="crabs"]').click();}else await p.locator('[data-shell-side] [data-side-section="crabs"]').click();
await p.waitForTimeout(1500);const sh=p.getByRole('dialog',{name:'The crab order'});
await sh.getByRole('button',{name:'Use this order'}).click();await p.waitForTimeout(1200);
const reg=sh.getByRole('region',{name:'Crabs for your pickers'});const vis=await reg.isVisible().catch(()=>false);
if(vis){await reg.scrollIntoViewIfNeeded();await p.waitForTimeout(400);}
console.log(w,JSON.stringify({pickersBox:vis,heading:vis?await reg.getByRole('heading').innerText():null,text:vis?(await reg.innerText()).replace(/\s+/g,' ').slice(0,200):null,sends}));
await p.screenshot({path:'livecheck/bec5ac5f/crab-trap/crab-e-after-use-this-order-'+w+'.png'});await ctx.close();}
await b.close();})();
