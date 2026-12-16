// ─── COMPACT OPTIONS: THE MEASURING AND CROP SCRIPT (owner 12/16/2026 03:04: "wasted space with all of the options listed this way") ───
// Not a guard (compactOptions.spec.mjs is). Skipped unless CO_MEASURE=1. Writes one JSON line per (seed, size, theme) to CO_OUT and,
// when CO_CROP is a directory, a crop of the first traveler's card there (name: <CO_TAG>-<seed>-<w>-<theme>.png). Run it on the
// build before the change (CO_TAG=before) and after (CO_TAG=after) to get the audit's numbers. Works on both builds: the group is
// found by the compact build's data-option-group, else by its heading (the inline build).
import { test } from '@playwright/test';
import fs from 'node:fs';
import { settled, dateIn, openSectionByName } from './fixtures.mjs';

const base = { type: 'Couples Trip', date: dateIn(90), endDate: dateIn(95), createdAt: new Date(Date.now() - 30 * 864e5).toISOString(),
  venueCity: 'Cancún', venueState: '', venueCountry: 'MX', guestMode: 'count', guestEstimate: 2, guestCountSource: 'host', guests: [], vendors: [], budget: [], timeline: [] };
export const SEEDS = {
  cancun: { ...base, id: 'c-cancun', name: 'Cancun Couples Trip' },
  filled: { ...base, id: 'c-filled', name: 'Anniversary in Lisbon', venueCity: 'Lisbon', venueCountry: 'PT',
    travelers: [{ name: 'Sam Lee', birthday: '1988-04-02', passportExpiry: '2030-01-15', allergies: ['Nut allergy', 'Shellfish'], diets: ['Vegan'], access: '', emergency: 'Alex Lee, 410-555-0100' },
      { name: 'Alex Lee', birthday: '1990-09-12', passportExpiry: '2031-06-01', allergies: [], diets: [], access: '', emergency: '' }] },
};
const VIEWS = [[1440, 900], [820, 1180], [390, 844]];

export const measure = () => {
  const out = { cardH: [], groups: {}, cardW: 0, vw: window.innerWidth, inputW: 0, scrollW: document.documentElement.scrollWidth };
  const cards = [...document.querySelectorAll('[data-pair-travelers] [data-traveler]')];
  cards.forEach((c, i) => {
    const cr = c.getBoundingClientRect(); out.cardH.push(Math.round(cr.height)); if (i === 0) out.cardW = Math.round(cr.width);
    const inp = c.querySelector('input'); if (i === 0 && inp) out.inputW = Math.round(inp.getBoundingClientRect().width);
    for (const key of ['allergies', 'diets']) {
      let els = [...c.querySelectorAll('[data-option-group="' + key + '"]')];
      if (!els.length) { // the inline build: heading, note and chips up to the next heading or field
        const h = [...c.querySelectorAll('h3.pt-g')].find((x) => x.textContent.trim().toLowerCase() === key); if (!h) continue;
        els = [h]; for (let n = h.nextElementSibling; n && !n.matches('h3, label.pt-f'); n = n.nextElementSibling) els.push(n);
      }
      const rs = els.map((e) => e.getBoundingClientRect()); const top = Math.min(...rs.map((r) => r.top)), bot = Math.max(...rs.map((r) => r.bottom));
      const tops = new Set(els.flatMap((e) => [...e.querySelectorAll('button')]).map((b) => Math.round(b.getBoundingClientRect().top / 4)));
      (out.groups[key] = out.groups[key] || []).push({ h: Math.round(bot - top), rows: tops.size, share: +((bot - top) / cr.height).toFixed(3), text: els.map((e) => e.innerText).join(' | ').replace(/\s+/g, ' ').slice(0, 80) });
    }
  });
  return out;
};

for (const [seed, ev] of Object.entries(SEEDS)) for (const [w, h] of VIEWS) for (const theme of ['dark', 'light']) {
  test(`measure ${seed} ${w} ${theme}`, async ({ page }) => {
    test.skip(!process.env.CO_MEASURE, 'measuring script, CO_MEASURE=1');
    await page.setViewportSize({ width: w, height: h });
    await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
    await page.addInitScript((e) => {
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    }, ev);
    await page.goto('./?neu=1&noanalytics=1&theme=' + theme); await settled(page);
    if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
    await openSectionByName(page, 'Who’s going'); await page.waitForTimeout(800);
    const m = await page.evaluate(measure);
    if (process.env.CO_OUT) fs.appendFileSync(process.env.CO_OUT, JSON.stringify({ tag: process.env.CO_TAG, seed, w, theme, ...m }) + '\n');
    if (process.env.CO_CROP) {
      const c = page.locator('[data-traveler="0"]'); await c.scrollIntoViewIfNeeded();
      await c.screenshot({ path: `${process.env.CO_CROP}/${process.env.CO_TAG}-${seed}-${w}-${theme}.png` });
    }
  });
}
