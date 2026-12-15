import { chromium } from '/private/tmp/claude-501/s/510490168880/scratchpad/lodging-score-re/hostv2/node_modules/playwright/index.mjs';
import fs from 'node:fs';
const URL='http://127.0.0.1:5999/ngw-event-planner/hostv2/'; const S=JSON.parse(fs.readFileSync('seeds/seeds.json','utf8'));
const b=await chromium.launch();
for (const scheme of ['dark','light']) for (const look of ['?demo=lodging&neu=1','?demo=lodging']) { const c=await b.newContext({viewport:{width:430,height:900},colorScheme:scheme});const p=await c.newPage();await p.addInitScript((e)=>{if(sessionStorage.getItem('s'))return;sessionStorage.setItem('s','1');localStorage.setItem('ngw-hostv2-custom-events',JSON.stringify([e]));localStorage.setItem('ngw-hostv2-last-event',e.id);localStorage.setItem('ngw-v2-splash-seen','1');localStorage.setItem('ngw-v2-welcomed','1');localStorage.setItem('ngw-welcomed','1');},S.group);await p.goto(URL+look);await p.locator('.lc-wrap').waitFor();
 await p.locator('#lc-dep-each').fill('900');await p.locator('#lc-dep-each').blur();await p.locator('#lc-pay-by').fill('2026-12-01');await p.waitForTimeout(300);
 const r=await p.evaluate(()=>{const lum=(c)=>{const [r,g,b]=c.map(v=>{v/=255;return v<=0.03928?v/12.92:((v+0.055)/1.055)**2.4});return .2126*r+.7152*g+.0722*b};const parse=(s)=>{const m=s.match(/rgba?\(([^)]+)\)/);if(!m)return null;const q=m[1].split(/[ ,\/]+/).filter(Boolean).map(Number);return{c:q.slice(0,3),a:q.length>3?q[3]:1}};
  const bgOf=(el)=>{let n=el;while(n){const c=parse(getComputedStyle(n).backgroundColor);if(c&&c.a>0.5)return c.c;n=n.parentElement}return[255,255,255]};
  return [...document.querySelectorAll('*')].filter(e=>/(more than each|That date has passed|Type the amount)/.test(e.innerText||'')&&e.children.length===0).map(e=>{const fg=parse(getComputedStyle(e).color).c,bg=bgOf(e);const L1=lum(fg),L2=lum(bg);return {t:e.innerText.slice(0,30),cr:Math.round((Math.max(L1,L2)+.05)/(Math.min(L1,L2)+.05)*100)/100,fs:getComputedStyle(e).fontSize}})});
 console.log(scheme,look,JSON.stringify(r)); await c.close(); }
await b.close();
