// Owner 12/6 "Inside section to next not working": Make it yours with who / why / the moment answered (seeded), so the
// hashtag is its last open step. Tap "An event hashtag", then a suggested "Use #…" tag (as a host would), and record the row state, the
// "✓ Make it yours is done." line, toasts and where the app lands. 1194 and 390; read-only, non-GET aborted.
// Usage: node livecheck/meaning-hashtag.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || 'out-meaning-hashtag';
const BASE = 'https://events.noguessworksystems.com/hostv2/';
const d = (n) => { const x = new Date(); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
const ALL_SET = { hosting_model: 'Host cooks the turkey and core dishes, guests bring sides and desserts', turkey_method: 'Roasted in the oven', dietary_table: 'Nobody — the traditional menu works for everyone', service_style: 'Sit-down — everyone at the table', serve_time: 'Late afternoon, around 4 or 5', overnight_guests: 'No — everyone is local' };
const EV = { id: 'e2e-test-advance', name: 'E2E_TEST_ Advance', type: 'Thanksgiving Hosting', date: d(12), startTime: '16:00', startTimeSource: 'host', venue: 'Home', venueKind: 'home', venueAddress: '12 Oak St, Austin, TX 78701', venueCity: 'Austin, TX',
  guestMode: 'list', guestEstimate: 10, guestCountSource: 'host', totalBudget: 60000, rsvpDeadline: d(0), rsvpCode: 'e2e-test-advance-code', budget: [], vendors: [], timeline: [], createdAt: new Date().toISOString(), foodChoices: ALL_SET, honoree: 'Grandma Test', meaning_why: 'Her first year hosting', must_have_moment: 'The toast before carving',
  guests: Array.from({ length: 7 }, (_, i) => ({ id: 'g' + i, name: 'Guest Test ' + (i + 1), email: 'guest' + (i + 1) + '@example.com', invitedAt: '2026-11-25T12:00:00Z', ...(i < 2 ? { rsvp: 'Yes' } : i < 3 ? { rsvp: 'No' } : {}) })) };
const out = { errs: [], sends: 0, writes: {}, rows: {} };
const flat = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const wide = (w) => w >= 1024;

async function boot(b, [w, h]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: 'dark', timezoneId: 'America/New_York', hasTouch: w < 600 }); const p = await ctx.newPage();
  p.on('pageerror', (e) => out.errs.push(`${w} pageerror: ` + String(e.stack || e.message).slice(0, 400)));
  await p.route('**/*', (r) => { const q = r.request(); const u = new URL(q.url());
    if (/posthog/.test(u.host)) return r.fulfill({ status: 200, body: '{}' });
    if (!['GET', 'HEAD', 'OPTIONS'].includes(q.method())) { const k = q.method() + ' ' + u.host; out.writes[k] = (out.writes[k] || 0) + 1; if (!/sentry|challenges\.cloudflare\.com/.test(u.host)) out.sends++; return r.abort(); }
    return r.continue(); });
  await p.addInitScript((e) => { navigator.share = async () => {}; try { navigator.clipboard.writeText = async () => {}; } catch {} window.open = () => null;
    window.__toasts = []; const tick = () => { try { const n = document.querySelector('.toast[role="status"], [role="status"].toast, .toast'); const t = n ? n.innerText.replace(/\s+/g, ' ').trim() : ''; if (t && !window.__toasts.includes(t)) window.__toasts.push(t); } catch {} };
    setInterval(tick, 120);
    try { if (window.top !== window || sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); } catch { return; }
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-analytics-notice-seen', '1'); localStorage.setItem('ngw-theme', 'dark');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, EV);
  await p.goto(BASE + '?noanalytics=1&elegant=1', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {});
  await p.waitForFunction(() => { const s = document.querySelector('.splash'); if (!s) return true; const c = getComputedStyle(s); return c.display === 'none' || parseFloat(c.opacity) <= 0.01; }, null, { timeout: 20000 }).catch(() => {});
  await p.waitForTimeout(1500);
  return { ctx, p };
}
async function sectionList(p, w) {
  if (!wide(w)) { await p.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click({ timeout: 8000 }); await p.waitForTimeout(500);
    return p.evaluate(() => [...document.querySelectorAll('[data-your-plan] [data-yp-section]')].filter((e) => e.offsetParent).map((e) => ({ key: e.getAttribute('data-yp-section'), label: e.innerText.split('\n')[0].trim(), state: (e.querySelector('[data-yp-state]') || { getAttribute: () => null }).getAttribute('data-yp-state') }))); }
  return p.evaluate(() => [...document.querySelectorAll('[data-shell-side] [data-side-section]')].filter((e) => e.offsetParent).map((e) => ({ key: e.getAttribute('data-side-section'), label: e.innerText.split('\n')[0].trim(), state: (e.querySelector('[data-yp-state]') || { getAttribute: () => null }).getAttribute('data-yp-state') })));
}
async function openSection(p, w, k) {
  if (wide(w)) await p.locator(`[data-side-section="${k}"]`).first().click({ timeout: 8000 });
  else { await p.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click({ timeout: 8000 }); await p.waitForTimeout(400); await p.locator(`[data-your-plan] [data-yp-section="${k}"]`).first().click({ timeout: 8000 }); }
  await p.waitForTimeout(1100);
}
const onPart = (p) => p.evaluate(() => { const k = document.querySelector('[data-parts-kit]:not([data-under])'); const dlg = [...document.querySelectorAll('[role="dialog"]')].filter((x) => x.offsetParent).pop();
  return { kit: k ? k.getAttribute('data-parts-kit') : null, dialog: dlg ? (dlg.getAttribute('aria-label') || dlg.innerText.split('\n')[0]).slice(0, 40) : null }; });
const doneLine = async (p) => flat(await p.locator('[data-parts-kit]:not([data-under]) [data-done]').first().innerText({ timeout: 500 }).catch(() => null)) || null;
// Row state without leaving the section on a wide screen; on a phone it needs Your plan, so read it last.
const rowStateWide = (p, k) => p.locator(`[data-side-section="${k}"] [data-yp-state]`).first().getAttribute('data-yp-state').catch(() => null);


(async()=>{const b=await chromium.launch();fs.mkdirSync(OUT,{recursive:true});
for(const vp of [[1194,834],[390,844]]){const w=vp[0];const {ctx,p}=await boot(b,vp);const r={w};
try{await openSection(p,w,"meaning");r.before=await onPart(p);r.rowBefore=wide(w)?await rowStateWide(p,"meaning"):null;
r.pageText=(await p.locator("[data-parts-kit=meaning]:not([data-under])").innerText()).replace(/\s+/g," ").slice(0,220);
await p.screenshot({path:OUT+"/1-before-"+w+".png"});
await p.locator("[data-parts-kit=meaning]:not([data-under])").getByRole("button",{name:/hashtag/i}).first().click({timeout:6000});await p.waitForTimeout(1000);
r.opened=await onPart(p);r.ctrls=await p.evaluate(()=>{const d=[...document.querySelectorAll("[role=dialog]")].filter(x=>x.offsetParent).pop()||document.querySelector("[data-parts-kit]:not([data-under])");return [...d.querySelectorAll("button,input,textarea")].filter(e=>e.offsetParent).map(e=>e.tagName+":"+(e.getAttribute("aria-label")||e.innerText||e.placeholder||e.value||"").replace(/\s+/g," ").slice(0,40))});
await p.screenshot({path:OUT+"/2-hashtag-open-"+w+".png"});
await p.evaluate(()=>{window.__toasts=[]});
const sv=p.getByRole("button",{name:/^Use #/}).filter({visible:true}).first();
r.saveBtn=await sv.count()?(await sv.innerText()).trim():null; if(r.saveBtn) await sv.click({timeout:5000});
await p.waitForTimeout(1800);
r.after=await onPart(p);r.line=await doneLine(p);r.toasts=await p.evaluate(()=>window.__toasts.slice());r.rowAfter=wide(w)?await rowStateWide(p,"meaning"):null;
r.saved=await p.evaluate(()=>{const e=JSON.parse(localStorage.getItem("ngw-hostv2-custom-events")||"[]")[0]||{};const pt=JSON.parse(localStorage.getItem("ngw-hostv2-patch-"+e.id)||"{}");return {hashtag:e.hashtag||pt.hashtag||null}});
await p.screenshot({path:OUT+"/3-after-"+w+".png"});
const dn=p.locator("[role=dialog]").filter({visible:true}).getByRole("button",{name:/^Done$/}).first(); if(await dn.count()){await dn.click({timeout:5000});await p.waitForTimeout(1500);}
r.afterClose=await onPart(p);r.lineAfterClose=await doneLine(p);await p.screenshot({path:OUT+"/4-after-close-"+w+".png"});
if(!wide(w)){await p.keyboard.press("Escape").catch(()=>{});const l=await sectionList(p,w);const me=l.find(x=>x.key==="meaning");r.rowAfter=me?me.state:null;}
}catch(e){r.err=String(e.message).split("\n")[0].slice(0,140);}
console.log(JSON.stringify(r).slice(0,1400));await ctx.close();}
await b.close();console.log("errs",out.errs.length,JSON.stringify(out.errs.slice(0,2)),"sends",out.sends);})();