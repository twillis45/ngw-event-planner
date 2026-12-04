// ─── WAVE 2 GROUP C2: WHAT COULD GO WRONG HAS ITS PAGE ───────────────────────
// (Wave 2 spec §5, C2; owner approved the renders 12/1/2026: "approve risks".)
// Behind ?parts=new, What could go wrong opens as a part page: "Worth a plan ·
// N open" (N is the old sheet's own count), the old sheet's sentence, Start to
// finish folded with its tiers (Safety when there is one, Worth planning now,
// Keep an eye on it), the lead risk, then every risk as a row: its name with its
// tier under it, so nothing squeezes the name (owner, 12/1/2026, on the 1024
// render). The bottom button is the lead risk's own act: "Plan for this" where
// it routes, "Add it to my checklist" where it does not. From 1024 beside the
// sidebar the lead risk docks beside the list, alone, titled with its name at
// section size; below 1024 a row opens the old sheet over the page at that risk.
// With ?parts=old (the flip, 12/1/2026) the old sheet opens, unchanged. Made-up plans only.
import { test, expect, settled, dateIn, openSectionByName, partTitle } from './fixtures.mjs';

const PLAN = {
  createdAt: '2026-11-20', date: dateIn(40), guestCount: 60, guestCountSource: 'host', guestMode: 'list',
  plusOnePolicy: 'no_plus_ones', kidsPolicy: 'adults_only', rsvpDeadline: dateIn(25), budget: [], vendors: [], timeline: [],
  guests: [{ id: 'g0', name: 'Rosa Lane', email: 'rosa@example.com' }],
  venue: 'The Grange Hall', venueCity: 'Annapolis', venueState: 'MD', venueKind: 'venue', venueConfirmed: true,
  id: 'gc-risks', name: 'Dana’s send-off', type: 'Retirement Party',
};
const DOOR = 'What could go wrong';
const SPLIT = 1024;
const TIERS = ['Safety — plan this first', 'Worth planning now', 'Keep an eye on it', 'Minor'];

const boot = async (page, [w, h, shell], ev, flag = true) => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  // The part page is the default since 12/1/2026; the old sheet is ?parts=old.
  await page.goto((flag ? '?elegant=1&parts=new' : '?elegant=1&parts=old') + (shell ? '&shell=new' : ''));
  await settled(page);
};
const threeCols = (page) => page.viewportSize().width >= SPLIT;
const openPage = async (page) => {
  await openSectionByName(page, DOOR, { settle: 900 });
  const kit = page.locator('[data-parts-kit="risks"]');
  await expect(kit).toBeVisible();
  return kit;
};
// The old sheet's own count: "N to know about" on its hero.
const oldCount = async (page, kit) => {
  await kit.getByRole('button', { name: 'More' }).click();
  await page.locator('[data-more] [data-row="all"]').click();
  await expect(partTitle(page)).toHaveText(DOOR);
  const star = await page.locator('.sheet[role="dialog"]').last().getByText(/to know about$/).first().innerText();
  return Number(star.match(/^(\d+)/)[1]);
};

