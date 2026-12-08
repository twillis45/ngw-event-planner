// ─── EVERY PER-HEAD LINE NAMES ONE COUNT (live check of v2026.12.05.17) ─────
//
// After #500 the food sheet named the right count: "0–6 guests" for a roster
// nobody had answered, "7 guests" once five yeses and two kids were in, "5–7
// guests" part-way, "15 guests" for a host's count. The food PAGE read
// "· 6 guests" on both roster plans (it divided by the rows), and the money
// sheet read "across 16 guests" (the plan's buy-to count) beside the food
// sheet's 15.
//
// This reads the three printed per-head lines, as a host would, for each plan
// shape and asserts they name the same count. The lib half is
// src/lib/__tests__/everyPerHeadNamesOneCount.test.js (lib/planCosts
// perHeadLine, the one reader).
// Self-pinned: 390x844 and 1194x834. Local plans; anything but a GET is aborted.
import { test, expect, settled, quietDateIn, openSectionByName, openMoneySheet, toFoodSheet } from './fixtures.mjs';
import { PART_NAME, nameRe } from './partNames.mjs';

const FC = { hosting_model: 'Potluck — host makes the main, friends each bring an assigned dish', main_dish: 'Roast turkey', drinks: 'Friends bring a bottle; host covers ice, water, and something alcohol-free' };
const base = (id, extra) => ({ id, name: 'Test Friendsgiving', type: 'Friendsgiving', date: quietDateIn(24), startTime: '4:00 PM',
  venue: "Vida's", venueKind: 'venue', budget: [], vendors: [], timeline: [], createdAt: '2026-11-20', dietaryNoted: true,
  foodChoices: FC, hostName: 'Pat Example', totalBudget: 600, ...extra });
const NAMES = ['Ann Example', 'Ben Example', 'Cara Example', 'Dev Example', 'Eve Example', 'Fay Example'];
const roster = (id, rsvp, kids = {}) => base(id, { guestMode: 'list',
  guests: NAMES.map((name, i) => ({ id: 'g' + i, name, email: `guest${i}@example.com`, ...(rsvp[i] ? { rsvp: rsvp[i] } : {}), kids: kids[i] || 0 })) });

// [plan, the count every per-head line names]
const PLANS = {
  'host count': [base('ephnoc-count', { guestMode: 'count', guestEstimate: 15, guestCountSource: 'host', guests: [] }), '15'],
  'no replies': [roster('ephnoc-silent', []), '0–6'],
  replied: [roster('ephnoc-replied', ['Yes', 'Yes', 'Yes', 'Yes', 'Yes', 'No'], { 0: 2 }), '7'],
  partial: [roster('ephnoc-partial', ['Yes', 'Yes', 'Yes', 'No'], { 0: 2 }), '5–7'],
};
const VIEWPORTS = [[390, 844], [1194, 834]];

const flat = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const named = (t, re) => { const m = flat(t).match(re); return m ? m[1] : null; };
// The count a line names, in either wording ("· 15 guests", the old "across 16 guests").
const PER_HEAD = /a head (?:·|across) ([\d–]+) guests/;

const boot = async (page, plan, [w, h]) => {
  await page.route('**/*', (r) => (r.request().method() === 'GET' ? r.continue() : r.abort()));
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, plan);
  await page.goto('?elegant=1');
  await settled(page);
};

for (const [w, h] of VIEWPORTS) {
  for (const [key, [plan, want]] of Object.entries(PLANS)) {
    test(`${w} ${key}: the food page, the food sheet and the money sheet all name ${want} guests`, async ({ page }) => {
      await boot(page, plan, [w, h]);
      await openSectionByName(page, nameRe(PART_NAME.food));
      const lead = page.locator('[data-parts-kit="food"] [data-part-lead]').first();
      await expect(lead).toContainText('a head');
      const foodPage = await lead.innerText();
      await toFoodSheet(page);
      const sheetLine = page.locator('.sheet').last().getByText(/estimate, all in ·/).first();
      await expect(sheetLine).toContainText('a head');
      const foodSheet = await sheetLine.innerText();
      await page.keyboard.press('Escape');
      await page.keyboard.press('Escape');
      await openMoneySheet(page);
      const moneyRow = page.locator('.sheet').last().getByText(/Full food and drink plan/).first();
      await expect(moneyRow).toBeVisible();
      const moneySheet = await moneyRow.innerText();
      const seen = { 'food page': named(foodPage, PER_HEAD), 'food sheet': named(foodSheet, PER_HEAD), 'money sheet': named(moneySheet, PER_HEAD) };
      expect(seen, `food page "${flat(foodPage)}" · food sheet "${flat(foodSheet)}" · money sheet "${flat(moneySheet)}"`)
        .toEqual({ 'food page': want, 'food sheet': want, 'money sheet': want });
      // The page and the sheet print the same all-in per head.
      expect(flat(foodPage).match(/\$[\d,]+(?:–\$[\d,]+)? a head/)[0]).toBe(flat(foodSheet).match(/\$[\d,]+(?:–\$[\d,]+)? a head/)[0]);
    });
  }
}
