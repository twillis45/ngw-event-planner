// ─── THE + AND ⋯ IN THE GUESTS HEADER OPEN THEIR SHEETS (owner, 12/15/2026, a light-theme crop: "not working in Guests") ───
// Root cause: on a wide screen in the depth look (?neu=1, the pair look) the Replies plate shows a summary, not the list, and the
// sheets those two keys open ("Add names", "More about guests", the nudge and lock sheets) were drawn INSIDE the list, which that
// plate did not render until "Open the room" was pressed. The keys set state; nothing rendered. The sheets now live in their own
// element the page draws wherever it draws the keys.
// Checks, at 1440x900 and 1180x820 (touch), 390x844, dark and light: each key is at least 44px, the point at its center is the
// key itself (nothing over it), and by mouse or tap, Enter and Space it opens its sheet. Made-up plan; nothing is sent.
import { test, expect, settled, openSectionByName, dateIn } from './fixtures.mjs';
import { newPage } from './focusLandingKit.mjs';

const guests = Array.from({ length: 8 }, (_, i) => ({ id: 'g' + i, name: 'Guest Number' + i, email: 'g' + i + '@example.com', rsvp: i % 2 ? 'Yes' : '' }));
const PLAN = { id: 'hdr-keys', name: 'Sunday Brunch', type: 'Brunch', date: dateIn(30), guestMode: 'list', guestEstimate: 8, guestCountSource: 'host',
  plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only', rsvpDeadline: dateIn(10), invitesSentAt: new Date().toISOString(), vendors: [], budget: [], timeline: [], guests };
const VPS = [
  { name: '1440x900', w: 1440, h: 900, touch: false },
  { name: '1180x820', w: 1180, h: 820, touch: true },
  { name: '390x844', w: 390, h: 844, touch: true, mobile: true },
];
const KEYS = [['Add names', 'Add names'], ['More', 'More about guests']];

for (const theme of ['dark', 'light']) for (const vp of VPS) for (const how of ['pointer', 'Enter', 'Space']) {
  test(`the Guests header + and ⋯ open their sheets at ${vp.name}, ${theme}, by ${how}`, async ({ browser }) => {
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
      for (const [aria, sheet] of KEYS) {
        const key = page.locator('[data-guests-kit] .pageacts .ic[aria-label="' + aria + '"]');
        await expect(key, aria + ' key is on screen').toBeVisible({ timeout: 5000 });
        const m = await key.evaluate((b) => { const q = b.getBoundingClientRect(); const t = document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2); return { w: q.width, h: q.height, self: t === b || b.contains(t), over: t ? t.tagName + '.' + String(t.className).slice(0, 40) : 'none' }; });
        expect(m.w, aria + ' width').toBeGreaterThanOrEqual(44); expect(m.h, aria + ' height').toBeGreaterThanOrEqual(44);
        expect(m.self, aria + ': the point at its center is the key, not ' + m.over).toBe(true);
        if (how === 'pointer') await (vp.touch ? key.tap() : key.click());
        else { await key.focus(); await page.keyboard.press(how === 'Space' ? ' ' : 'Enter'); }
        await expect(page.locator('[role="dialog"][aria-label="' + sheet + '"]'), aria + ' opens "' + sheet + '"').toBeVisible({ timeout: 4000 });
        await page.locator('[role="dialog"][aria-label="' + sheet + '"] .sheethead .link').first().click();
        await expect(page.locator('[role="dialog"][aria-label="' + sheet + '"]')).toHaveCount(0);
      }
    } finally { await ctx.close(); }
  });
}
