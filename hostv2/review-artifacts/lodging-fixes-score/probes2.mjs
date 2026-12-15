import { chromium } from '/private/tmp/claude-501/s/510490168880/scratchpad/lodging-score-merge/hostv2/node_modules/playwright/index.mjs';
import fs from 'node:fs';
const PORT = process.argv[2] || '5999';
const OUT = process.argv[3];
const SEEDS = JSON.parse(fs.readFileSync('/private/tmp/claude-501/s/510490168880/scratchpad/lodging-score-out/seeds/seeds.json','utf8'));
const clone = (o)=>JSON.parse(JSON.stringify(o));
const URL = `http://127.0.0.1:${PORT}/ngw-event-planner/hostv2/`;
const b = await chromium.launch();
const open = async (ev, q='?demo=lodging&neu=1', vp={width:1440,height:900}, extra={}) => { const ctx = await b.newContext({ viewport:vp, ...extra }); const p = await ctx.newPage(); p.setDefaultTimeout(10000);
  await p.addInitScript((e)=>{ if(sessionStorage.getItem('s'))return; sessionStorage.setItem('s','1'); localStorage.setItem('ngw-hostv2-custom-events',JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event',e.id); localStorage.setItem('ngw-v2-splash-seen','1');localStorage.setItem('ngw-v2-welcomed','1');localStorage.setItem('ngw-welcomed','1'); sessionStorage.setItem('ngw-neu-calm-seen','1'); }, ev);
  await p.goto(URL+q); await p.locator('.lc-wrap').waitFor({timeout:15000}); await p.waitForTimeout(300); return p; };
const txt = (p, sel) => p.locator(sel).first().innerText({timeout:1500}).then(t=>t.replace(/\s+/g,' ')).catch(()=>null);
const stored = (p,id)=>p.evaluate((id)=>JSON.parse(localStorage.getItem('ngw-hostv2-custom-events')||'[]').find(e=>e.id===id),id);
const noteOf = (p)=>p.locator('.lc-draft').first().innerText({timeout:1500}).then(t=>t.replace(/\s+/g,' ')).catch(()=>null);
const bodyT = (p)=>p.evaluate(()=>document.body.innerText.replace(/\s+/g,' '));
const withCount=(ev,n)=>{const e=clone(ev);e.guestMode='count';e.guests=[];e.guestEstimate=n;e.guestCount=n;e.guestCountSource='host';return e;};
const res = {};
// T1
res.T1 = {};
for (const n of [0,1,7,8]) { const p = await open(withCount(SEEDS.group,n)); res.T1['n'+n] = { each: await txt(p,'[data-stay-each]'), total: await txt(p,'[data-stay-total]'), night: await txt(p,'[data-stay-night]'), note: await noteOf(p), bad: /NaN|Infinity|undefined/.test(await bodyT(p)) }; await p.context().close(); }
{ const e=clone(SEEDS.group); e.lodging.totalCost=''; e.budget=[]; const p=await open(e); res.T1.noTotal={panel:await p.locator('[data-stay-total]').count(), note: await noteOf(p), bad:/NaN|Infinity|undefined/.test(await bodyT(p))}; await p.context().close(); }
{ const e=clone(SEEDS.couple); e.lodging.rate=''; delete e.lodging.deadline; const p=await open(e); res.T1.blankRate={total:await txt(p,'[data-stay-total]'),each:await txt(p,'[data-stay-each]'),bad:/NaN|Infinity|undefined/.test(await bodyT(p))}; await p.context().close(); }
// T2
res.T2 = {}; { const p = await open(SEEDS.group);
  for (const [k,v] of [['big','900'],['junk','abc'],['neg','-5'],['dollar','$1,000.50'],['exp','1e3'],['zero','0']]) { const f=p.locator('#lc-dep-each'); await f.fill(v); await f.blur(); await p.waitForTimeout(250);
    res.T2[k]={typed:v,shown:await txt(p,'[data-stay-deposit]'),field:await f.inputValue(),saved:(await stored(p,SEEDS.group.id)).lodging.depositEach,note:await noteOf(p)}; }
  await p.locator('#lc-dep-each').fill('100'); await p.locator('#lc-dep-each').blur();
  await p.locator('#lc-pay-by').fill('2026-12-01'); await p.waitForTimeout(300);
  res.T2.past={shown:await txt(p,'[data-stay-deposit]'),note:await noteOf(p)};
  await p.context().close(); }
// T3
res.T3 = {}; { const p = await open(SEEDS.couple); await p.evaluate(()=>{const d=document.querySelector('[data-occasion]'); if(d && !d.open) d.querySelector('summary').click();});
  const reqs=[]; p.on('request',r=>{ if(!/127\.0\.0\.1/.test(r.url()) && !/^(data|blob):/.test(r.url())) reqs.push(r.url()); });
  for (const [k,v] of [['apos',"Mom's 70th birthday"],['emoji','our 10th anniversary 🎉💍'],['markup','<b>hi</b> & "quotes" <script>window.__x=1</script>'],['long','an extremely long occasion '.repeat(40)]]) {
    await p.locator('#lc-occasion').fill(v); await p.waitForTimeout(250); const el=p.locator('[data-occasion-text]').first();
    res.T3[k]={text:(await el.innerText()).slice(0,200),len:(await el.innerText()).length,overflowX:await el.evaluate(n=>n.scrollWidth>n.clientWidth+1),xss:await p.evaluate(()=>window.__x||null),hasTags:await el.evaluate(n=>!!n.querySelector('b,script')), caveat: await txt(p,'[data-occasion-caveat]')}; }
  await p.locator('#lc-occasion').fill(''); await p.waitForTimeout(200); res.T3.blank={blocks:await p.locator('[data-occasion-text]').count()};
  await p.locator('#lc-occasion').fill('our anniversary'); await p.getByRole('button',{name:/Copy the wording/}).click(); await p.waitForTimeout(500);
  res.T3.copy={msg:await txt(p,'[data-occasion] p.lc-note:last-of-type'), externalRequests:reqs}; await p.context().close(); }
// T5 leaks (merge)
res.T5 = {}; { const mk=(base,mut)=>{const e=clone(base); e.lodging.contact={name:'Desk',phone:'555-0142',email:'',url:''}; e.lodging.depositEach=150; e.lodging.payBy='2027-01-10'; e.hostContact='(703) 555-0142'; mut&&mut(e); return e;};
  const V={groupRental:mk(SEEDS.group),coupleHotel:mk(SEEDS.couple),groupBlock:mk(SEEDS.group,e=>{e.lodging.url='';e.lodging.from='the hotel gave us';e.lodgingOptions=[];e.foodChoices={dest_lodging:'block'};e.lodging.hotelName='Hotel Magnolia';})};
  for (const [k,ev] of Object.entries(V)) { const p=await open(ev,'?rsvp='+ev.rsvpCode).catch(async()=>null);
    const ctx = await b.newContext({viewport:{width:1440,height:900}}); const q=await ctx.newPage(); q.setDefaultTimeout(10000);
    await q.addInitScript((e)=>{ if(sessionStorage.getItem('s'))return; sessionStorage.setItem('s','1'); localStorage.setItem('ngw-hostv2-custom-events',JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event',e.id); localStorage.setItem('ngw-v2-splash-seen','1'); },ev);
    await q.goto(URL+'?rsvp='+ev.rsvpCode); await q.waitForTimeout(2500); const inv=await bodyT(q); const i=inv.search(/STAY/);
    res.T5[k]={inviteStay:i>=0?inv.slice(i,i+170):'(none)',leaks:{code:inv.includes('CONF-12345'),r727:/\$?727\b/.test(inv),phone:inv.includes('555-0142'),deposit:/\$?150\b/.test(inv)}};
    await ctx.close(); if(p) await p.context().close();
    const c=await open(ev); const n=await noteOf(c); res.T5[k].note=n; res.T5[k].noteLeaks=n?{code:n.includes('CONF-12345'),r727:/\$?727\b/.test(n),phone:n.includes('555-0142')}:'none'; await c.context().close(); } }
// T6c: click No, then reopen the cockpit
res.T6c = {}; { const base={id:'pr-b9',name:'Bachelor Weekend',type:'Bachelor Party',date:'2027-03-06',endDate:'2027-03-09',guestMode:'count',guestEstimate:8,guestCount:8,vendors:[],guests:[],timeline:[],budget:[],createdAt:'2026-12-14',rsvpCode:'prb9code000000000001'};
  const p=await open(base); await p.getByRole('button',{name:/No, it stays local/}).click(); await p.waitForTimeout(1500);
  res.T6c.afterNo=(await stored(p,base.id)).isDestination; await p.goto(URL+'?demo=lodging&neu=1'); await p.waitForTimeout(1200);
  res.T6c.reopen=await txt(p,'.lc-h1'); res.T6c.stored=(await stored(p,base.id)).isDestination;
  // yes then check shell lodging row exists & no orphan
  await p.getByRole('button',{name:/Someone is traveling in|Yes, people/}).click().catch(()=>{}); await p.waitForTimeout(800);
  res.T6c.afterYes=(await stored(p,base.id)).isDestination; res.T6c.h1=await txt(p,'.lc-h1');
  await p.context().close(); }
// T8 rotation
res.T8 = []; { const ev=clone(SEEDS.group); delete ev.venueAddress; const p=await open(ev,'?demo=lodging&neu=1',{width:1180,height:820},{hasTouch:true});
  const snap=(label,sel)=>p.evaluate(([label,sel])=>{const ae=document.activeElement;const f=document.querySelector(sel);const r=f&&f.getBoundingClientRect();const sc=document.scrollingElement;return{label,iw:innerWidth,ih:innerHeight,val:f?f.value:null,focusIsField:ae===f,focus:ae&&(ae.id||ae.tagName),inView:r?(r.top>=0&&r.bottom<=innerHeight):null,rectRight:r?Math.round(r.right):null,scrollW:sc.scrollWidth,vhClip:[...document.querySelectorAll('.lc-wrap,.lc-main,main')].filter(e=>getComputedStyle(e).overflowY==='hidden'&&e.scrollHeight>e.clientHeight+2).length};},[label,sel]);
  for (const [sel,v] of [['#lc-dep-each','250'],['#lc-occasion','our anniversary'],['#lc-stay-address','9 Rotation Rd'],['#lc-arrival-notes','park at the back'],['#lc-pay-by','2027-01-12'],['#lc-checkin','15:30']]) {
    if (sel==='#lc-occasion') await p.evaluate(()=>{const d=document.querySelector('[data-occasion]'); if(d && !d.open) d.querySelector('summary').click();});
    const f=p.locator(sel); await f.scrollIntoViewIfNeeded(); await f.fill(v); await f.focus(); res.T8.push(await snap(sel+' land1',sel));
    await p.setViewportSize({width:820,height:1180}); await p.waitForTimeout(700); res.T8.push(await snap(sel+' port',sel));
    await p.setViewportSize({width:1180,height:820}); await p.waitForTimeout(700); res.T8.push(await snap(sel+' land2',sel)); }
  await p.context().close(); }
fs.writeFileSync(OUT, JSON.stringify(res,null,1));
await b.close(); console.log('done');
