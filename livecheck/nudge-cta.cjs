// Owner report (iPad, 12/6/2026 10:08 AM EST): "Where's the CTA here?" Next step leads with "Nudge the 4 who haven't
// replied." but shows the guest-count stepper (− 10 + · quick chips) and no nudge button. Repro, read-only, signed out
// (every non-GET aborted): a made-up E2E_TEST_ Thanksgiving plan, all calls settled, 7 @example.com guests invited,
// 2 yes + 1 no + 4 unanswered, reply-by date today. Records the lead card's controls at 1194x834, 1366x1024, 834x1194, 390x844.
// Usage: node livecheck/nudge-cta.cjs <outdir>
const { chromium } = require('playwright'); const fs=require('fs');
const OUT=process.argv[2]; fs.mkdirSync(OUT,{recursive:true});
const B='https://events.noguessworksystems.com/hostv2/';
const d=(n)=>{const x=new Date();x.setDate(x.getDate()+n);return x.toISOString().slice(0,10)};
const ALL_SET={hosting_model:'Host cooks the turkey and core dishes, guests bring sides and desserts',turkey_method:'Roasted in the oven',dietary_table:'Nobody — the traditional menu works for everyone',service_style:'Sit-down — everyone at the table',serve_time:'Late afternoon, around 4 or 5',overnight_guests:'No — everyone is local'};
const ev={id:'e2e-test-nudge',name:'E2E_TEST_ Nudge',type:'Thanksgiving Hosting',date:d(12),startTime:'16:00',startTimeSource:'host',venue:'Home',venueKind:'home',venueAddress:'12 Oak St, Austin, TX 78701',venueCity:'Austin, TX',
 guestMode:'list',guestEstimate:10,guestCountSource:'host',totalBudget:60000,rsvpDeadline:d(0),rsvpCode:'e2e-test-nudge-code',budget:[],vendors:[],timeline:[],createdAt:new Date().toISOString(),foodChoices:ALL_SET,
 guests:Array.from({length:7},(_,i)=>({id:'g'+i,name:'Guest Test '+(i+1),email:'guest'+(i+1)+'@example.com',invitedAt:'2026-11-25T12:00:00Z',...(i<2?{rsvp:'Yes'}:i<3?{rsvp:'No'}:{})}))};
const out={sends:0,writes:{},runs:{}};
(async()=>{const b=await chromium.launch();
for(const [w,h] of [[1194,834],[1366,1024],[834,1194],[390,844]]){
const ctx=await b.newContext({viewport:{width:w,height:h},colorScheme:'dark',hasTouch:true});const p=await ctx.newPage();
await p.route('**/*',r=>{const q=r.request();const u=new URL(q.url());if(/posthog/.test(u.host))return r.fulfill({status:200,body:'{}'});if(!['GET','HEAD','OPTIONS'].includes(q.method())){const k=q.method()+' '+u.host;out.writes[k]=(out.writes[k]||0)+1;if(!/sentry|challenges/.test(u.host))out.sends++;return r.abort();}return r.continue();});
await p.addInitScript(e=>{navigator.share=async()=>{};try{navigator.clipboard.writeText=async()=>{}}catch{};window.open=()=>null;if(sessionStorage.getItem('s'))return;sessionStorage.setItem('s','1');localStorage.setItem('ngw-hostv2-custom-events',JSON.stringify([e]));localStorage.setItem('ngw-hostv2-last-event',e.id);localStorage.setItem('ngw-analytics-notice-seen','1');localStorage.setItem('ngw-theme','dark');localStorage.setItem('ngw-v2-splash-seen',new Date().toISOString());localStorage.setItem('ngw-welcomed','1');localStorage.setItem('ngw-v2-welcomed','1');},ev);
await p.goto(B+'?noanalytics=1'+(process.env.QS||''),{waitUntil:'networkidle'}).catch(()=>{});await p.waitForTimeout(3500);{const c=p.getByRole('button',{name:/Open the plan/}).first();if(await c.count()){await c.click({timeout:4000}).catch(()=>{});await p.waitForTimeout(1500);}}
const r=await p.evaluate(()=>{const h=[...document.querySelectorAll('h1,h2')].find(x=>/Nudge/i.test(x.innerText));if(!h)return {h:null,h1s:[...document.querySelectorAll('h1')].map(x=>x.innerText.slice(0,80))};
let host=h.closest('section,article,[data-now],[data-command]')||h.parentElement.parentElement;
const btns=[...host.querySelectorAll('button,a[href]')].filter(x=>x.offsetParent).map(x=>(x.getAttribute('aria-label')||x.innerText).replace(/\s+/g,' ').trim().slice(0,50));
const stepper=!!host.querySelector('input[type=number], [aria-label*="guest" i]');
return {h:h.innerText.replace(/\s+/g,' '),hostTag:host.tagName+'.'+String(host.className).slice(0,40),btns,text:host.innerText.replace(/\s+/g,' ').slice(0,400)}});
out.runs[w+'x'+h]=r;console.log(w+'x'+h,JSON.stringify(r).slice(0,700));await p.screenshot({path:`${OUT}/nudge-${w}x${h}.png`});await ctx.close();}
await b.close();fs.writeFileSync(OUT+'/record.json',JSON.stringify(out,null,1));console.log('sends',out.sends,JSON.stringify(out.writes));})();
