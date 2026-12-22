// ─── WHEN A SECTION IS DONE, GO TO THE NEXT (owner, 12/5/2026) ──────────────
//
// "Other than next the section completion should go to the next." Next step
// already moves on when she settles something (ADVANCE ON SELECTION). Every
// other surface left her on a finished page with no button ("All settled",
// "2 of 2 done"). The owner approved the rule on 12/5/2026:
//   · when the section she is on turns Done because of what she did, she goes
//     to the next section with open work, in Your plan's own order (wrapping);
//   · one quiet line there says "✓ <section> is done." with Undo;
//   · Undo puts the answer back and returns her to the section she finished;
//   · opening a section that is already Done never moves her;
//   · The Day and After are places: the move never switches tabs.
// One source: nextOpenSection (src/lib/sectionDirectory.js) and one shell effect.
//
// Its own viewports, 390x844 and 1194x834, dark and light. Requests that are not
// GETs are aborted: nothing is sent. Contacts are @example.com only.
import { test, expect, settled, dateIn } from './fixtures.mjs';

const ALL_SET = {
  hosting_model: 'Host cooks the turkey and core dishes, guests bring sides and desserts',
  turkey_method: 'Roasted in the oven',
  dietary_table: 'Nobody — the traditional menu works for everyone',
  diets_table: 'Nobody — the traditional menu works for everyone', // Thanksgiving asks since 12/13/2026: settled here too
  // Not set: `drinks` (Thanksgiving asks since 11/26/2026) is the one open call, the last call these tests settle.
  service_style: 'Sit-down — everyone at the table',
  serve_time: 'Late afternoon, around 4 or 5',
  overnight_guests: 'No — everyone is local',
};
const seed = (id, extra) => ({
  id, name: 'Our Thanksgiving', type: 'Thanksgiving Hosting', date: dateIn(20), startTime: '16:00', startTimeSource: 'host',
  venue: 'Home', venueKind: 'home', venueAddress: '12 Oak St, Austin, TX 78701', venueCity: 'Austin, TX',
  guestMode: 'list', guestEstimate: 12, guestCountSource: 'host', totalBudget: 60000,
  guests: Array.from({ length: 12 }, (_, i) => ({ id: 'g' + i, name: 'Guest ' + (i + 1), rsvp: 'Yes', email: 'guest' + (i + 1) + '@example.com' })),
  budget: [], vendors: [], timeline: [], createdAt: new Date().toISOString(),
  foodChoices: ALL_SET,
  ...extra,
});
const HEART = { honoree: 'Grandma Ruth', meaning_why: 'Her first Thanksgiving in the new house', hashtag: 'RuthsTable' };

const SIZES = [
  { name: '390 dark', w: 390, h: 844, scheme: 'dark' },
  { name: '1194 dark', w: 1194, h: 834, scheme: 'dark' },
  { name: '390 light', w: 390, h: 844, scheme: 'light' },
  { name: '1194 light', w: 1194, h: 834, scheme: 'light' },
];
const wide = (vp) => vp.w >= 1024;

const boot = async (page, vp, ev) => {
  await page.setViewportSize({ width: vp.w, height: vp.h });
  await page.emulateMedia({ colorScheme: vp.scheme });
  // Nothing leaves the page: any write to any host is refused.
  await page.route('**/*', (route) => (route.request().method() === 'GET' ? route.fallback() : route.abort()));
  await page.addInitScript(([e, scheme]) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-theme', scheme);
  }, [ev, vp.scheme]);
  await page.goto('?elegant=1');
  await settled(page);
};

