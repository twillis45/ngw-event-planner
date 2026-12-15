import { chromium } from '/private/tmp/claude-501/s/510490168880/scratchpad/lodging-score-re/hostv2/node_modules/playwright/index.mjs';
import fs from 'node:fs';
const URL='http://127.0.0.1:5999/ngw-event-planner/hostv2/'; const OUT=process.argv[2];
const SEEDS=JSON.parse(fs.readFileSync('/private/tmp/claude-501/s/510490168880/scratchpad/lodging-score-out/seeds/seeds.json','utf8'));
const clone=(o)=>JSON.parse(JSON.stringify(o)); const b=await chromium.launch(); const res={};
const seed=(p,evs)=>p.addInitScript((es)=>{ if(sessionStorage.getItem('s'))return; sessionStorage.setItem('s','1'); localStorage.setItem('ngw-hostv2-custom-events',JSON.stringify(es)); localStorage.setItem('ngw-hostv2-last-event',es[0].id); localStorage.setItem('ngw-v2-splash-seen','1');localStorage.setItem('ngw-v2-welcomed','1');localStorage.setItem('ngw-welcomed','1'); sessionStorage.setItem('ngw-neu-calm-seen','1'); },evs);
const open=async(evs,q='?demo=lodging&neu=1',vp={width:1440,height:900})=>{const ctx=await b.newContext({viewport:vp});const p=await ctx.newPage();p.setDefaultTimeout(10000);await seed(p,evs);await p.goto(URL+q);return p;};
const cock=async(evs,q)=>{const p=await open(evs,q);await p.locator('.lc-wrap').waitFor({timeout:15000});await p.waitForTimeout(300);return p;};
const txt=(p,s)=>p.locator(s).first().innerText({timeout:1200}).then(t=>t.replace(/\s+/g,' ')).catch(()=>null);
const stored=(p,id)=>p.evaluate((id)=>JSON.parse(localStorage.getItem('ngw-hostv2-custom-events')||'[]').find(e=>e.id===id),id);
const note=(p)=>p.locator('.lc-draft').first().innerText({timeout:1200}).then(t=>t.replace(/\s+/g,' ')).catch(()=>null);
const bodyT=(p)=>p.evaluate(()=>document.body.innerText.replace(/\s+/g,' '));
const today=new Date(); const iso=(d)=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
// A. deposit edge cases
res.deposit={}; { const p=await cock([SEEDS.group]); const f=p.locator('#lc-dep-each');
 for (const v of ['-5','1e3','0','.5','1,000','900','$900','400','401','$ 150','  150  ','Venmo $150 please','150.456','1,00','$1,000.50','3201','abc','']) { await f.fill(v); await f.blur(); await p.waitForTimeout(250);
  const all=await p.evaluate(()=>[...document.querySelectorAll('.lc-panel,[class*=lc-]')].filter(e=>/(more than|Type the|Check it|amount)/i.test(e.innerText||'')&&e.children.length<3).map(e=>e.innerText.replace(/\s+/g,' ').slice(0,140)).slice(0,2));
  const s=(await stored(p,SEEDS.group.id)).lodging.depositEach; const n=await note(p); const m=n&&n.match(/A \$[\d,.]+ deposit is due[^.]*\./);
  res.deposit[JSON.stringify(v)]={field:await f.inputValue(),stored:s,shown:await txt(p,'[data-stay-deposit]'),msgs:all,noteDeposit:m&&m[0]}; }
 await p.context().close(); }
