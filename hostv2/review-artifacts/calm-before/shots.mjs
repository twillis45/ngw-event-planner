import { chromium } from '@playwright/test';
import fs from 'node:fs';
const [,, base, outdir, tag] = process.argv;
fs.mkdirSync(outdir, { recursive: true });
const d = (n) => { const t = new Date(); t.setDate(t.getDate() + n); return `${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,'0')}-${String(t.getDate()).padStart(2,'0')}`; };
const g = (n) => ({ id: 'g'+n, name: 'Guest Number'+n, rsvp: 'Maybe', email: 'g'+n+'@example.com' });
const ev = { id: 'e2e-calm', name: 'Todd’s Winter Cookout', type: 'Cookout', createdAt: '2026-10-01', date: d(35), startTime: '14:00', startTimeSource: 'host', venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: 8, guestCountSource: 'host', totalBudget: 1200, budget: [], guests: [1,2,3,4,5,6,7,8].map(g), vendors: [], timeline: [], dietaryNoted: true, rainPlan: 'Move it indoors', must_have_moment: 'The toast', venueConfirmed: true, foodChoices: { grill_master: 'Host grills', cooking_model: 'Host cooks everything', drinks: 'Red drink + soda + water (family-friendly)', music: 'Curated playlist + good speaker', game_day: 'No — cookout only', shade_seating: 'Existing patio/yard shade' } };
const b = await chromium.launch();
for (const neu of [0, 1]) for (const [w, h] of [[390,844],[820,1180],[1440,900]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h } }); const page = await ctx.newPage();
  await page.addInitScript((e) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded','1'); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed','1'); localStorage.setItem('ngw-v2-welcomed','1'); }, ev);
  await page.goto(base + '?elegant=1&noanalytics=1' + (neu ? '&neu=1' : '')); await page.waitForTimeout(2500);
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) { await go.first().click(); await page.waitForTimeout(800); }
  const tab = page.locator('[data-shell-tab="next"]'); if (await tab.count()) { await tab.first().click(); await page.waitForTimeout(800); }
  const m = await page.evaluate(() => {
    const rgb = (c) => (c.match(/[\d.]+/g) || []).map(Number);
    const lum = ([r,g,b]) => { const f = (v) => { v/=255; return v<=0.03928? v/12.92 : Math.pow((v+0.055)/1.055,2.4); }; return .2126*f(r)+.7152*f(g)+.0722*f(b); };
    const cr = (el) => { let bg=null; for (let n=el;n&&!bg;n=n.parentElement){ const c=rgb(getComputedStyle(n).backgroundColor); if (c.length>=3&&(c.length<4||c[3]>.95)) bg=c; } bg=bg||[30,32,36]; const a=lum(rgb(getComputedStyle(el).color)), b=lum(bg); return +((Math.max(a,b)+.05)/(Math.min(a,b)+.05)).toFixed(2); };
    const q = (s) => document.querySelector(s);
    const root = q('[data-neu-cm]') || q('.hero.elegant') || q('.hero');
    const sel = ['.cp-head,.neu-cm-head','.verdict','.cp-look,.neu-cm-look','.cp-prog,.neu-cm-line','.cp-parts,.neu-cm-names','.cp-prog:last-of-type,.neu-cm-fine'];
    const items = sel.map((s) => { const el = root && root.querySelector(s); if (!el) return null; const r = el.getBoundingClientRect(); return { s, text: el.textContent.trim().slice(0,50), fs: getComputedStyle(el).fontSize, w: Math.round(r.width), h: Math.round(r.height), contrast: cr(el) }; });
    const taps = [...(root?root.querySelectorAll('button,a[href]'):[])].filter(e=>e.getClientRects().length).map(e=>{const r=e.getBoundingClientRect();return {t:e.textContent.trim().slice(0,22),w:Math.round(r.width),h:Math.round(r.height)};});
    const lit = [...(root?root.querySelectorAll('.neu-af-cta,.cta'):[])].length;
    return { items: items.filter(Boolean), taps, lit, overflow: document.documentElement.scrollWidth > innerWidth, rootH: root ? Math.round(root.getBoundingClientRect().height) : null };
  });
  console.log('SHOT', tag, 'neu' + neu, w, JSON.stringify(m));
  await page.screenshot({ path: `${outdir}/calm-${tag}-neu${neu}-${w}.png` });
  await ctx.close();
}
await b.close();
