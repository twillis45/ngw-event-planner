// ─── THE PRIVACY NOTE FITS ITS ROW ON YOUR PLAN (live iOS Safari check, 12/16/2026) ──
// Under ?neu=1 on the phone, the Settings and Search keys sit in a row that takes
// no height (neu.css, "the name shares the search key's row"). On Your plan the
// privacy note is the first row after it, so the keys floated over the note, and
// its "Turn this off" + ✕ took 155px of a 295px card, leaving the sentence a
// 100px column. The note keeps a row for the keys (as the sign-in row does) and
// the sentence takes the card's full width, its actions under it.
//
// Same seeding as theNewShellsNoticesSitInThePage. Made-up plan.
import { test, expect, settled, dateIn } from './fixtures.mjs';

const EV = {
  id: 'cust-note-fit', name: 'Thanksgiving at ours', type: 'Thanksgiving', createdAt: '2026-11-20', date: dateIn(18),
  startTime: '15:00', startTimeSource: 'host', venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA',
  guestMode: 'list', guestEstimate: 14, guestCountSource: 'host', totalBudget: 900, vendors: [], budget: [], timeline: [], guests: [],
};
const mapHost = (page) => page.route(/^http:\/\/ngw\.test(:\d+)?\//,
  async (r) => r.fulfill({ response: await r.fetch({ url: r.request().url().replace('ngw.test', '127.0.0.1') }) }));
const overlaps = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

for (const width of [360, 390, 430]) {
  test(`at ${width}px the note's sentence has the card's width and no key floats over it`, async ({ page, baseURL }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.route(/posthog\.com/, (r) => r.fulfill({ status: 200, body: '{}' }));
    await page.addInitScript((e) => {
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
      localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    }, EV);
    await mapHost(page);
    await page.goto(baseURL.replace('127.0.0.1', 'ngw.test') + '?elegant=1&neu=1');
    await settled(page);
    // ?neu=1 opens on the calm gate; its own button goes in.
    await page.locator('[data-neu-calm]').getByRole('button', { name: /Open the plan/ }).click();
    await settled(page);
    await page.locator('[data-shell-tabs]').getByRole('button', { name: /Your plan/ }).click();
    await settled(page);

    const row = page.locator('[data-privacy-row]');
    await expect(row).toBeVisible({ timeout: 8000 });
    const rb = await row.boundingBox();
    // The sentence is not a sliver: at least 70% of the card's width.
    const tb = await row.locator('.shell-note-t').boundingBox();
    expect(tb.width / rb.width).toBeGreaterThan(0.7);
    // Its two actions are inside the card, under the sentence.
    const acts = await row.locator('.shell-note-acts').boundingBox();
    expect(acts.y).toBeGreaterThanOrEqual(tb.y + tb.height - 1);
    expect(acts.x + acts.width).toBeLessThanOrEqual(rb.x + rb.width + 0.5);
    // No control outside the note sits on it (the Settings and Search keys).
    const others = await page.locator('button:visible').evaluateAll((bs, sel) => bs
      .filter((b) => !b.closest(sel))
      .map((b) => { const r = b.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height, t: b.getAttribute('aria-label') || b.textContent.trim() }; })
      .filter((r) => r.width && r.height), '[data-privacy-row]');
    expect(others.filter((o) => overlaps(rb, o)).map((o) => o.t)).toEqual([]);
  });
}
