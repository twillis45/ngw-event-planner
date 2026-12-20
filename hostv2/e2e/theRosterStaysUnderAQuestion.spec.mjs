// ─── THE ROSTER STAYS UNDER A WAITING QUESTION (Guests round 1, F1, 12/15/2026) ───
// While a Guests question waited (here: no reply-by date), the part showed only the question: no names, no add box, 84 guests out of sight.
// The question leads; the roster is under it. Made-up plan; nothing is sent.
import { test, expect, settled, openSectionByName, dateIn } from './fixtures.mjs';
import { newPage } from './focusLandingKit.mjs';

const PLAN = { id: 'roster-q', name: 'Sunday Brunch', type: 'Brunch', date: dateIn(30), guestMode: 'list', guestEstimate: 8, guestCountSource: 'host',
  plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only', invitesSentAt: new Date().toISOString(), vendors: [], budget: [], timeline: [],
  guests: Array.from({ length: 8 }, (_, i) => ({ id: 'g' + i, name: 'Guest Number' + i, email: 'g' + i + '@example.com', rsvp: i % 2 ? 'Yes' : '' })) };
const VPS = [{ name: '390x844', w: 390, h: 844, touch: true, mobile: true }, { name: '1440x900', w: 1440, h: 900, touch: false }];
for (const vp of VPS) for (const theme of ['dark', 'light']) {
  test(`a waiting Guests question leaves the roster on screen at ${vp.name}, ${theme}`, async ({ browser }) => {
    test.setTimeout(90_000);
    const { ctx, page } = await newPage(browser, vp);
    await page.clock.setFixedTime(new Date('2026-12-14T10:00:00'));
    await page.addInitScript(([e, th]) => {
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-theme', th);
    }, [PLAN, theme]);
    try {
      await page.goto('?elegant=1&neu=1&theme=' + theme + '&noanalytics=1'); await settled(page);
      await openSectionByName(page, /Guests/, { settle: 800 });
      const kit = page.locator('[data-guests-kit]');
      // the question is still asked (premise)
      await expect(kit).toContainText(/When should replies be in by/i);
      // and the roster is under it: tokens on a phone, the reply groups on a wide screen
      if (vp.w < 600) await expect(kit.locator('[data-tok]')).toHaveCount(8);
      else await expect(kit.locator('[data-group]').first()).toBeVisible();
    } finally { await ctx.close(); }
  });
}
