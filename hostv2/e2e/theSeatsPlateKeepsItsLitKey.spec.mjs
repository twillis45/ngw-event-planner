// ─── THE SEATS PLATE KEEPS ITS LIT KEY (hero re-score of 6322a30bf, item 4; board BX-seats-D) ───
// The board draws one lit key under the tables, "Spread everyone across tables", with 7 of 12 seated and 5 still needing a seat. The build drew it only while
// NOBODY was seated (NeuBxSeats: `s.canSpread && s.seated === 0`), so a half-seated plan lost its key. spreadKeepingHouseholds places only the unseated and counts the
// seated heads toward each table, so it is safe on a half-seated plan; the condition is now the one SeatingPartPage's own list reads.
// Property: with 7 of 12 seated, the key is on the plate (1440), it is the one lit key in the pane, pressing it seats the other 5, and the 7 stay where they were.
// NOT in this spec (recorded in docs/audits/2026-12-15_HERO_R4.md): Honoree/Door/Grill markers, "of 8" on the dials, the seating page at 390.
import { test, expect, settled, openSectionByName } from './fixtures.mjs';
import { newPage } from './focusLandingKit.mjs';

const TODAY = '2026-12-14';
const NM = ['Tia', 'Jon', 'Ada', 'Dee', 'Ray', 'Bo', 'Sam', 'Kim', 'Marcus', 'Tasha', 'Lena', 'Neal'];
const EV = {
  id: 'seats-lit', name: 'Todd’s Winter Cookout', type: 'Cookout', createdAt: '2026-10-01', date: '2027-02-12', startTime: '15:00', startTimeSource: 'host',
  venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', venueConfirmed: true, guestMode: 'list', guestEstimate: 12, guestCountSource: 'host', tables: 2,
  guests: NM.map((n, i) => ({ id: 'g' + i, name: n, rsvp: 'Yes', email: 'g' + i + '@example.com', table: i < 4 ? 1 : i < 7 ? 2 : null })),
  vendors: [], budget: [], timeline: [], totalBudget: 1200, dietaryNoted: true, allergiesNoted: true, rainPlan: 'Move it indoors', must_have_moment: 'The toast',
  foodChoices: { fire_type: 'Charcoal grill', grill_master: 'Host grills', cooking_model: 'Host cooks everything', drinks: 'Red drink + soda + water (family-friendly)', music: 'Curated playlist + good speaker', game_day: 'No — cookout only', shade_seating: 'Existing patio/yard shade' },
};

test('1440: with 7 of 12 seated the plate has its lit "Spread everyone across tables", and it seats only the 5', async ({ browser }) => {
  test.setTimeout(120_000);
  const { ctx, page } = await newPage(browser, { w: 1440, h: 900, touch: false });
  try {
    await page.clock.setFixedTime(new Date(TODAY + 'T10:00:00'));
    await page.addInitScript((ev) => {
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev])); localStorage.setItem('ngw-hostv2-last-event', ev.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-theme', 'dark');
    }, EV);
    await page.goto('?elegant=1&parts=new&shell=new&neu=1&theme=dark&noanalytics=1'); await settled(page); await page.waitForTimeout(1500);
    await openSectionByName(page, 'Who sits where'); await page.waitForTimeout(1000);
    const key = page.locator('[data-bx-spread]');
    await expect(key, 'the board draws a lit "Spread everyone across tables" under the tables while someone still needs a seat').toHaveCount(1);
    await expect(key).toContainText('Spread everyone across tables');
    const litInPane = await page.evaluate(() => { const k = document.querySelector('[data-bx-spread]'); const pane = k.closest('[data-bx-pane],.neu-bx-pane') || k.parentElement; return pane.querySelectorAll('.neu-af-cta').length; });
    expect(litInPane, 'one lit key in the pane').toBe(1);
    await key.click(); await page.waitForTimeout(700);
    const seats = await page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].guests.map((g) => g.table || 0));
    expect(seats.slice(0, 7), 'the seven already seated stay at their tables').toEqual([1, 1, 1, 1, 2, 2, 2]);
    expect(seats.slice(7).every((t) => t >= 1), 'the five who needed a seat are seated').toBe(true);
  } finally { await ctx.close(); }
});
