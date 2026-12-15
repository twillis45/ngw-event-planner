import { chromium } from '/private/tmp/claude-501/s/510490168880/scratchpad/lodging-score-re/hostv2/node_modules/playwright/index.mjs';
import fs from 'node:fs';
const URL='http://127.0.0.1:5999/ngw-event-planner/hostv2/'; const SEEDS=JSON.parse(fs.readFileSync('seeds/seeds.json','utf8'));
const b=await chromium.launch(); const res={};
for (const [k,ev] of [['rental',SEEDS.group],['couple',SEEDS.couple]]) { const ctx=await b.newContext({viewport:{width:1440,height:900}}); const p=await ctx.newPage();
 await p.addInitScript((e)=>{ if(sessionStorage.getItem('s'))return; sessionStorage.setItem('s','1'); localStorage.setItem('ngw-hostv2-custom-events',JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event',e.id); localStorage.setItem('ngw-v2-splash-seen','1');localStorage.setItem('ngw-v2-welcomed','1');localStorage.setItem('ngw-welcomed','1'); },ev);
 await p.goto(URL+'?demo=lodging&neu=1'); await p.locator('.lc-wrap').waitFor(); await p.waitForTimeout(500);
 const t=await p.evaluate(()=>document.body.innerText.replace(/\s+/g,' ')); const words=['block','Group sales','group sales','headcount','Group rate','group rate','first one fills','what the group gets told','Booking code','Contact','Phone'];
 res[k]={words:Object.fromEntries(words.map(w=>[w,(t.match(new RegExp(w,'g'))||[]).length])), sample:t.slice(t.indexOf('THE MONEY-SAFE')>0?t.indexOf('THE MONEY-SAFE'):0, (t.indexOf('THE MONEY-SAFE')>0?t.indexOf('THE MONEY-SAFE'):0)+900), picked:t.slice(0,600)}; await ctx.close(); }
fs.writeFileSync('probes5-re.json',JSON.stringify(res,null,1)); await b.close(); console.log(JSON.stringify(res,null,1));
