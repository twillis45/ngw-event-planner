// ─── THE INVITE DESIGN DOOR OPENS THE KIT (Wave 2 group D; owner-approved
// renders 12/1/2026, https://claude.ai/artifact/NpDqdjhkM4MaCG6Gt2G366) ──────
// Behind ?parts=new, an old "Invite page" door (The moment → "Invite page
// message") opens the Guests kit's Design this page, the one home for the
// invite's look. It gains what only the old sheet had: the signed note, your
// photo (hostv2's own row), and Artwork when the plan has one. (Replies by
// moved to Rules with the invite renders, 12/4/2026.)
// Back returns to the sheet she came from. Without the flag the old sheet opens.
// Made-up plan; every non-GET request is aborted, nothing is sent.
import { test, expect, settled, dateIn, openSectionByName, partTitle } from './fixtures.mjs';
import { PART_NAME } from './partNames.mjs';

const EV = {
  id: 'w2d-design', name: 'Thanksgiving at ours', type: 'Thanksgiving', createdAt: '2026-11-20',
  date: dateIn(20), startTime: '15:00', startTimeSource: 'host', venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA',
  guestMode: 'count', guestEstimate: 14, guestCountSource: 'host', hostName: 'Dana Lane', hostContact: '(555) 010-2299',
  deckLine: 'Come hungry, leave happy', vendors: [], budget: [], timeline: [], guests: [],
};
const boot = async (page, [w, h], flag = true) => {
  await page.setViewportSize({ width: w, height: h });
  await page.route('**/*', (r) => (r.request().method() === 'GET' ? r.fallback() : r.abort()));
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
  // The kit is the default since 12/1/2026; the old sheet is ?parts=old.
  await page.goto(flag ? '?elegant=1&parts=new' : '?elegant=1&parts=old');
  await settled(page);
  await openSectionByName(page, PART_NAME.meaning, { settle: 700 });
  // With ?parts=new The moment is its page (group C3, 12/2/2026); the old
  // sheet, and its "Invite page message" row, is one tap down: More → All five.
  if (flag) {
    await page.locator('[data-parts-kit="meaning"]').getByRole('button', { name: 'More' }).click();
    await page.locator('[data-more] [data-row="all"]').click();
    await expect(page.locator('#sheet-title')).toHaveText(PART_NAME.meaning);
  }
  // ONE DOOR, ONE NAME (owner, 12/5/2026): the row is named for the page it opens.
  await page.getByRole('button', { name: /^Design your invite/ }).first().click();
};

for (const vp of [[390, 844], [1194, 834]]) {
  test(`with ?parts=new the door opens Design your invite, with what only the old sheet had — ${vp[0]}`, async ({ page }) => {
    await boot(page, vp);
    const kit = page.locator('[data-guests-kit="invite-design"]');
    await expect(kit).toBeVisible();
    await expect(page.locator('[data-invite-panel]')).toHaveCount(0);
    await expect(kit.locator('h1')).toHaveText('Design your invite');
    // Her own words, signed with her first name.
    await expect(kit.locator('[data-signed-note]')).toHaveText('Signed “— Dana.” These are your words.');
    // The photo is hostv2's own row, on the page; nothing says "the current app".
    await expect(kit.locator('[data-photo-row]')).toBeVisible();
    await expect(kit).not.toContainText(/current app/i);
    // MOVED (owner-approved invite renders, 12/4/2026): Replies by is a rule and
    // lives on Rules (theInviteOpensOnThePreview covers save, Take it off and the
    // after-the-party refusal there). Design no longer holds it.
    await expect(kit.locator('[data-reply-by]')).toHaveCount(0);
    // Back returns to the sheet she came from.
    await kit.getByRole('button', { name: /^Back to/ }).click();
    await expect(partTitle(page)).toHaveText(PART_NAME.meaning);
  });
}

test('with ?parts=old the old Invite page sheet opens, unchanged', async ({ page }) => {
  await boot(page, [390, 844], false);
  await expect(page.locator('[data-invite-panel]')).toBeVisible();
  await expect(partTitle(page)).toHaveText('Invite page');
  await expect(page.locator('[data-guests-kit]')).toHaveCount(0);
});