// A section, by the door this layout has: the sidebar from 1024, Your plan's row below.
const openSection = async (page, vp, k) => {
  if (wide(vp)) { await page.locator(`[data-side-section="${k}"]`).click(); }
  else {
    await page.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click();
    // The sections under "More" sit behind its row on a phone (the rest of the plan).
    const row = page.locator(`[data-your-plan] [data-yp-section="${k}"]`);
    const more = page.locator('[data-your-plan] [data-yp-more]');
    if (!(await row.count()) && (await more.count()) && (await more.getAttribute('aria-expanded')) !== 'true') await more.click();
    await row.click();
  }
};
const openDate = async (page, vp) => {
  if (!wide(vp) && await page.locator('[data-parts-kit]').count()) await page.keyboard.press('Escape');
  if (wide(vp)) await page.locator('[data-shell-side] [data-yp-part]', { hasText: 'Date & time' }).first().click();
  else {
    await page.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click();
    await page.locator('[data-your-plan] [data-yp-part]', { hasText: 'Date & time' }).first().click();
  }
};
const partPage = (page, part) => page.locator(`[data-parts-kit="${part}"]:not([data-under])`);
const line = (page) => page.locator('[data-parts-kit]:not([data-under]) [data-done]');
// The state Your plan (or the sidebar) shows for a section, read where she reads it.
const rowState = async (page, vp, k) => {
  if (wide(vp)) return page.locator(`[data-side-section="${k}"] [data-yp-state]`).getAttribute('data-yp-state');
  await page.keyboard.press('Escape');
  await page.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click();
  return page.locator(`[data-your-plan] [data-yp-section="${k}"] [data-yp-state]`).getAttribute('data-yp-state');
};

