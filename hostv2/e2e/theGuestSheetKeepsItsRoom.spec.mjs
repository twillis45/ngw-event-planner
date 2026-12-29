// ─── THE GUEST SHEETS KEEP THEIR ROOM (12/28/2026, seen on preview 2d1f6f232) ───
// 1. On a guest's Allergies list the back link ("‹ Jordan") shared a line with the pager and started where the next-guest key ends.
// 2. In "Your answers" the cards had no padding, so their headings stood 2px from the edge.
// The first was in both looks; only the depth look draws the answer cards. Its own viewports (SELF-PINNED in playwright.config.mjs).
import fs from 'node:fs';
import { test, expect, settled, dateIn, openSectionByName, sheetSettled } from './fixtures.mjs';

// the spacing tokens, so the limits follow them
const { space: SPACE } = JSON.parse(fs.readFileSync(new URL('../src/neuTokens.json', import.meta.url), 'utf8'));

const mk = () => ({
  id: 'room', name: 'New Year’s Eve Party', type: 'Party', createdAt: '2026-10-01', date: dateIn(14), startTime: '21:00', startTimeSource: 'host',
  venue: 'Home', venueKind: 'home', venueCity: 'Austin', venueState: 'TX', rsvpDeadline: dateIn(7), guestMode: 'list', guestEstimate: 25, guestCountSource: 'host',
  plusOnePolicy: 'plus_one_ok', kidsPolicy: 'adults_only', invitesSentAt: new Date().toISOString(),
  guests: ['Jordan Hale', 'Dee Park', 'Ana Ruiz'].map((name, i) => ({ id: 'g' + i, name, rsvp: 'Yes', email: 'g' + i + '@example.com' })),
  vendors: [], totalBudget: 600, budget: [], foodChoices: {}, timeline: [],
});

async function open(page, width, look, height = 844) {
  await page.setViewportSize({ width, height });
  await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, mk());
  await page.goto('./?' + look + '&noanalytics=1&theme=dark'); await settled(page);
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click();
  await openSectionByName(page, 'Guests'); await sheetSettled(page);
}

for (const width of [360, 390]) {
  for (const [name, look] of [['depth', 'neu=1'], ['flat', '']]) {
    test('the back link on a guest\'s Allergies list has its own room under the pager, ' + name + ' ' + width, async ({ page }) => {
      await open(page, width, look);
      if (look) {
        await page.getByRole('button', { name: 'Jordan Hale, coming' }).click(); await sheetSettled(page);
        await page.locator('[data-neu-row="meal"]').click();
      } else {
        // the flat look lists guests under their reply, and shows Allergies without a row to open first
        await page.locator('[data-group="yes"]').click();
        await page.locator('.row.guest').filter({ hasText: 'Jordan Hale' }).click(); await sheetSettled(page);
      }
      await page.getByRole('button', { name: /^Allergies/ }).first().click();
      const back = await page.locator('.gk-sheet .link.back').boundingBox();
      const keys = await page.locator('.gk-sheet .sib-k').all();
      expect(keys.length).toBe(2);
      for (const k of keys) {
        const b = await k.boundingBox();
        // the gap on whichever axis separates them; negative means they overlap
        const gap = Math.max(back.x - (b.x + b.width), b.x - (back.x + back.width), back.y - (b.y + b.height), b.y - (back.y + back.height));
        expect(gap).toBeGreaterThanOrEqual(SPACE.gapTight);
      }
    });
  }
}

// two phones and an upright iPad
for (const [width, height] of [[360, 844], [390, 844], [820, 1180]]) {
  test('every card in Your answers keeps its words off its edges, ' + width, async ({ page }) => {
    await open(page, width, 'neu=1', height);
    await page.locator('[data-neu-g-answers]').click(); await sheetSettled(page);
    const near = await page.evaluate(() => [...document.querySelectorAll('.gk-card[data-answer]')].map((c) => {
      const b = c.getBoundingClientRect(), r = document.createRange(), w = document.createTreeWalker(c, NodeFilter.SHOW_TEXT);
      let least = Infinity;
      for (let n = w.nextNode(); n; n = w.nextNode()) {
        if (!n.textContent.trim()) continue; r.selectNodeContents(n);
        for (const a of r.getClientRects()) least = Math.min(least, a.left - b.left, b.right - a.right, a.top - b.top);
      }
      return [c.dataset.answer, Math.round(least)];
    }));
    expect(near.length).toBeGreaterThan(2);
    expect(near.filter(([, px]) => px < SPACE.gap)).toEqual([]);
  });
}
