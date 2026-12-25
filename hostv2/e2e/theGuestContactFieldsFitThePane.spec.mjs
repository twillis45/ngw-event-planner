// ─── THE GUEST PANE'S PHONE AND EMAIL FIT THE PANE (owner 12/25/2026, "go with recommendations"; review finding F2 of the guest-pane fix) ───
// The wide pane draws the sheet's guest (the reply keys, the +1 row, Phone and Email in two columns). In the pair's narrow right plate the
// two columns clipped the Email ("g1@example" for "g1@example.com"). Measured here, for each field: the typed value fits its input
// (scrollWidth <= clientWidth), at 820, 1024, 1180 and 1280 wide, dark and light. Made-up plan; nothing is sent.
import { test, expect, settled, openSectionByName, dateIn } from './fixtures.mjs';
import { newPage } from './focusLandingKit.mjs';

const guests = [
  { id: 'g1', name: 'Jordan Ellis', email: 'jordan.ellis@example.com', phone: '555-0101', rsvp: 'Yes' },
  { id: 'g2', name: 'Dee Park', email: 'g1@example.com', phone: '555-0102', rsvp: 'Pending' },
];
const PLAN = { id: 'ga-fit', name: 'Sunday Brunch', type: 'Brunch', date: dateIn(30), guestMode: 'list', guestEstimate: 8, guestCountSource: 'host',
  plusOnePolicy: 'plus_one_ok', kidsPolicy: 'adults_only', rsvpDeadline: dateIn(10), invitesSentAt: new Date().toISOString(), vendors: [], budget: [], timeline: [], guests };
const VPS = [
  { name: '820x1180', w: 820, h: 1180, touch: true },
  { name: '1024x768', w: 1024, h: 768, touch: true },
  { name: '1180x820', w: 1180, h: 820, touch: true },
  { name: '1280x800', w: 1280, h: 800, touch: false },
];

for (const theme of ['dark', 'light']) for (const vp of VPS) for (const who of ['Dee', 'Jordan']) {
  test(`a guest's Phone and Email fit the pane at ${vp.name}, ${theme}, ${who}`, async ({ browser }) => {
    test.setTimeout(90_000);
    const { ctx, page } = await newPage(browser, vp);
    await page.clock.setFixedTime(new Date('2026-12-14T10:00:00'));
    await page.addInitScript(([e, th]) => {
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-theme', th);
    }, [PLAN, theme]);
    try {
      await page.goto('?elegant=1&neu=1&theme=' + theme + '&noanalytics=1');
      await settled(page);
      await openSectionByName(page, /Guests/, { settle: 700 });
      await page.getByRole('button', { name: new RegExp(who) }).first().click();
      const guest = page.locator('[data-neu-guest]').first();
      await expect(guest).toBeVisible({ timeout: 5000 });
      await guest.locator('.neu-g-two').scrollIntoViewIfNeeded();
      const fields = await guest.locator('.neu-g-two input').evaluateAll((els) => els.map((e) => ({ label: e.getAttribute('aria-label'), value: e.value, sw: e.scrollWidth, cw: e.clientWidth })));
      expect(fields.map((f) => f.label).sort(), 'Phone and Email are both drawn').toEqual(['Email', 'Phone']);
      for (const f of fields) expect(f.sw, `${f.label} "${f.value}" is clipped: scrollWidth ${f.sw} > clientWidth ${f.cw}`).toBeLessThanOrEqual(f.cw);
      if (process.env.GQ_SHOTS) await page.screenshot({ path: `${process.env.GQ_SHOTS}/${vp.name}-${theme}-${who}.png` });
    } finally { await ctx.close(); }
  });
}
