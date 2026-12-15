import { chromium } from '/private/tmp/claude-501/s/510490168880/scratchpad/lodging-score-re/hostv2/node_modules/playwright/index.mjs';
import fs from 'node:fs';
const URL='http://127.0.0.1:5999/ngw-event-planner/hostv2/'; const SEEDS=JSON.parse(fs.readFileSync('seeds/seeds.json','utf8'));
const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:1440,height:900}}); const p=await ctx.newPage(); p.setDefaultTimeout(10000);
await p.addInitScript((e)=>{ if(sessionStorage.getItem('s'))return; sessionStorage.setItem('s','1'); localStorage.setItem('ngw-hostv2-custom-events',JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event',e.id); localStorage.setItem('ngw-v2-splash-seen','1');localStorage.setItem('ngw-v2-welcomed','1');localStorage.setItem('ngw-welcomed','1'); },SEEDS.group);
await p.goto(URL+'?demo=lodging&neu=1'); await p.locator('.lc-wrap').waitFor();
const panel=()=>p.evaluate(()=>{const f=document.querySelector('#lc-dep-each'); const pn=f.closest('.lc-panel')||f.parentElement.parentElement; return pn.innerText.replace(/\s+/g,' ');});
const st=()=>p.evaluate((id)=>{const e=JSON.parse(localStorage.getItem('ngw-hostv2-custom-events')).find(x=>x.id===id);return [e.lodging.depositEach,e.lodging.payBy];},SEEDS.group.id);
const f=p.locator('#lc-dep-each'); const out=[];
for (const v of ['250','-5','1e3','0','.5','1,000','900','3201','Venmo $150 please','150.456','1,00','$ 150','']) { await f.fill(v); await f.blur(); await p.waitForTimeout(250); out.push([v,await f.inputValue(),await st(),(await panel()).replace(/.*THE STAY.S COST/,'').slice(0,330)]); }
await f.fill('100'); await f.blur();
for (const v of ['2026-12-01','2026-12-15','2027-01-10']) { await p.locator('#lc-pay-by').fill(v); await p.waitForTimeout(300); out.push(['payBy '+v,await p.locator('#lc-pay-by').inputValue(),await st(),(await panel()).replace(/.*THE STAY.S COST/,'').slice(0,330)]); }
for (const o of out) console.log(JSON.stringify(o));
await b.close();
