import { chromium } from '@playwright/test';
import fs from 'node:fs';
const [,, base, tag, types] = process.argv;
const d = (n) => { const t = new Date(); t.setDate(t.getDate() + n); return `${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,'0')}-${String(t.getDate()).padStart(2,'0')}`; };
const g = (n) => ({ id: 'g'+n, name: 'Guest Number'+n, rsvp: 'Maybe', email: 'g'+n+'@example.com' });
const b = await chromium.launch();
for (const type of types.split(',')) {
  const ev = { id: 'e2e-calm', name: 'Todd’s Winter Cookout', type, createdAt: '2026-10-01', date: d(Number(process.argv[5]||35)), startTime: '14:00', startTimeSource: 'host',
    venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: 8, guestCountSource: 'host', totalBudget: 1200, budget: [], guests: [1,2,3,4,5,6,7,8].map(g), vendors: [], timeline: [], dietaryNoted: true, rainPlan: 'Move it indoors', heart: 'The toast', must_have_moment: 'The toast', venueConfirmed: true, foodChoices: { grill_master: 'Host grills', cooking_model: 'Host cooks everything', drinks: 'Red drink + soda + water (family-friendly)', music: 'Curated playlist + good speaker', game_day: 'No — cookout only', shade_seating: 'Existing patio/yard shade', dietary_table: 'Nobody — the traditional menu works for everyone' } };
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  await page.addInitScript((e) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded','1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed','1'); localStorage.setItem('ngw-v2-welcomed','1'); }, ev);
  await page.goto(base + '?elegant=1&neu=1&noanalytics=1'); await page.waitForTimeout(2500);
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) { await go.first().click(); await page.waitForTimeout(800); }
  const tab = page.locator('[data-shell-tab="next"]'); if (await tab.count()) { await tab.first().click(); await page.waitForTimeout(800); }
  const hit = await page.locator('.cp-head, .neu-cm-head').count();
  console.log('PROBE', tag, type, hit, (await page.locator('body').innerText()).replace(/\n+/g,' / ').slice(0,260));
  await ctx.close();
}
await b.close();