for (const vp of [[390, 844], [834, 1194], [1024, 768], [1194, 834], [390, 844, true], [1194, 834, true], [1440, 900], [1920, 1080]]) {
  const at = vp[0] + (vp[2] ? ' new shell' : '');

  test(`${at}: with ?parts=old it is the old sheet, unchanged`, async ({ page }) => {
    await boot(page, vp, PLAN, false);
    await openSectionByName(page, DOOR, { settle: 600 });
    await expect(page.locator('[data-parts-kit]')).toHaveCount(0);
    await expect(partTitle(page)).toHaveText(DOOR);
  });

  test(`${at}: the page: the old sheet's count and sentence, the tiers start to finish, every risk a row`, async ({ page }) => {
    await boot(page, vp, PLAN);
    const kit = await openPage(page);
    const fig = await kit.locator('[data-part-hero] .fig').innerText();
    expect(fig).toMatch(/^\d+ open$/);
    const n = Number(fig.match(/^(\d+)/)[1]);
    expect(n).toBeGreaterThan(1);
    await expect(kit.locator('[data-part-hero] .lbl')).toHaveText('Worth a plan');
    await expect(kit.locator('[data-part-guide]')).toHaveText('None of these are happening; they’re worth a plan. Clear any you’ve covered.');
    // Every risk is a row, its name with its tier under it and nothing beside it.
    const rows = kit.locator('[data-part-rows="risks"] [data-row]');
    const lead = threeCols(page) ? 0 : 1;
    await expect(rows).toHaveCount(n - lead);
    await expect(kit.locator('[data-part-rows="risks"] .val')).toHaveCount(0);
    for (const tier of await rows.locator('.nm small').allInnerTexts()) expect(TIERS).toContain(tier);
    // One column: the lead risk is a card above the rows.
    if (!lead) await expect(kit.locator('[data-lead-risk]')).toHaveCount(0);
    else await expect(kit.locator('[data-lead-risk]')).toHaveCount(1);
    // Start to finish, folded: the tiers, the lit one the first with risks open.
    const fold = kit.locator('[data-path-fold] button');
    await fold.click();
    await expect(kit.locator('[data-step="now"]')).toBeVisible();
    await expect(kit.locator('[data-step="rest"]')).toBeVisible();
    await expect(kit.locator('[data-step][data-state="now"]')).toHaveCount(1);
    // The count is the old sheet's.
    expect(await oldCount(page, kit)).toBe(n);
  });

  test(`${at}: the bottom button is the lead risk's own act`, async ({ page }) => {
    await boot(page, vp, PLAN);
    const kit = await openPage(page);
    await expect(kit.locator('[data-part-action]')).toHaveText(/^(Plan for this|Add it to my checklist)$/);
  });

  test(`${at}: the lead risk docks beside the list from 1024; below, a row opens it over the page`, async ({ page }) => {
    await boot(page, vp, PLAN);
    const kit = await openPage(page);
    const sheet = page.locator('.sheet[role="dialog"]').last();
    if (threeCols(page)) {
      await expect(sheet).toBeVisible();
      await expect(page.locator('.sheet-scrim')).toBeHidden();
      // That one risk, titled with its name at section size, no hero.
      await expect(sheet.locator('[data-risk-row]')).toHaveCount(1);
      const name = await kit.locator('[data-part-rows="risks"] [data-row]').first().locator('.nm').evaluate((el) => el.firstChild.textContent.trim());
      await expect(partTitle(page)).toHaveText(name);
      await expect(partTitle(page)).toHaveCSS('font-size', '20px');
      await expect(sheet.getByText(/to know about$/)).toHaveCount(0);
      // The tier says itself once in the card (its tag), not again as a group
      // head (coordinator's 1440 render, 12/1/2026: "Worth planning now" three
      // times), and the card is not lit as a landing: it IS the selection.
      await expect(sheet.locator('.risk-g-h')).toHaveCount(0);
      await expect(sheet.locator('.rowfocus')).toHaveCount(0);
      // Another row docks that risk instead.
      const second = kit.locator('[data-part-rows="risks"] [data-row]').nth(1);
      const name2 = await second.locator('.nm').evaluate((el) => el.firstChild.textContent.trim());
      await second.click();
      await expect(partTitle(page)).toHaveText(name2);
    } else {
      await expect(page.locator('.sheet[role="dialog"]')).toHaveCount(0);
      const row = kit.locator('[data-part-rows="risks"] [data-row]').first();
      const name = await row.locator('.nm').evaluate((el) => el.firstChild.textContent.trim());
      await row.click();
      await expect(partTitle(page)).toHaveText(DOOR);
      await expect(kit).toHaveAttribute('data-under', '');
      await expect(sheet.locator('[data-risk-row].rowfocus')).toContainText(name);
      await page.keyboard.press('Escape');
      await expect(page.locator('.sheet[role="dialog"]')).toHaveCount(0);
      await expect(kit).toBeVisible();
    }
  });

  test(`${at}: I’ve covered this clears the lead risk and the count drops by one`, async ({ page }) => {
    await boot(page, vp, PLAN);
    const kit = await openPage(page);
    const n = Number((await kit.locator('[data-part-hero] .fig').innerText()).match(/^(\d+)/)[1]);
    const card = threeCols(page) ? page.locator('.sheet[role="dialog"]').last() : kit.locator('[data-lead-risk]');
    await card.getByRole('button', { name: 'I’ve covered this' }).click();
    await expect(kit.locator('[data-part-hero] .fig')).toHaveText(`${n - 1} open`);
  });
}
