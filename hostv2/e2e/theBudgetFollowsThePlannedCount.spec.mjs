// ─── THE BUDGET FOLLOWS THE PLANNED COUNT (owner, 12/6/2026) ────────────────
//
// "For the budget question, per head figures, the budget should follow — should
// not count guest rows. It should take into account how many the event is
// actually planned for."
//
// On a roster of six where five said yes and one brings two kids, the food
// sheet read "· 7 guests" while the budget question estimated its tiers for 6
// and divided each by 6 ("For 6 at a Friendsgiving"). This reads the printed
// budget question (each choice's amount and its per-head, and the count "How we
// got these" names) and the food sheet's count, as a host would, and asserts
// they agree: each per-head is its amount over the food sheet's count (the top
// of a range, the rule every per-head line uses), and both name the same count.
// The lib half is src/lib/__tests__/theBudgetFollowsThePlannedCount.test.js.
// Self-pinned: 390x844 and 1194x834, light. Local plans; anything but a GET is aborted.
import { test, expect, settled, quietDateIn, openSectionByName, toFoodSheet } from './fixtures.mjs';
import { PART_NAME, nameRe } from './partNames.mjs';

const FC = { hosting_model: 'Potluck — host makes the main, friends each bring an assigned dish', main_dish: 'Roast turkey', drinks: 'Friends bring a bottle; host covers ice, water, and something alcohol-free' };
const NAMES = ['Ann Example', 'Ben Example', 'Cara Example', 'Dev Example', 'Eve Example', 'Fay Example'];
const roster = (id, rsvp, kids = {}) => ({ id, name: 'Test Friendsgiving', type: 'Friendsgiving', date: quietDateIn(24), startTime: '4:00 PM',
  venue: "Vida's", venueKind: 'venue', budget: [], vendors: [], timeline: [], createdAt: '2026-11-20', dietaryNoted: true,
  foodChoices: FC, hostName: 'Pat Example', guestMode: 'list',
  guests: NAMES.map((name, i) => ({ id: 'g' + i, name, email: `guest${i}@example.com`, ...(rsvp[i] ? { rsvp: rsvp[i] } : {}), kids: kids[i] || 0 })) });

// Six rows; [plan, the count every surface names].
const PLANS = {
  // Five yeses and two kids are 7.
  replied: [roster('tbftpc-replied', ['Yes', 'Yes', 'Yes', 'Yes', 'Yes', 'No'], { 0: 2 }), '7'],
  // Four yeses (one with two kids) and two still owed.
  partial: [roster('tbftpc-partial', ['Yes', 'Yes', 'Yes', 'No'], { 0: 2 }), '5–7'],
};
const VIEWPORTS = [[390, 844], [1194, 834]];

const flat = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const n = (s) => Number(String(s).replace(/[$,]/g, ''));

const boot = async (page, plan, [w, h]) => {
  await page.route('**/*', (r) => (r.request().method() === 'GET' ? r.continue() : r.abort()));
  await page.setViewportSize({ width: w, height: h });
  await page.emulateMedia({ colorScheme: 'light' });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, plan);
  await page.goto('?elegant=1&theme=light');
  await settled(page);
};

for (const [w, h] of VIEWPORTS) {
  for (const [key, [plan, want]] of Object.entries(PLANS)) {
    test(`${w} ${key}: the budget question's per-heads and count follow the food sheet's ${want} guests`, async ({ page }) => {
      await boot(page, plan, [w, h]);
      // The food sheet's count.
      await openSectionByName(page, nameRe(PART_NAME.food));
      await toFoodSheet(page);
      const sheetLine = page.locator('.sheet').last().getByText(/estimate, all in ·/).first();
      await expect(sheetLine).toContainText('a head');
      const food = (flat(await sheetLine.innerText()).match(/a head · ([\d–]+) guests/) || [])[1];
      expect(food, 'premise: the food sheet names the count').toBe(want);
      const heads = Number(food.split('–').pop());
      await page.keyboard.press('Escape');
      await page.keyboard.press('Escape');

      // The budget question.
      await openSectionByName(page, PART_NAME.budget);
      const q = page.locator('[data-parts-kit="money"] .optlist[aria-label="Budget"]').first();
      await expect(q).toBeVisible();
      const rows = q.locator('.optrow .optsub');
      const tiers = [];
      for (let i = 0; i < await rows.count(); i++) {
        const t = flat(await rows.nth(i).innerText());
        const m = t.match(/^\$([\d,]+)\s*\$([\d,]+) a head/);
        if (m) tiers.push({ text: t, amount: n(m[1]), each: n(m[2]) });
      }
      expect(tiers.length, 'premise: the budget question prints its choices with per-heads').toBeGreaterThan(1);
      // Each per-head is its amount over the food sheet's count.
      expect(tiers.map((t) => [t.text, t.each]), `the food sheet says ${food} guests`)
        .toEqual(tiers.map((t) => [t.text, Math.round(t.amount / heads)]));
      // "How we got these" names the same count.
      const why = flat(await page.locator('[data-parts-kit="money"] [data-budget-why]').first().textContent());
      expect((why.match(/[Ff]or ([\d–]+) at /) || [])[1], why).toBe(want);
    });
  }
}