res.payBy={}; { const p=await cock([SEEDS.group]); const f=p.locator('#lc-pay-by'); const d=new Date(); 
 for (const [k,v] of [['past','2026-12-01'],['yesterday',iso(new Date(+d-864e5))],['today',iso(d)],['tomorrow',iso(new Date(+d+864e5))],['far','2031-01-01']]) { await f.fill(v); await p.waitForTimeout(300);
  const n=await note(p); const m=n&&n.match(/(deposit is due[^.]*\.|share in by[^.]*\.)/); res.payBy[k]={typed:v,field:await f.inputValue(),stored:(await stored(p,SEEDS.group.id)).lodging.payBy,shown:await txt(p,'[data-stay-deposit]'),warn:await p.evaluate(()=>[...document.querySelectorAll('[class*=lc-]')].filter(e=>/(past|already|today or later|earlier)/i.test(e.innerText||'')&&e.children.length<3).map(e=>e.innerText.replace(/\s+/g,' ').slice(0,120)).slice(0,2)),noteDue:m&&m[0]}; }
 // malformed via DOM
 await p.evaluate(()=>{const e=document.querySelector('#lc-pay-by'); const set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set; set.call(e,'2027-02-31'); e.dispatchEvent(new Event('input',{bubbles:true}));}); await p.waitForTimeout(300);
 res.payBy.malformed={stored:(await stored(p,SEEDS.group.id)).lodging.payBy,field:await f.inputValue()};
 await p.context().close(); }
// B. 'No' persistence
const base=(id,type='Bachelor Party')=>({id,name:'Bachelor '+id,type,date:'2027-03-06',endDate:'2027-03-09',guestMode:'count',guestEstimate:8,guestCount:8,vendors:[],guests:[],timeline:[],budget:[],createdAt:'2026-12-14',rsvpCode:'rc'+id.padEnd(18,'0')});
res.no={}; { const A=base('pa'),B=base('pb'); const p=await cock([A,B]); res.no.q1=await txt(p,'.lc-h1');
 await p.getByRole('button',{name:/No, it stays local/}).click(); await p.waitForTimeout(1800);
 res.no.afterNoStored=(await stored(p,'pa')).isDestination; res.no.afterNoUrl=p.url().replace(/^.*\?/,'?');
 await p.reload(); await p.waitForTimeout(1500); res.no.afterReloadStored=(await stored(p,'pa')).isDestination;
 await p.goto(URL+'?demo=lodging&neu=1'); await p.locator('.lc-wrap').waitFor(); await p.waitForTimeout(500); res.no.reopen=await txt(p,'.lc-h1'); res.no.reopenStored=(await stored(p,'pa')).isDestination;
 // second event B: switch via event picker? store state of B
 res.no.bStored=(await stored(p,'pb')).isDestination; 
 const opts=await p.locator('select option, [data-event-picker] button').allInnerTexts().catch(()=>[]); res.no.pickerOpts=opts.slice(0,5);
 // yes after no
 await p.getByRole('button',{name:/Someone is traveling in/}).click().catch(()=>{}); await p.waitForTimeout(800); res.no.yesAfterNo={stored:(await stored(p,'pa')).isDestination,h1:await txt(p,'.lc-h1')};
 await p.context().close(); }
// C. town typed = yes, on an existing plan
res.town={}; for (const [t,c] of [['Reunion','Asheville'],['Bachelorette Party','Austin']]) { const e=base('pt'+t[0],t); e.venueCity=c; const p=await cock([e]); res.town[t]={h1:await txt(p,'.lc-h1'),stored:(await stored(p,e.id)).isDestination}; await p.context().close(); }
// D. guest surfaces as pages
res.pages={}; for (const [k,ev] of [['rental',SEEDS.group],['couple',SEEDS.couple]]) { const e=clone(ev); e.lodging.contact={name:'Desk',phone:'555-0142',email:'',url:''}; e.lodging.depositEach=150; e.lodging.payBy='2027-01-10'; e.hostContact='(703) 555-0199';
 for (const [pk,q] of [['invite','?rsvp='+e.rsvpCode],['family','?family='+e.rsvpCode],['helper','?helper='+e.rsvpCode]]) { const p=await open([e],q); await p.waitForTimeout(2500); const t=await bodyT(p);
  res.pages[k+'-'+pk]={head:t.slice(0,140),leaks:{code:/CONF-12345/.test(t),r727:/\$?727\b/.test(t),r212:/\$212\b/.test(t),deposit:/\$150\b/.test(t),hostPhone:/555-0199/.test(t),desk:/555-0142/.test(t)}}; await p.context().close(); } }
fs.writeFileSync(OUT,JSON.stringify(res,null,1)); await b.close(); console.log('done');