for (const vp of SIZES) {
  test.describe(vp.name, () => {
    test('Calls to make, its last call settled, goes on to What could go wrong with one quiet line', async ({ page }) => {
      await boot(page, vp, seed('e2e-adv-calls'));
      await openSection(page, vp, 'decisions');
      await expect(partPage(page, 'calls')).toBeVisible();
      await page.locator('[data-part-action]').click();
      await expect(partPage(page, 'risks')).toBeVisible();
      await expect(line(page)).toContainText('Calls to make is done.');
      await expect(line(page).getByRole('button', { name: 'Undo' })).toBeVisible();
      expect(await rowState(page, vp, 'decisions')).toBe('done');
    });

    test('Undo puts the call back and returns her to Calls to make; finishing again moves on again', async ({ page }) => {
      await boot(page, vp, seed('e2e-adv-undo'));
      await openSection(page, vp, 'decisions');
      await page.locator('[data-part-action]').click();
      await expect(partPage(page, 'risks')).toBeVisible();
      await line(page).getByRole('button', { name: 'Undo' }).click();
      await expect(partPage(page, 'calls')).toBeVisible();
      await expect(page.locator('[data-part-action]')).toBeVisible();
      await page.locator('[data-part-action]').click();
      await expect(partPage(page, 'risks')).toBeVisible();
      await expect(line(page)).toContainText('Calls to make is done.');
    });

    test('Make it yours, its last answer saved, wraps around to Venue', async ({ page }) => {
      await boot(page, vp, seed('e2e-adv-meaning', HEART));
      await openSection(page, vp, 'meaning');
      await expect(partPage(page, 'meaning')).toBeVisible();
      await partPage(page, 'meaning').locator('textarea, input[type="text"]').first().fill('The toast before the turkey is carved');
      await page.locator('[data-part-action]').click();
      await expect(partPage(page, 'venue')).toBeVisible();
      await expect(line(page)).toContainText('Make it yours is done.');
    });

    // THE HASHTAG IS ITS LAST STEP (live check of .06.8, 12/6/2026): with who,
    // why and the moment answered, the hashtag finishes Make it yours. It is
    // picked on the section's own sheet, and it was treated as a record kept on
    // a sheet: the row turned Done, nothing said so and she stayed put. Picking
    // a tag is the section's own answer, like a call chosen.
    test('Make it yours, finished by picking its hashtag on its sheet, moves on', async ({ page }) => {
      await boot(page, vp, seed('e2e-adv-tag', { honoree: 'Grandma Ruth', meaning_why: 'Her first Thanksgiving in the new house', must_have_moment: 'The toast before the turkey is carved' }));
      await openSection(page, vp, 'meaning');
      await partPage(page, 'meaning').locator('[data-row="tag"]').click();
      await page.locator('[data-hashtag-suggestion]').first().click();
      await expect(partPage(page, 'venue')).toBeVisible();
      await expect(line(page)).toContainText('Make it yours is done.');
    });

    // VENUE FINISHES ON ANOTHER SECTION'S SHEET (owner, 12/7/2026: "Option A").
    // Venue's last step, the space and access, is answered on Space, seats &
    // helpers ("Check the space"). That sheet belongs to another section, so a
    // record on it keeps the sheet (the Your money ruling) and Venue never moved
    // on. Now closing that sheet, once it finished the page under it, moves her
    // on. Your money's own sheet still returns to its page (the guard below).
    test('Venue, finished on the Space sheet it opens, moves on when that sheet closes', async ({ page }) => {
      await boot(page, vp, seed('e2e-adv-venue', { ...HEART, must_have_moment: 'The toast', venueConfirmed: true, rainPlan: 'Indoors' }));
      await openSection(page, vp, 'venue');
      await expect(partPage(page, 'venue')).toBeVisible();
      await page.locator('[data-part-action]').click();
      const sheet = page.locator('.sheet[role="dialog"]').last();
      await expect(sheet).toBeVisible();
      await sheet.getByRole('button', { name: /^About the place/ }).click();   // Parking & access sits inside this fold now
      await sheet.getByRole('button', { name: 'Add note for Parking & access' }).click();
      await sheet.getByRole('textbox', { name: 'Parking & access' }).fill('Street parking on Oak St; the driveway is for loading.');
      await sheet.getByRole('button', { name: 'Save', exact: true }).click();
      // The sheet keeps its result while it is open.
      await page.waitForTimeout(600);
      await expect(sheet).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(partPage(page, 'venue')).toHaveCount(0);
      // The next open section here is Guests (no one has a seat yet), whose
      // kit draws its own status line.
      const done = page.locator('[data-guests-kit] [data-done]');
      await expect(done).toContainText('Venue is done.');
      // Undo returns her to the Venue page she finished.
      await done.getByRole('button', { name: 'Undo' }).click();
      await expect(partPage(page, 'venue')).toBeVisible();
    });

    test('a call made on its card over the page closes the card and moves on', async ({ page }) => {
      await boot(page, vp, seed('e2e-adv-card'));
      await openSection(page, vp, 'decisions');
      // The page's Settled row opens every call on one card (the old sheet, one tap down).
      await partPage(page, 'calls').locator('[data-row="settled"]').click();
      const card = page.locator('.sheet', { has: page.locator('#sheet-title', { hasText: 'Calls to make' }) });
      await expect(card).toBeVisible();
      await card.locator('.decopt', { hasText: 'Wine with dinner, sparkling cider for everyone' }).first().click();
      await expect(card).toHaveCount(0);
      await expect(partPage(page, 'risks')).toBeVisible();
      await expect(line(page)).toContainText('Calls to make is done.');
    });

    // ONLY HER FINISHING ACTION MOVES HER (CI on #502, 12/6/2026): a payment
    // recorded on Your money's sheet finished the section, and the sheet was
    // replaced by the next section before she saw "$12.50 actually spent". A
    // record, save or post inside a sheet over the page keeps the sheet and its
    // result; the page's own action (and a step checked or a call chosen) still moves on.
    test('guard: a first payment recorded on Your money’s sheet keeps the sheet and its result; the page’s own finish still moves on', async ({ page }) => {
      await boot(page, vp, seed('e2e-adv-pay', { totalBudget: 5000 }));
      await openSection(page, vp, 'budget');
      await expect(partPage(page, 'money')).toBeVisible();
      await partPage(page, 'money').getByRole('button', { name: 'More', exact: true }).first().click();
      await page.locator('[data-more="money"]').getByRole('button', { name: /^Everything on one page/ }).first().click();
      const sheet = page.locator('.sheet[role="dialog"]').last();
      await expect(sheet).toBeVisible();
      await sheet.getByRole('button', { name: 'Log a payment' }).click();
      await sheet.getByLabel('Budget entry').selectOption('new');
      // Category is a pick now (a phone shows no list for a datalist); a new one is typed under "New category…".
      await sheet.getByLabel('Payment category').selectOption({ label: 'New category…' });
      await sheet.getByLabel('New category').fill('Flowers');
      await sheet.getByLabel('Payment amount').fill('12.50');
      await sheet.getByRole('button', { name: 'Record payment' }).click();
      await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].budget.reduce((n, r) => n + (Number(r.actual) || 0), 0))).toBe(12.5);
      // She is still on its sheet, reading the result, with Your money's page under it.
      await page.waitForTimeout(800);
      // Main's Your money redesign (2c610a997) reads "$12.50 spent".
      await expect(sheet).toContainText('$12.50 spent');
      await expect(page.locator('[data-parts-kit]:not([data-under])')).toHaveCount(0);
      await expect(page.locator('[data-done]', { hasText: 'is done.' })).toHaveCount(0);
      // Closing the sheet is back one level: to Your money's page, not the next section.
      await page.keyboard.press('Escape');
      await expect(partPage(page, 'money')).toBeVisible();
      await page.waitForTimeout(800);
      await expect(partPage(page, 'money')).toBeVisible();
      await expect(page.locator('[data-done]', { hasText: 'is done.' })).toHaveCount(0);
      // That payment did finish the section: Your plan reads it Done.
      expect(await rowState(page, vp, 'budget')).toBe('done');
      // The explicit finish still moves on: Calls to make's own action settles its last call.
      await openSection(page, vp, 'decisions');
      await page.locator('[data-part-action]').click();
      await expect(partPage(page, 'risks')).toBeVisible();
      await expect(line(page)).toContainText('Calls to make is done.');
    });

    test('guard: opening a section that is already Done leaves her on it, even just after an edit', async ({ page }) => {
      await boot(page, vp, seed('e2e-adv-done'));
      // An edit of her own first (it moves her on), so the guard is the transition, not the edit's age.
      await openSection(page, vp, 'decisions');
      await page.locator('[data-part-action]').click();
      await expect(partPage(page, 'risks')).toBeVisible();
      await openDate(page, vp);
      await expect(partPage(page, 'date')).toBeVisible();
      await page.waitForTimeout(1200);
      await expect(partPage(page, 'date')).toBeVisible();
      await expect(page.locator('[data-parts-kit]:not([data-under])')).toHaveCount(1);
    });

    test('The Day: the last day-of check stays on The Day and says the rest opens on the day', async ({ page }) => {
      await boot(page, vp, seed('e2e-adv-day'));
      if (wide(vp)) await page.locator('[data-shell-place="day"]').click();
      else await page.locator('[data-shell-tabs]').getByRole('button', { name: 'The Day', exact: true }).click();
      for (let i = 0; i < 20; i++) {
        const it = page.locator('[data-dayof-item]:not(.got)').first();
        if (!(await it.count())) break;
        await it.click();
        await page.waitForTimeout(150);
      }
      await expect(page.locator('[data-dayof-collapsed]')).toBeVisible();
      await expect(page.locator('[data-parts-kit]')).toHaveCount(0);
      if (wide(vp)) await expect(page.locator('[data-shell-place="day"]')).toHaveAttribute('aria-current', 'page');
      else await expect(page.locator('.shell-tab.on')).toContainText('The Day');
      await expect(page.locator('.toast[role="status"]').first())
        .toContainText('Before guests arrive is done. The rest of the day opens on the day.');
    });
  });
}
