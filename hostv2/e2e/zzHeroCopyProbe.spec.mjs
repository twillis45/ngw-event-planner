import fs from 'node:fs';
import { test, expect, settled, dateIn } from './fixtures.mjs';
const OUT = new URL('../review-artifacts/hero-copy/data/', import.meta.url).pathname;
const g = (n, rsvp) => ({ id: 'g' + n, name: 'Guest Number' + n, rsvp, email: 'g' + n + '@example.com' });
const base = (o) => ({ createdAt: new Date(Date.now() - 30 * 864e5).toISOString(), guestMode: 'list', guestEstimate: 6, guestCountSource: 'host', guests: Array.from({ length: 6 }, (_, i) => g(i, i < 3 ? 'Yes' : 'Pending')), vendors: [], budget: [], timeline: [], venue: 'The Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', venueCity: 'Springfield, VA', ...o });
const SEEDS = {
  trip: base({ id: 'p-trip', name: 'Cancun Couples Trip', type: 'Couples Trip', date: dateIn(120), endDate: dateIn(125), venueCity: 'Cancún', venueState: '', venueCountry: 'MX', isDestination: true, foodChoices: { budget: 'Decide the budget together first' }, totalBudget: 6500 }),
  cookout: base({ id: 'p-cook', name: 'Winter Cookout', type: 'The Cookout', date: dateIn(4), totalBudget: 600 }),
  wedding: base({ id: 'p-wed', name: 'The Wedding', type: 'Wedding', date: dateIn(150), guestEstimate: 80, totalBudget: 30000 }),
};
for (const [k, ev] of Object.entries(SEEDS)) test('probe ' + k, async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript((e) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-theme', 'dark');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, ev);
  await page.goto('./?neu=1&noanalytics=1&theme=dark'); await settled(page); await page.waitForTimeout(1500);
  if (await page.locator('[data-neu-calm-go]').count()) await page.locator('[data-neu-calm-go]').click();
  const ask = page.locator('h2.ask').first(); await expect(ask).toBeVisible({ timeout: 15000 });
  const d = await page.evaluate(() => {
    const a = document.querySelector('h2.ask'); const card = a.closest('.hero') || a.parentElement;
    const out = { ask: a.textContent, cls: card.className, leaves: [], buttons: [] };
    const w = document.createTreeWalker(card, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) { const t = n.textContent.trim(); if (!t) continue; const el = n.parentElement; const cs = getComputedStyle(el); const r = document.createRange(); r.selectNodeContents(n); const b = r.getBoundingClientRect(); if (!b.width) continue;
      out.leaves.push({ t: t.slice(0, 60), tag: el.tagName + '.' + el.className, align: cs.textAlign, left: Math.round(b.left), right: Math.round(b.right), top: Math.round(b.top), fs: cs.fontSize, fw: cs.fontWeight }); }
    for (const b of card.querySelectorAll('button, a')) { const r = b.getBoundingClientRect(); if (!r.width) continue; const cs = getComputedStyle(b, '::after'); out.buttons.push({ t: b.textContent.trim().slice(0, 30), cls: b.className, l: Math.round(r.left), t0: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), anim: getComputedStyle(b).animationName + '/' + cs.animationName }); }
    const cr = card.getBoundingClientRect(); out.card = [Math.round(cr.left), Math.round(cr.right), Math.round(cr.top)];
    return out; });
  fs.writeFileSync(OUT + 'probe-' + k + '.json', JSON.stringify(d, null, 1));
  await page.screenshot({ path: OUT + 'probe-' + k + '.png' });
});
