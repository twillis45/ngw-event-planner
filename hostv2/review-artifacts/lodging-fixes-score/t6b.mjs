import { chromium } from '/private/tmp/claude-501/s/510490168880/scratchpad/lodging-score-merge/hostv2/node_modules/playwright/index.mjs';
import fs from 'node:fs';
const URL='http://127.0.0.1:5999/ngw-event-planner/hostv2/'; const b=await chromium.launch(); const res={};
for (const [k,text] of [['bachNoTown','Bachelor weekend March 6-9 for 8'],['bachTown','Bachelor weekend in Nashville March 6-9 for 8'],['reunionNoTown','Family reunion Aug 3 to Aug 7 for 12'],['bacheloretteNoTown','Bachelorette weekend April 2-4 for 9'],['honeymoonMaui','Honeymoon in Maui June 10-17 for 2'],['couplesTripMaui','Couples trip to Maui June 10-17 for 2'],['retreat','Team retreat in Austin May 4-6 for 10']]) {
  const ctx=await b.newContext({viewport:{width:1440,height:900}}); const p=await ctx.newPage(); p.setDefaultTimeout(30000);
  try {
    await p.goto(URL+'?elegant=1&neu=1'); await p.getByRole('button',{name:'Start my event'}).first().click();
    await p.getByPlaceholder(/crab feast/i).first().fill(text); await p.getByRole('button',{name:/^Put my plan together$/}).click();
    await p.getByRole('button',{name:/^Open your plan$/}).waitFor({timeout:30000});
    const t=(await p.locator('body').innerText()); const m=t.match(/Travel[^\n]*(\n[^\n]*)?/);
    const ev=await p.evaluate(()=>JSON.parse(localStorage.getItem('ngw-hostv2-custom-events')||'[]').at(-1));
    res[k]={travelRow:m&&m[0].replace(/\s+/g,' '),isDestination:ev.isDestination,type:ev.type,venueCity:ev.venueCity};
    await p.goto(URL+'?demo=lodging&neu=1'); await p.waitForTimeout(1500); res[k].cockpit=(await p.locator('body').innerText()).replace(/\s+/g,' ').slice(0,150);
  } catch(e){ res[k]={error:String(e.message).split('\n')[0]}; }
  await ctx.close();
}
fs.writeFileSync('t6b-merge.json',JSON.stringify(res,null,1)); await b.close(); console.log(JSON.stringify(res,null,1));
